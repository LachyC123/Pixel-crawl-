import type { MapBuilder } from '../../world/mapbuilder';

/**
 * Shared building recipe for the outdoor maps.
 *
 * Walls.png rows 11-14 are the tileable facade course: a top trim, two courses
 * of wall and a base, laid out in six-column blocks (the same convention as the
 * interior sheet). Columns 1-4 of a block repeat, so a facade can be any width -
 * which matters, because a roof wider or narrower than its walls reads as a
 * roof floating over a fence rather than as a building.
 */
const ROOFS_IMAGE = 'Environment/Structures/Buildings/Roofs.png';

export const WALL_STYLE = {
  log: 0,
  plank: 6,
  timber: 12,
  plaster: 18,
  cream: 24,
  brick: 30,
} as const;
export type WallStyle = keyof typeof WALL_STYLE;

const WALL_BAND_TOP = 11;
const WALL_BAND_ROWS = 4;

/**
 * Roof sprites, measured as connected components off Roofs.png.
 *
 * `drop` is how far the sprite is pushed down onto the facade. The gable
 * bottoms are sloped rather than flat - the brown and green roofs dip about
 * 23px at the centre and rise towards the eaves - so each roof needs its own
 * overlap or daylight shows between the eaves and the wall.
 */
export const ROOF = {
  brown: { rect: [0, 6, 128, 90] as [number, number, number, number], tiles: 8, drop: 32 },
  green: { rect: [128, 6, 128, 90] as [number, number, number, number], tiles: 8, drop: 32 },
  slate: { rect: [272, 87, 96, 100] as [number, number, number, number], tiles: 6, drop: 26 },
};
export type Roof = (typeof ROOF)[keyof typeof ROOF];

export interface HouseOptions {
  /** Draw a door on the facade. Off for buildings whose door is a portal prop. */
  door?: boolean;
}

/**
 * One building: a tiled facade course with a gable roof sitting on it.
 *
 * `tx`,`ty` is the ground point at the centre of the facade's base.
 */
export function house(
  b: MapBuilder,
  tx: number,
  ty: number,
  style: WallStyle,
  roof: Roof,
  opts: HouseOptions = {},
): void {
  const width = roof.tiles;
  const base = WALL_STYLE[style];
  const left = tx - Math.floor(width / 2);
  const top = ty - (WALL_BAND_ROWS - 1);

  for (let i = 0; i < width; i++) {
    const sx = i === 0 ? base : i === width - 1 ? base + 5 : base + 1 + ((i - 1) % 4);
    for (let row = 0; row < WALL_BAND_ROWS; row++) {
      b.tile('decor', 'buildingWalls', left + i, top + row, sx, WALL_BAND_TOP + row);
    }
  }

  // Roofs are unsorted props: the decor layer (walls) draws first, so the roof
  // overlaps the facade's top course instead of hiding behind it.
  b.prop(ROOFS_IMAGE, roof.rect, tx, top - 1, { sorted: false, offsetY: roof.drop });
  // A door makes a facade read as somewhere people live rather than a wall.
  if (opts.door !== false) b.propFrom('buildingProps', 3, tx, ty, { sorted: false });
  // The whole facade blocks; the player walks past the front, not through it.
  b.solidRect(left, top, width, WALL_BAND_ROWS);
}
