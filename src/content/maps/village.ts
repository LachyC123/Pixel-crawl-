import { MapBuilder } from '../../world/mapbuilder';
import { TILE } from '../../world/tilesets';
import type { SceneContent, SceneDef } from '../../game/scene';
import { ROOK } from '../story/cast';
import { ROOF, house } from './buildings';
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
  house(b, 8, 13, 'log', ROOF.slate);
  house(b, 35, 13, 'plaster', ROOF.green);
  house(b, 9, 28, 'plank', ROOF.slate);
  house(b, 35, 28, 'brick', ROOF.green);

  // The Wakeful Hart, on the north side of the square. Its doorway is the
  // portal the player just walked out of, so it gets the wide double door.
  house(b, 21, 12, 'timber', ROOF.brown, { door: false });
  b.propFrom('buildingProps', 6, 21, 12, { sorted: false });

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

  // Plaza dressing: benches face the square and bushes break up the paving.
  b.propFrom('buildingProps', 14, 18, 15, { footprint: [2, 1] });
  b.propFrom('buildingProps', 14, 25, 20, { footprint: [2, 1] });
  for (const [tx, ty] of [
    [19, 21],
    [24, 15],
  ]) {
    b.propFrom('buildingProps', 12, tx, ty, { sorted: false });
  }
  b.propFrom('buildingProps', 14, 20, 22, { footprint: [2, 1] });

  // Notice board on the east side of the plaza, by the road Rook is holding.
  b.propFrom('buildingProps', 9, 26, 17, { footprint: [1, 1] });

  const map = b.build();

  return {
    map,
    spawns: {
      start: { x: 21 * TILE, y: 18 * TILE, facing: 'down' },
      fromTavern: { x: 21 * TILE + 8, y: 15 * TILE, facing: 'down' },
      fromFarm: { x: 21 * TILE + 8, y: (H - 3) * TILE, facing: 'up' },
      fromRiver: { x: 3 * TILE, y: 17 * TILE + 8, facing: 'right' },
    },
    npcs: [ROOK],
    portals: [
      {
        // In front of the door, not on it: the facade itself is solid, so a
        // portal overlapping it could never be walked into.
        x: 20 * TILE,
        y: 13 * TILE,
        w: TILE * 3,
        h: TILE,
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
        x: 25 * TILE,
        y: 16 * TILE,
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
