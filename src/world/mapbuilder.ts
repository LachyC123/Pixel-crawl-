import { mulberry32 } from '../core/math';
import { PROP_SHEETS } from './props.generated';
import { TileMap, type LayerName } from './tilemap';
import {
  EDGE_OFFSETS,
  TERRAINS,
  TILE,
  packTile,
  type EdgeKey,
  type TerrainName,
  type TilesetName,
} from './tilesets';

/**
 * Authoring helper for hand-built maps.
 *
 * The master plan rules out procedural generation for the campaign, but writing
 * raw tile arrays by hand is unreadable. This builder keeps maps authored - every
 * road, room and prop is placed deliberately in code - while handling the
 * mechanical parts: terrain blending, prop footprints and collision.
 */
export class MapBuilder {
  readonly map: TileMap;
  /** Terrain identity per tile, used by the autotiler. */
  private terrain: (TerrainName | null)[];
  private rand: () => number;

  constructor(w: number, h: number, base: TerrainName, seed = 1337) {
    this.map = new TileMap(w, h);
    this.terrain = new Array(w * h).fill(base);
    this.rand = mulberry32(seed);
  }

  private i(tx: number, ty: number): number {
    return ty * this.map.w + tx;
  }

  private inside(tx: number, ty: number): boolean {
    return this.map.inBounds(tx, ty);
  }

  // ---------------------------------------------------------------- terrain

  terrainRect(name: TerrainName, x: number, y: number, w: number, h: number): this {
    for (let ty = y; ty < y + h; ty++) {
      for (let tx = x; tx < x + w; tx++) {
        if (this.inside(tx, ty)) this.terrain[this.i(tx, ty)] = name;
      }
    }
    return this;
  }

  /** Paint a terrain disc - used for organic clearings and worn patches. */
  terrainBlob(name: TerrainName, cx: number, cy: number, radius: number, wobble = 0.35): this {
    const r2 = radius * radius;
    for (let ty = Math.floor(cy - radius - 1); ty <= cy + radius + 1; ty++) {
      for (let tx = Math.floor(cx - radius - 1); tx <= cx + radius + 1; tx++) {
        if (!this.inside(tx, ty)) continue;
        const dx = tx - cx;
        const dy = ty - cy;
        const jitter = 1 + (this.rand() - 0.5) * 2 * wobble;
        if (dx * dx + dy * dy <= r2 * jitter) this.terrain[this.i(tx, ty)] = name;
      }
    }
    return this;
  }

  /** Lay a road/path of the given terrain between two points (L-shaped). */
  terrainPath(
    name: TerrainName,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    width = 3,
    horizontalFirst = true,
  ): this {
    const half = Math.floor(width / 2);
    const paint = (tx: number, ty: number) => {
      for (let oy = -half; oy <= half; oy++) {
        for (let ox = -half; ox <= half; ox++) {
          if (this.inside(tx + ox, ty + oy)) this.terrain[this.i(tx + ox, ty + oy)] = name;
        }
      }
    };
    if (horizontalFirst) {
      for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) paint(x, y0);
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) paint(x1, y);
    } else {
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) paint(x0, y);
      for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) paint(x, y1);
    }
    return this;
  }

  /**
   * Resolve every terrain cell to a tile.
   *
   * Terrains are stacked in a fixed order: each one is painted over the ones
   * before it, so only the topmost terrain at a tile needs a transition. A tile
   * whose four orthogonal neighbours match is a plain fill.
   */
  bakeTerrain(order: TerrainName[] = ['grass', 'dirt', 'stone']): this {
    const rank = new Map<TerrainName, number>(order.map((t, i) => [t, i]));
    for (let ty = 0; ty < this.map.h; ty++) {
      for (let tx = 0; tx < this.map.w; tx++) {
        const here = this.terrain[this.i(tx, ty)];
        if (!here) continue;
        // The base of the stack always fills, so higher terrains have something
        // to blend against instead of showing the void.
        const isBase = rank.get(here) === 0;
        const edge = isBase ? 'fill' : this.edgeFor(tx, ty, here, rank);
        this.map.set('ground', tx, ty, this.tileFor(here, edge, tx, ty));
        if (!isBase) {
          // Draw the base terrain underneath so the transparent parts of the
          // border tiles reveal the artist's blend rather than the clear colour.
          const beneath = order[0];
          this.map.set('decor', tx, ty, this.map.get('ground', tx, ty));
          this.map.set('ground', tx, ty, this.tileFor(beneath, 'fill', tx, ty));
        }
      }
    }
    return this;
  }

  private sameTerrain(tx: number, ty: number, name: TerrainName, rank: Map<TerrainName, number>): boolean {
    if (!this.inside(tx, ty)) return true; // treat off-map as matching, avoids a border ring
    const other = this.terrain[this.i(tx, ty)];
    if (other === name) return true;
    // A lower-ranked neighbour sits underneath, so this tile still needs an edge.
    return (rank.get(other ?? name) ?? 0) > (rank.get(name) ?? 0);
  }

  private edgeFor(tx: number, ty: number, name: TerrainName, rank: Map<TerrainName, number>): EdgeKey {
    const n = this.sameTerrain(tx, ty - 1, name, rank);
    const s = this.sameTerrain(tx, ty + 1, name, rank);
    const e = this.sameTerrain(tx + 1, ty, name, rank);
    const w = this.sameTerrain(tx - 1, ty, name, rank);
    if (n && s && e && w) return 'fill';
    if (n && e && w && !s) return 's';
    if (s && e && w && !n) return 'n';
    if (n && s && w && !e) return 'e';
    if (n && s && e && !w) return 'w';
    if (n && w && !s && !e) return 'se';
    if (n && e && !s && !w) return 'sw';
    if (s && w && !n && !e) return 'ne';
    if (s && e && !n && !w) return 'nw';
    // Thin strips have no authored tile; fill reads better than a wrong border.
    return 'fill';
  }

  private tileFor(name: TerrainName, edge: EdgeKey, tx: number, ty: number): number {
    const def = TERRAINS[name];
    if (edge === 'fill') {
      const pick = def.fill[(tx * 7 + ty * 13) % def.fill.length];
      return packTile('floors', pick[0], pick[1]);
    }
    const off = EDGE_OFFSETS[edge]!;
    // Alternate between the two authored border blocks so long edges vary.
    const useAlt = def.altBy !== undefined && (tx + ty) % 2 === 1;
    const by = useAlt ? def.altBy! : def.by;
    return packTile('floors', def.bx + off[0], by + off[1]);
  }

  // ------------------------------------------------------------------ tiles

  tile(layer: LayerName, set: TilesetName, tx: number, ty: number, sx: number, sy: number): this {
    this.map.set(layer, tx, ty, packTile(set, sx, sy));
    return this;
  }

  /** Stamp a rectangular region of a tileset onto a layer. */
  stamp(
    layer: LayerName,
    set: TilesetName,
    destX: number,
    destY: number,
    srcX: number,
    srcY: number,
    w: number,
    h: number,
  ): this {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        this.map.set(layer, destX + x, destY + y, packTile(set, srcX + x, srcY + y));
      }
    }
    return this;
  }

  // -------------------------------------------------------------- collision

  solidRect(x: number, y: number, w: number, h: number, value = true): this {
    for (let ty = y; ty < y + h; ty++) {
      for (let tx = x; tx < x + w; tx++) this.map.setSolid(tx, ty, value);
    }
    return this;
  }

  /** Wall the outside edge of the map. */
  solidBorder(thickness = 1): this {
    const { w, h } = this.map;
    this.solidRect(0, 0, w, thickness);
    this.solidRect(0, h - thickness, w, thickness);
    this.solidRect(0, 0, thickness, h);
    this.solidRect(w - thickness, 0, thickness, h);
    return this;
  }

  // ------------------------------------------------------------------ props

  /**
   * Place a prop by pixel rect out of a source image.
   *
   * `x`/`y` are the prop's ground point in tiles; footprint is the solid area in
   * tiles measured from that ground point.
   */
  prop(
    image: string,
    src: [number, number, number, number],
    tx: number,
    ty: number,
    opts: { sorted?: boolean; footprint?: [number, number]; offsetX?: number; offsetY?: number } = {},
  ): this {
    const [sx, sy, sw, sh] = src;
    this.map.props.push({
      image,
      sx,
      sy,
      sw,
      sh,
      x: tx * TILE + TILE / 2 + (opts.offsetX ?? 0),
      y: ty * TILE + TILE + (opts.offsetY ?? 0),
      sorted: opts.sorted ?? true,
    });
    const fp = opts.footprint;
    if (fp) {
      const [fw, fh] = fp;
      this.solidRect(tx - Math.floor((fw - 1) / 2), ty - (fh - 1), fw, fh);
    }
    return this;
  }

  /**
   * Place a prop by index from an extracted sheet.
   *
   * Indices refer to the rects in props.generated.ts; the numbered previews in
   * docs/props/ are the lookup table for picking them.
   */
  propFrom(
    sheet: string,
    index: number,
    tx: number,
    ty: number,
    opts: { sorted?: boolean; footprint?: [number, number]; offsetX?: number; offsetY?: number } = {},
  ): this {
    const def = PROP_SHEETS[sheet];
    if (!def) throw new Error(`unknown prop sheet: ${sheet}`);
    const rect = def.rects[index];
    if (!rect) throw new Error(`${sheet} has no prop #${index} (has ${def.rects.length})`);
    return this.prop(def.image, rect, tx, ty, opts);
  }

  /**
   * Interior room shell from Interior_Walls_01.
   *
   * The sheet holds four wall styles in 6-column blocks. Rows 5-7 are the back
   * wall band (top trim plus two courses of planks) with side-wall variants in
   * the block's outer columns; rows 20-24 hold the matching floors.
   */
  room(
    x: number,
    y: number,
    w: number,
    h: number,
    style: 0 | 1 | 2 | 3,
    floorStyle: 0 | 1 | 2 | 3 = style,
  ): this {
    const b = style * 6;
    const wallTop = 5;
    const floorBase = 20;
    const fx = floorStyle * 5;

    for (let ty = y + 3; ty < y + h; ty++) {
      for (let tx = x; tx < x + w; tx++) {
        // Interior floor variants live in the block's inner 3x3.
        const vx = fx + 1 + ((tx * 3 + ty) % 3);
        const vy = floorBase + 1 + ((tx + ty * 2) % 3);
        this.tile('ground', 'interiorWalls', tx, ty, vx, vy);
      }
    }

    for (let tx = x; tx < x + w; tx++) {
      const isLeft = tx === x;
      const isRight = tx === x + w - 1;
      const sx = isLeft ? b : isRight ? b + 5 : b + 1 + ((tx - x) % 4);
      for (let row = 0; row < 3; row++) {
        this.tile('ground', 'interiorWalls', tx, y + row, sx, wallTop + row);
      }
    }

    // Side walls run down from the band. Rows 1-4 of the block are the vertical
    // wall faces, with row 4 carrying the skirting that closes them off.
    for (let ty = y + 3; ty < y + h; ty++) {
      const last = ty === y + h - 1;
      this.tile('ground', 'interiorWalls', x, ty, b, last ? 4 : 2 + (ty % 2));
      this.tile('ground', 'interiorWalls', x + w - 1, ty, b + 5, last ? 4 : 2 + (ty % 2));
    }
    // South edge: the dark base course, so the room reads as enclosed.
    for (let tx = x + 1; tx < x + w - 1; tx++) {
      this.tile('ground', 'interiorWalls', tx, y + h - 1, b + 1 + ((tx - x) % 4), 8);
    }

    // The back wall is three tiles tall but only the lowest course blocks the
    // player, so they can stand right against it like in the mock-up.
    this.solidRect(x, y, w, 3);
    this.solidRect(x, y + 3, 1, h - 3);
    this.solidRect(x + w - 1, y + 3, 1, h - 3);
    this.solidRect(x, y + h - 1, w, 1);
    return this;
  }

  build(): TileMap {
    return this.map;
  }
}
