import { SHEETS, IMAGES, type SheetInfo } from './manifest.generated';

/**
 * Image cache over the extracted Pixel Crawler assets.
 *
 * Everything is keyed by the manifest's relative path, so the generated manifest
 * stays the single source of truth for frame sizes and ground anchors.
 */
export class Assets {
  private images = new Map<string, HTMLImageElement>();

  /**
   * Load every sheet and image the manifest knows about (~2MB, once).
   *
   * Nothing here is allowed to hang: each request has a timeout, and one bad
   * file resolves as a failure rather than rejecting the batch, so the caller
   * can name every missing asset instead of the player watching a loading
   * message forever.
   */
  async loadAll(onProgress?: (loaded: number, total: number) => void): Promise<string[]> {
    const paths = new Set<string>();
    for (const info of Object.values(SHEETS)) paths.add(info.path);
    for (const info of Object.values(IMAGES)) paths.add(info.path);
    const total = paths.size;
    let loaded = 0;
    onProgress?.(0, total);

    const results = await Promise.all(
      [...paths].map(async (path) => {
        const ok = await this.load(path);
        loaded++;
        onProgress?.(loaded, total);
        return ok ? null : path;
      }),
    );
    return results.filter((p): p is string => p !== null);
  }

  /** Resolves true on success, false on error or timeout. Never rejects. */
  private load(path: string, timeoutMs = 20000): Promise<boolean> {
    return new Promise((resolve) => {
      const img = new Image();
      // The single-file build inlines every sheet as a data URI, so a offline
      // copy of the game has no network requests at all.
      const embedded = (window as unknown as { __EMBEDDED_ASSETS?: Record<string, string> })
        .__EMBEDDED_ASSETS;
      const src = embedded?.[path] ?? path;
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (ok) this.images.set(path, img);
        resolve(ok);
      };
      const timer = setTimeout(() => {
        console.error(`asset timed out after ${timeoutMs}ms: ${path}`);
        finish(false);
      }, timeoutMs);
      img.onload = () => finish(true);
      img.onerror = () => {
        console.error(`asset failed to load: ${path}`);
        finish(false);
      };
      img.src = src;
    });
  }

  /**
   * Fetch a decoded image by manifest key ("Environment/Tilesets/...png") or by
   * the url the manifest resolved it to. Tilesets are referenced by key and
   * animation frames by path, so both spellings resolve here.
   */
  image(keyOrPath: string): HTMLImageElement {
    let img = this.images.get(keyOrPath);
    if (!img) {
      const info = IMAGES[keyOrPath] ?? SHEETS[keyOrPath];
      if (info) img = this.images.get(info.path);
    }
    if (!img) throw new Error(`asset not loaded: ${keyOrPath}`);
    return img;
  }

  /** Look up a sheet by its manifest key, e.g. "Entities/.../Idle_Down-Sheet.png". */
  sheet(key: string): SheetInfo {
    const info = SHEETS[key];
    if (!info) throw new Error(`unknown sheet: ${key}`);
    return info;
  }

  imageInfo(key: string) {
    const info = IMAGES[key];
    if (!info) throw new Error(`unknown image: ${key}`);
    return info;
  }

  has(key: string): boolean {
    return key in SHEETS || key in IMAGES;
  }
}

export const assets = new Assets();
