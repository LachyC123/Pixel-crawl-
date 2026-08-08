import { MapBuilder } from '../../world/mapbuilder';
import { TILE } from '../../world/tilesets';
import type { SceneContent, SceneDef } from '../../game/scene';
import { F } from '../story/flags';

/**
 * The tavern's back room.
 *
 * Its own space rather than a corner of the bar: a store room needs walls,
 * shelving and stacked goods to read as one, and the Prologue sends the player
 * "through to the back", which should mean something.
 */
const W = 16;
const H = 12;

function build(): SceneContent {
  const b = new MapBuilder(W, H, 'grass', 17);
  b.map.ground.fill(0);
  // Stone floor - a cool store room, distinct from the bar's warm boards.
  b.room(0, 0, W, H, 2, 1);

  // Shelving along the back, clear of the wall band above it.
  b.propFrom('farm', 5, 5, 8, { footprint: [8, 1] });
  b.propFrom('farm', 57, 13, 7, { footprint: [3, 1] });

  // Barrels and crates along the walls.
  for (const [tx, ty] of [
    [2, 6],
    [2, 8],
    [13, 10],
  ]) {
    b.propFrom('furniture', 45, tx, ty, { footprint: [1, 1] });
  }
  b.propFrom('farm', 46, 10, 10, { footprint: [3, 1] });

  // The flour, stacked against the shelving so it reads as stored goods rather
  // than something dropped on the floor.
  for (const [tx, ty] of [
    [5, 10],
    [6, 10],
    [7, 10],
    [5, 9],
    [6, 9],
  ]) {
    b.propFrom('farm', 13, tx, ty, { sorted: true });
  }
  b.solidRect(5, 9, 3, 2);

  const map = b.build();

  return {
    map,
    tint: { colour: '#1b1426', alpha: 0.22 },
    spawns: {
      // Clear of the shelving's solid row and the sack stack.
      start: { x: 10 * TILE + 8, y: 7 * TILE, facing: 'down' },
      fromTavern: { x: 9 * TILE + 8, y: 5 * TILE, facing: 'down' },
    },
    portals: [
      {
        x: 9 * TILE,
        y: 3 * TILE,
        w: TILE * 2,
        h: TILE,
        toMap: 'tavern',
        toSpawn: 'fromStore',
      },
    ],
    interactables: [
      {
        id: 'grain-sack',
        x: 4 * TILE,
        y: 9 * TILE,
        w: TILE * 5,
        h: TILE * 2,
        label: (s) =>
          s.is(F.grainTaken) || s.is(F.grainDelivered) ? null : 'Lift a sack of flour',
        onInteract: (ctx) => {
          ctx.perform('collect', () => {
            ctx.state.set(F.grainTaken);
            ctx.carry('sack of flour');
            ctx.toast('Heavier than it looks. Flour, milled last week.');
          });
        },
      },
    ],
  };
}

export const TAVERN_STORE: SceneDef = {
  id: 'tavernStore',
  name: 'The Wakeful Hart — Back Room',
  build,
};
