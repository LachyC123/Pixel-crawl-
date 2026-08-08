import { MapBuilder } from '../../world/mapbuilder';
import { TILE } from '../../world/tilesets';
import type { SceneContent, SceneDef } from '../../game/scene';
import { NELLA, BRAM } from '../story/cast';
import { F } from '../story/flags';

/**
 * The Tavern - Briarhollow's opening hub interior.
 *
 * Composed from real interior tiles and props rather than the pack's Tavern
 * mock-up PNG, following the plan's rule; the mock-up was used only as a
 * composition reference for how dense a hand-authored room should feel.
 *
 * Zones: bar along the north-west, kitchen behind the counter to the east,
 * storage in the south-west corner and the guest stairs at the north-east.
 */
const W = 30;
const H = 20;

function build(): SceneContent {
  const b = new MapBuilder(W, H, 'grass', 91);
  // Interiors are a room shell, not terrain; the void outside stays black.
  b.map.ground.fill(0);
  b.room(0, 0, W, H, 2, 0);

  // --- bar counter, north-west -------------------------------------------
  for (let x = 3; x <= 10; x++) b.propFrom('furniture', 64, x, 6, { sorted: false });
  b.solidRect(3, 6, 8, 1);
  b.propFrom('furniture', 40, 4, 4, { footprint: [2, 1] });
  b.propFrom('furniture', 39, 7, 4, { footprint: [3, 1] });
  b.propFrom('furniture', 51, 6, 5, { sorted: false });
  b.propFrom('furniture', 52, 9, 5, { sorted: false });
  for (const x of [4, 6, 8, 10]) b.propFrom('furniture', 58, x, 8);

  // --- kitchen, east ------------------------------------------------------
  for (let y = 4; y <= 9; y++) {
    for (let x = 20; x <= 28; x++) b.tile('ground', 'interiorWalls', x, y, 6 + ((x + y) % 3), 21 + (y % 3));
  }
  b.propFrom('furniture', 13, 22, 4, { footprint: [4, 1] });
  b.propFrom('furniture', 8, 26, 4, { footprint: [2, 1] });
  b.prop('Environment/Structures/Stations/Cooking_Station/Grill/Grill_01-Sheet.png', [0, 0, 64, 64], 21, 8, {
    footprint: [3, 1],
  });
  b.propFrom('meat', 0, 24, 8, { sorted: false });
  b.propFrom('furniture', 44, 27, 9, { footprint: [1, 1] });

  // --- storage, south-west ------------------------------------------------
  b.propFrom('furniture', 3, 2, 15, { footprint: [3, 1] });
  b.propFrom('resources', 0, 5, 16, { footprint: [1, 1] });
  b.propFrom('furniture', 45, 2, 17, { footprint: [1, 1] });
  b.propFrom('furniture', 44, 4, 18, { footprint: [1, 1] });

  // --- common room seating ------------------------------------------------
  const tables: Array<[number, number]> = [
    [15, 11],
    [22, 13],
    [8, 13],
    [16, 16],
  ];
  for (const [tx, ty] of tables) {
    b.propFrom('furniture', 49, tx, ty, { footprint: [3, 1] });
    b.propFrom('furniture', 58, tx - 2, ty);
    b.propFrom('furniture', 59, tx + 2, ty);
  }

  // --- stairs up, north-east ---------------------------------------------
  b.propFrom('furniture', 75, 26, 3, { sorted: false });

  b.propFrom('furniture', 41, 12, 5, { sorted: false });
  b.propFrom('furniture', 41, 19, 18, { sorted: false });

  const map = b.build();

  return {
    map,
    tint: { colour: '#3a1f08', alpha: 0.16 },
    spawns: {
      start: { x: 13 * TILE + 8, y: 14 * TILE, facing: 'down' },
      fromStairs: { x: 26 * TILE, y: 6 * TILE, facing: 'down' },
      fromSquare: { x: 15 * TILE + 8, y: (H - 2) * TILE, facing: 'up' },
    },
    npcs: [NELLA, BRAM],
    portals: [
      {
        x: 25 * TILE,
        y: 3 * TILE,
        w: TILE * 2,
        h: TILE * 2,
        toMap: 'tavernUpstairs',
        toSpawn: 'fromStairs',
      },
      {
        x: 14 * TILE,
        y: (H - 1) * TILE - 4,
        w: TILE * 3,
        h: TILE,
        toMap: 'village',
        toSpawn: 'fromTavern',
        blocked: (s) =>
          s.is(F.grainDelivered) || s.is(F.prologueOutside)
            ? null
            : 'Nella still needs a hand before you head outside.',
      },
    ],
    interactables: [
      {
        id: 'grain-sack',
        ...{ x: 4 * TILE, y: 15 * TILE, w: TILE * 3, h: TILE * 2 },
        label: (s) =>
          s.is(F.grainTaken) || s.is(F.grainDelivered) ? null : 'Lift the grain sack',
        onInteract: (ctx) => {
          ctx.perform('collect', () => {
            ctx.state.set(F.grainTaken);
            ctx.player.carrying = 'grain sack';
            ctx.state.carrying = 'grain sack';
            ctx.toast('You hoist the sack onto your shoulder.');
          });
        },
      },
    ],
  };
}

export const TAVERN: SceneDef = {
  id: 'tavern',
  name: 'The Wakeful Hart',
  build,
};
