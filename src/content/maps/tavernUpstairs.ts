import { MapBuilder } from '../../world/mapbuilder';
import { TILE } from '../../world/tilesets';
import type { SceneContent, SceneDef } from '../../game/scene';

/**
 * The upstairs room where the chapter opens.
 *
 * Deliberately tiny and quiet: only movement and interact are enabled here, and
 * the single objective is to go down and speak to Nella. The player learns the
 * controls in a room where nothing can go wrong.
 */
const W = 14;
const H = 11;

function build(): SceneContent {
  const b = new MapBuilder(W, H, 'grass', 3);
  b.map.ground.fill(0);
  b.room(0, 0, W, H, 2, 0);

  b.propFrom('interiorProps', 90, 3, 6, { footprint: [2, 2] });
  b.propFrom('interiorProps', 10, 6, 5, { footprint: [2, 1] });
  b.propFrom('interiorProps', 117, 9, 9, { sorted: false });
  b.propFrom('interiorProps', 40, 8, 8, { footprint: [2, 1] });
  // The way down is a plain doorway rather than a stair prop: the pack's
  // staircases are drawn side-on and read wrong from directly above.
  b.propFrom('interiorProps', 39, 11, 3, { sorted: false });

  const map = b.build();

  return {
    map,
    tint: { colour: '#2b1a3a', alpha: 0.2 },
    spawns: {
      // Clear of the bed: the player's body box is 11x7 and reaches a tile
      // up and left of its ground point.
      start: { x: 6 * TILE + 8, y: 8 * TILE, facing: 'down' },
      fromStairs: { x: 11 * TILE + 8, y: 5 * TILE, facing: 'down' },
    },
    portals: [
      {
        x: 10 * TILE,
        y: 2 * TILE,
        w: TILE * 2,
        h: TILE * 2,
        toMap: 'tavern',
        toSpawn: 'fromStairs',
      },
    ],
    interactables: [
      {
        id: 'window',
        x: 6 * TILE,
        y: 3 * TILE,
        w: TILE * 3,
        h: TILE * 2,
        label: () => 'Look out of the window',
        onInteract: (ctx) =>
          ctx.say({
            lines: [
              { speaker: '', text: 'Briarhollow, from above. Smoke from the kitchen, the square already swept, Mara out in the south field.' },
              { speaker: '', text: 'An ordinary morning. You have had a hundred of them.' },
            ],
          }),
      },
    ],
  };
}

export const TAVERN_UPSTAIRS: SceneDef = {
  id: 'tavernUpstairs',
  name: 'Tavern - Upstairs',
  build,
};
