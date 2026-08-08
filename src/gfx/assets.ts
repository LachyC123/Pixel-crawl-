import { SHEETS, IMAGES, type SheetInfo } from './manifest.generated';

/**
 * Image cache over the extracted Pixel Crawler assets.
 *
 * Everything is keyed by the manifest's relative path, so the generated manifest
 * stays the single source of truth for frame sizes and ground anchors.
 */
export class Assets {
  private images = new Map<string, HTMLImageElement>();
  private loading: Promise<void>[] = [];

  /** Queue every sheet/image the manifest knows about. ~2MB total, loaded once. */
  loadAll(): Promise<void> {
    const paths = new Set<string>();
    for (const info of Object.values(SHEETS)) paths.add(info.path);
    for (const info of Object.values(IMAGES)) paths.add(info.path);
    for (const p of paths) this.loading.push(this.load(p));
    return Promise.all(this.loading).then(() => undefined);
  }

  private load(path: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.images.set(path, img);
        resolve();
      };
      img.onerror = () => reject(new Error(`failed to load ${path}`));
      img.src = path;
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
