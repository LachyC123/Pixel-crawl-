import { MapBuilder } from '../../world/mapbuilder';
import { TILE } from '../../world/tilesets';
import type { SceneContent, SceneDef } from '../../game/scene';
import { ROOK } from '../story/cast';
import { F } from './../story/flags';

/**
 * Briarhollow village square.
 *
 * Small enough to learn in minutes, which is what makes the later siege land -
 * the plan's rule that the final defence happens in places the player already
 * knows. Roads out lead south to the farm, west to the river and east to the
 * training yard, and Rook holds the east road until the errands are done.
 */
const W = 44;
const H = 34;

const WALLS_IMAGE = 'Environment/Structures/Buildings/Walls.png';
const ROOFS_IMAGE = 'Environment/Structures/Buildings/Roofs.png';

/**
 * Wall styles available on Walls.png rows 11-14.
 *
 * That band is the tileable facade course: a top trim, two courses of wall and
 * a base. Each style occupies six columns, matching the interior sheet's layout.
 */
const WALL_STYLE = { log: 0, plank: 6, timber: 12, plaster: 18, cream: 24, brick: 30 } as const;
type WallStyle = keyof typeof WALL_STYLE;

/** Roof sprites, measured off Roofs.png. */
const ROOF = {
  brown: [0, 0, 128, 96] as [number, number, number, number],
  green: [128, 0, 128, 96] as [number, number, number, number],
  slate: [272, 80, 112, 96] as [number, number, number, number],
};

/**
 * One village building: a facade course with a gable roof sitting on it.
 *
 * `tx`,`ty` is the ground point at the centre of the facade's base. The roof
 * overhangs the walls, as a gable should, and only the bottom two tiles block
 * movement so the player can walk in front of the building.
 */
function house(
  b: MapBuilder,
  tx: number,
  ty: number,
  style: WallStyle,
  roof: [number, number, number, number],
  widthTiles = 5,
): void {
  const sx = WALL_STYLE[style] * TILE;
  b.prop(ROOFS_IMAGE, roof, tx, ty - 3, { sorted: true });
  b.prop(WALLS_IMAGE, [sx, 11 * TILE, widthTiles * TILE, 4 * TILE], tx, ty, { sorted: true });
  b.solidRect(tx - Math.floor(widthTiles / 2), ty - 2, widthTiles, 3);
}

function build(): SceneContent {
  const b = new MapBuilder(W, H, 'grass', 7);

  // Roads first, then the paved square on top: the plaza is the newest surface
  // in the village and should read as laid over the roads, not cut by them.
  b.terrainPath('dirt', 21, 17, 21, H - 2, 5, false);
  b.terrainPath('dirt', 21, 17, 1, 17, 5);
  b.terrainPath('dirt', 21, 17, W - 2, 17, 5);
  b.terrainPath('dirt', 21, 17, 21, 9, 5, false);
  b.terrainRect('stone', 16, 14, 11, 8);
  b.bakeTerrain();
  b.solidBorder(1);

  // Buildings around the square.
  house(b, 8, 13, 'log', ROOF.brown);
  house(b, 35, 13, 'plaster', ROOF.green);
  house(b, 10, 27, 'plank', ROOF.green);
  house(b, 34, 27, 'brick', ROOF.slate);

  // The Wakeful Hart, on the north side of the square - the door the player
  // just came out of.
  house(b, 21, 9, 'timber', ROOF.brown, 7);

  // Trees and rocks frame the square without blocking the roads.
  const scenery: Array<[string, number, number, number]> = [
    ['treeLarge', 0, 3, 6],
    ['treeMed', 0, 6, 27],
    ['treeMed', 0, 39, 8],
    ['treeLarge', 0, 40, 28],
    ['treeSmall', 0, 12, 6],
    ['treeSmall', 0, 30, 6],
  ];
  for (const [sheet, index, tx, ty] of scenery) {
    b.propFrom(sheet, index, tx, ty, { footprint: [2, 1] });
  }
  for (const [tx, ty] of [
    [7, 20],
    [35, 21],
    [15, 30],
    [28, 5],
  ]) {
    b.propFrom('rocks', 0, tx, ty, { footprint: [1, 1] });
  }
  for (const [tx, ty] of [
    [14, 19],
    [29, 19],
    [17, 24],
    [26, 24],
    [11, 16],
    [33, 16],
  ]) {
    b.propFrom('vegetation', 4, tx, ty, { sorted: false });
  }

  // Notice board on the east side of the plaza, by the road Rook is holding.
  b.propFrom('resources', 0, 25, 21, { footprint: [1, 1] });

  const map = b.build();

  return {
    map,
    spawns: {
      start: { x: 21 * TILE, y: 18 * TILE, facing: 'down' },
      fromTavern: { x: 21 * TILE + 8, y: 12 * TILE, facing: 'down' },
      fromFarm: { x: 21 * TILE + 8, y: (H - 3) * TILE, facing: 'up' },
      fromRiver: { x: 3 * TILE, y: 17 * TILE + 8, facing: 'right' },
    },
    npcs: [ROOK],
    portals: [
      {
        x: 20 * TILE,
        y: 9 * TILE,
        w: TILE * 3,
        h: TILE * 2,
        toMap: 'tavern',
        toSpawn: 'fromSquare',
      },
      {
        x: 19 * TILE,
        y: (H - 2) * TILE,
        w: TILE * 5,
        h: TILE * 2,
        toMap: 'farm',
        toSpawn: 'fromVillage',
      },
      {
        x: 0,
        y: 15 * TILE,
        w: TILE * 2,
        h: TILE * 5,
        toMap: 'river',
        toSpawn: 'fromVillage',
      },
      {
        x: (W - 2) * TILE,
        y: 15 * TILE,
        w: TILE * 2,
        h: TILE * 5,
        toMap: 'village',
        toSpawn: 'start',
        blocked: (s) =>
          s.is(F.eastRoadOpen) ? null : 'Rook has the east road shut until the watch is back.',
      },
    ],
    interactables: [
      {
        id: 'notice-board',
        x: 24 * TILE,
        y: 19 * TILE,
        w: TILE * 2,
        h: TILE * 2,
        label: () => 'Read the notice board',
        onInteract: (ctx) =>
          ctx.say({
            lines: [
              { speaker: 'Notice Board', text: 'AUTUMN BELL - the crypt bell is rung at first frost. Do not ring it early. Do not ring it twice.' },
              { speaker: 'Notice Board', text: 'Beneath, in fresher ink: "Ward stones checked. All sound." Signed, Orin.' },
            ],
          }),
      },
    ],
  };
}

export const VILLAGE: SceneDef = {
  id: 'village',
  name: 'Briarhollow Square',
  build,
};
