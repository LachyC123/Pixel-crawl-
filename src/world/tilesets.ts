/**
 * Tileset definitions for the Pixel Crawler Free Pack.
 *
 * The floor sheets are not a clean bitmask autotile set - each terrain is drawn
 * as a hand-painted 5x5 "hole" block whose ring supplies the transition tiles.
 * The offsets below were read off the sheets by measuring the opaque area of
 * every quadrant of every tile (see docs/ASSETS.md), so terrain A painted over
 * terrain B blends with the artist's organic borders instead of hard squares.
 */

export const TILE = 16;

export interface TilesetDef {
  key: string;
  /** Tiles across, for packing/unpacking ids. */
  cols: number;
}

export const TILESETS = {
  floors: { key: 'Environment/Tilesets/Floors_Tiles.png', cols: 25 },
  walls: { key: 'Environment/Tilesets/Wall_Tiles.png', cols: 25 },
  wallVariations: { key: 'Environment/Tilesets/Wall_Variations.png', cols: 16 },
  water: { key: 'Environment/Tilesets/Water_tiles.png', cols: 25 },
  dungeon: { key: 'Environment/Tilesets/Dungeon_Tiles.png', cols: 25 },
  interiorWalls: { key: 'Environment/Structures/Buildings/Interior/Interior_Walls_01.png', cols: 41 },
  interiorProps: { key: 'Environment/Structures/Buildings/Interior/Interior_Props_01.png', cols: 38 },
  buildingWalls: { key: 'Environment/Structures/Buildings/Walls.png', cols: 42 },
  roofs: { key: 'Environment/Structures/Buildings/Roofs.png', cols: 25 },
  buildingProps: { key: 'Environment/Structures/Buildings/Props.png', cols: 25 },
  furniture: { key: 'Environment/Props/Static/Furniture.png', cols: 50 },
  farm: { key: 'Environment/Props/Static/Farm.png', cols: 25 },
  vegetation: { key: 'Environment/Props/Static/Vegetation.png', cols: 25 },
  rocks: { key: 'Environment/Props/Static/Rocks.png', cols: 13 },
  resources: { key: 'Environment/Props/Static/Resources.png', cols: 25 },
  tools: { key: 'Environment/Props/Static/Tools.png', cols: 25 },
  dungeonProps: { key: 'Environment/Props/Static/Dungeon_Props.png', cols: 25 },
  esoteric: { key: 'Environment/Props/Static/Esoteric.png', cols: 25 },
  meat: { key: 'Environment/Props/Static/Meat.png', cols: 12 },
  shadows: { key: 'Environment/Props/Static/Shadows.png', cols: 25 },
} as const satisfies Record<string, TilesetDef>;

export type TilesetName = keyof typeof TILESETS;
const TILESET_ORDER = Object.keys(TILESETS) as TilesetName[];

export const tilesetIndex = (name: TilesetName): number => TILESET_ORDER.indexOf(name);
export const tilesetByIndex = (i: number): TilesetDef => TILESETS[TILESET_ORDER[i]];

/**
 * Tiles are packed into a single int so map layers are plain Int32Arrays.
 * 0 means "empty"; the payload is offset by one to keep 0 free.
 */
export const packTile = (set: TilesetName, tx: number, ty: number): number =>
  ((tilesetIndex(set) << 16) | (ty << 8) | tx) + 1;

export interface UnpackedTile {
  set: TilesetDef;
  tx: number;
  ty: number;
}

export function unpackTile(id: number): UnpackedTile | null {
  if (id <= 0) return null;
  const v = id - 1;
  return { set: tilesetByIndex(v >>> 16), tx: v & 0xff, ty: (v >>> 8) & 0xff };
}

/**
 * A terrain's autotile block within Floors_Tiles.
 *
 * Each terrain occupies a 5x5 block whose centre is cut away. Reading the block
 * as "terrain surrounding a hole" gives the four straight edges at the midpoints
 * of the ring and the four convex corners on its diagonals. The pack has no
 * concave-corner tiles, but none are needed: a tile whose four orthogonal
 * neighbours all match is a plain fill even when a diagonal differs, because the
 * diagonal neighbour draws its own corner over the same seam.
 */
export interface TerrainDef {
  /** Top-left of the 5x5 transition block. */
  bx: number;
  by: number;
  /** Solid fill tiles, chosen by hash for variety. */
  fill: Array<[number, number]>;
  /** Second 5x5 block with alternate border jaggedness. */
  altBy?: number;
}

const FLOOR_BLOCK_ALT_ROW = 5;

export const TERRAINS = {
  grass: { bx: 0, by: 0, altBy: FLOOR_BLOCK_ALT_ROW, fill: [[1, 10], [2, 10], [3, 10], [1, 11], [2, 11], [3, 11]] },
  stone: { bx: 5, by: 0, altBy: FLOOR_BLOCK_ALT_ROW, fill: [[6, 10], [7, 10], [8, 10], [6, 11], [7, 11], [8, 11]] },
  dirt: { bx: 10, by: 0, altBy: FLOOR_BLOCK_ALT_ROW, fill: [[11, 10], [12, 10], [13, 10], [11, 11], [12, 11], [13, 11]] },
} as const satisfies Record<string, TerrainDef>;

export type TerrainName = keyof typeof TERRAINS;

/** Offsets within a 5x5 transition block, keyed by which sides are missing. */
export const EDGE_OFFSETS = {
  fill: null,
  /** Terrain above, open below. */
  s: [2, 0],
  /** Terrain below, open above. */
  n: [2, 4],
  /** Terrain to the left, open right. */
  e: [0, 2],
  /** Terrain to the right, open left. */
  w: [4, 2],
  /** Open to the east and south. */
  se: [1, 1],
  /** Open to the west and south. */
  sw: [3, 1],
  /** Open to the east and north. */
  ne: [1, 3],
  /** Open to the west and north. */
  nw: [3, 3],
} as const;

export type EdgeKey = keyof typeof EDGE_OFFSETS;
