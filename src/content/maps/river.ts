import { MapBuilder } from '../../world/mapbuilder';
import { TILE } from '../../world/tilesets';
import type { SceneContent, SceneDef } from '../../game/scene';
import { F } from '../story/flags';

/**
 * The river ford, west of the square.
 *
 * Teaches fishing in the Prologue and is the site of the corpse-and-charm scene
 * in Q3, so the player learns the crossing while nothing is wrong with it.
 *
 * Water_tiles lays each water body out as a 5x5 rounded patch with foam on the
 * ring and plain water in the middle. A straight river only needs the two long
 * edges, which is exactly what the sheet supplies cleanly.
 */
const W = 40;
const H = 26;
const RIVER_TOP = 11;
const RIVER_BOTTOM = 16;

function build(): SceneContent {
  const b = new MapBuilder(W, H, 'grass', 21);
  b.terrainRect('dirt', 0, RIVER_TOP - 2, W, 2);
  b.terrainRect('dirt', 0, RIVER_BOTTOM + 1, W, 2);
  b.terrainPath('dirt', W - 2, 13, W - 2, 13, 5);
  b.bakeTerrain();

  // Water: foam edge on the near and far banks, plain fill between.
  for (let x = 0; x < W; x++) {
    // Two authored variants of the block alternate so the bank is not a stripe.
    const alt = x % 2 === 1 ? 5 : 0;
    for (let y = RIVER_TOP; y <= RIVER_BOTTOM; y++) {
      const row = y === RIVER_TOP ? 5 : y === RIVER_BOTTOM ? 9 : 7;
      const col = y === RIVER_TOP || y === RIVER_BOTTOM ? 1 + (x % 3) : 1 + ((x + y) % 3);
      b.tile('ground', 'water', x, y, col, row + alt);
      b.map.setSolid(x, y, true);
    }
  }

  // Stepping stones at the ford itself - the crossing Q3 uses.
  for (const [sx, sy] of [
    [19, 12],
    [20, 14],
    [21, 15],
  ]) {
    b.propFrom('rocks', 0, sx, sy, { sorted: false });
  }

  for (const [tx, ty] of [
    [3, 6],
    [8, 4],
    [14, 5],
    [26, 4],
    [33, 7],
    [5, 22],
    [12, 23],
    [24, 22],
    [31, 21],
  ]) {
    b.propFrom('treeMed', 0, tx, ty, { footprint: [2, 1] });
  }
  for (const [tx, ty] of [
    [10, 9],
    [17, 9],
    [28, 9],
    [8, 19],
    [22, 19],
    [30, 19],
  ]) {
    b.propFrom('vegetation', 4, tx, ty, { sorted: false });
  }
  for (const [tx, ty] of [
    [6, 10],
    [24, 10],
    [15, 18],
  ]) {
    b.propFrom('rocks', 0, tx, ty, { footprint: [1, 1] });
  }

  b.solidBorder(1);
  // The east road back to the square stays open.
  b.solidRect(W - 1, 12, 1, 3, false);

  const map = b.build();

  return {
    map,
    spawns: {
      start: { x: 20 * TILE, y: 9 * TILE, facing: 'down' },
      fromVillage: { x: (W - 3) * TILE, y: 13 * TILE + 8, facing: 'left' },
    },
    portals: [
      {
        x: (W - 2) * TILE,
        y: 11 * TILE,
        w: TILE * 2,
        h: TILE * 5,
        toMap: 'village',
        toSpawn: 'fromRiver',
      },
    ],
    interactables: [
      {
        id: 'fishing-spot',
        x: 12 * TILE,
        y: (RIVER_TOP - 1) * TILE,
        w: TILE * 6,
        h: TILE,
        label: (s) => (s.is(F.fishCaught) ? null : 'Cast a line'),
        onInteract: (ctx) => {
          ctx.player.facing = 'down';
          ctx.perform('fish', () => {
            ctx.state.set(F.fishCaught);
            ctx.toast('A trout, cold and heavy. Bram will be pleased.');
            // The first unease: the crypt bell rings once, unbidden.
            if (!ctx.state.is(F.bellRang)) {
              ctx.state.set(F.bellRang);
              ctx.say({
                lines: [
                  { speaker: '', text: 'Somewhere east, past the trees, the crypt bell rings. Once.' },
                  { speaker: '', text: 'The autumn ringing is weeks away. And nobody is standing in the bell tower.' },
                ],
              });
            }
          });
        },
      },
    ],
  };
}

export const RIVER: SceneDef = {
  id: 'river',
  name: 'River Ford',
  build,
};
