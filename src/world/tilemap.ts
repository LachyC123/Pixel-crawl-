import { Renderer } from '../gfx/renderer';
import { TILE, unpackTile } from './tilesets';

export type LayerName = 'ground' | 'decor' | 'overhead';

export interface PropInstance {
  /** Manifest key of the source image. */
  image: string;
  /** Source rect in the image. */
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  /** World position of the prop's ground point (bottom-centre). */
  x: number;
  y: number;
  /** Sorted with actors so the player can walk behind tall props. */
  sorted: boolean;
}

/**
 * Tile layers plus a solidity grid.
 *
 * Three tile layers cover everything the chapter needs: ground (floors), decor
 * (flat detail painted over the ground) and overhead (roofs and tree canopies
 * drawn above actors). Anything with real height is a sorted prop instead.
 */
export class TileMap {
  readonly w: number;
  readonly h: number;
  readonly ground: Int32Array;
  readonly decor: Int32Array;
  readonly overhead: Int32Array;
  readonly solid: Uint8Array;
  props: PropInstance[] = [];

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    const n = w * h;
    this.ground = new Int32Array(n);
    this.decor = new Int32Array(n);
    this.overhead = new Int32Array(n);
    this.solid = new Uint8Array(n);
  }

  get pixelW(): number {
    return this.w * TILE;
  }

  get pixelH(): number {
    return this.h * TILE;
  }

  inBounds(tx: number, ty: number): boolean {
    return tx >= 0 && ty >= 0 && tx < this.w && ty < this.h;
  }

  idx(tx: number, ty: number): number {
    return ty * this.w + tx;
  }

  layer(name: LayerName): Int32Array {
    return name === 'ground' ? this.ground : name === 'decor' ? this.decor : this.overhead;
  }

  set(name: LayerName, tx: number, ty: number, id: number): void {
    if (!this.inBounds(tx, ty)) return;
    this.layer(name)[this.idx(tx, ty)] = id;
  }

  get(name: LayerName, tx: number, ty: number): number {
    if (!this.inBounds(tx, ty)) return 0;
    return this.layer(name)[this.idx(tx, ty)];
  }

  setSolid(tx: number, ty: number, value = true): void {
    if (!this.inBounds(tx, ty)) return;
    this.solid[this.idx(tx, ty)] = value ? 1 : 0;
  }

  /** Out-of-bounds counts as solid so actors cannot leave the map. */
  isSolid(tx: number, ty: number): boolean {
    if (!this.inBounds(tx, ty)) return true;
    return this.solid[this.idx(tx, ty)] === 1;
  }

  isSolidAtPixel(x: number, y: number): boolean {
    return this.isSolid(Math.floor(x / TILE), Math.floor(y / TILE));
  }

  /** Draw a tile layer, culled to the camera. */
  drawLayer(r: Renderer, name: LayerName): void {
    const data = this.layer(name);
    const x0 = Math.max(0, Math.floor(r.camX / TILE));
    const y0 = Math.max(0, Math.floor(r.camY / TILE));
    const x1 = Math.min(this.w - 1, Math.floor((r.camX + r.buffer.width) / TILE));
    const y1 = Math.min(this.h - 1, Math.floor((r.camY + r.buffer.height) / TILE));
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const id = data[ty * this.w + tx];
        if (id === 0) continue;
        const t = unpackTile(id);
        if (!t) continue;
        r.blit(t.set.key, t.tx * TILE, t.ty * TILE, TILE, TILE, tx * TILE, ty * TILE);
      }
    }
  }

  /** Flat props draw immediately; tall ones join the y-sorted actor queue. */
  drawProps(r: Renderer): void {
    for (const p of this.props) {
      if (p.sorted) {
        r.push(p.y, () => r.blit(p.image, p.sx, p.sy, p.sw, p.sh, p.x - p.sw / 2, p.y - p.sh));
      } else {
        r.blit(p.image, p.sx, p.sy, p.sw, p.sh, p.x - p.sw / 2, p.y - p.sh);
      }
    }
  }
}
