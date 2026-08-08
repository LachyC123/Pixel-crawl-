import { MapBuilder } from '../../world/mapbuilder';
import { TILE } from '../../world/tilesets';
import type { SceneContent, SceneDef } from '../../game/scene';
import { MARA } from '../story/cast';
import { ROOF, house } from './buildings';
import { F } from '../story/flags';

/**
 * Mara's south farm.
 *
 * The Prologue's watering and collecting happen here so the player has a
 * reason to care about the field before Q2 burns it. Only three watering
 * interactions are required - this is narrative interaction, not a farming sim.
 */
const W = 36;
const H = 30;

/** Tile columns of the three crop rows the player waters. */
const ROWS = [10, 15, 20];

function build(): SceneContent {
  const b = new MapBuilder(W, H, 'grass', 55);

  b.terrainRect('dirt', 8, 8, 15, 14);
  b.terrainPath('dirt', 17, 2, 17, 8, 4, false);
  b.bakeTerrain();
  b.solidBorder(1);

  // Crop rows. The dirt terrain already reads as turned soil, so the rows are
  // just the crops themselves - the pack's soil prop is a grey stone patch and
  // fights the field underneath it.
  for (const cx of ROWS) {
    for (let y = 10; y <= 18; y++) {
      b.propFrom('farm', 21, cx, y, { sorted: false });
      if (y % 3 === 0) b.propFrom('farm', 15, cx, y, { sorted: false });
    }
  }

  // Ripe patch the player collects from.
  for (let y = 12; y <= 16; y += 2) {
    for (let x = 25; x <= 28; x += 2) b.propFrom('farm', 31, x, y, { sorted: false });
  }

  // Fences, scarecrow and the farmhouse frame the field.
  for (let x = 7; x <= 23; x += 2) {
    b.propFrom('farm', 33, x, 8, { footprint: [2, 1] });
    b.propFrom('farm', 33, x, 23, { footprint: [2, 1] });
  }
  b.propFrom('farm', 17, 24, 9, { footprint: [1, 1] });
  // Mara's farmhouse, built with the same recipe as the village.
  house(b, 5, 6, 'log', ROOF.slate);

  for (const [tx, ty] of [
    [2, 12],
    [3, 20],
    [32, 6],
    [33, 22],
    [30, 27],
  ]) {
    b.propFrom('treeMed', 0, tx, ty, { footprint: [2, 1] });
  }
  b.propFrom('resources', 0, 26, 20, { footprint: [1, 1] });
  b.propFrom('farm', 26, 27, 21, { footprint: [1, 1] });

  const map = b.build();

  const wateringSpots = ROWS.map((cx, i) => ({
    id: `crop-row-${i}`,
    x: (cx - 1) * TILE,
    y: 10 * TILE,
    w: TILE * 3,
    h: TILE * 9,
    label: (s: import('../../story/state').GameState) =>
      s.is(`row${i}Watered`) || !s.is(F.metMara) ? null : 'Water this row',
    onInteract: (ctx: import('../../game/scene').InteractionContext) => {
      ctx.perform('water', () => {
        ctx.state.set(`row${i}Watered`);
        const done = ctx.state.add(F.cropsWatered);
        ctx.toast(done >= 3 ? 'All three rows watered.' : `Row watered (${done}/3).`);
      });
    },
  }));

  return {
    map,
    spawns: {
      start: { x: 17 * TILE, y: 12 * TILE, facing: 'down' },
      fromVillage: { x: 17 * TILE + 8, y: 3 * TILE, facing: 'down' },
    },
    npcs: [MARA],
    portals: [
      {
        x: 15 * TILE,
        y: 0,
        w: TILE * 5,
        h: TILE * 2,
        toMap: 'village',
        toSpawn: 'fromFarm',
      },
    ],
    interactables: [
      ...wateringSpots,
      {
        id: 'produce-patch',
        x: 24 * TILE,
        y: 11 * TILE,
        w: TILE * 6,
        h: TILE * 7,
        label: (s) => {
          if (s.is(F.produceCollected)) return null;
          if (s.get(F.cropsWatered) < 3) return null;
          return 'Collect the ripe produce';
        },
        onInteract: (ctx) => {
          ctx.perform('collect', () => {
            ctx.state.set(F.produceCollected);
            ctx.player.carrying = "Mara's basket";
            ctx.state.carrying = "Mara's basket";
            ctx.toast('Vegetables and herbs, still cold from the morning.');
          });
        },
      },
    ],
  };
}

export const FARM: SceneDef = {
  id: 'farm',
  name: 'South Farm',
  build,
};
