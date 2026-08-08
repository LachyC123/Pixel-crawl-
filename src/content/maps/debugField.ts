import { MapBuilder } from '../../world/mapbuilder';
import type { TileMap } from '../../world/tilemap';

/**
 * Scratch map used to eyeball terrain blending and animation alignment.
 *
 * Not part of the campaign - reachable only through the debug scene switch.
 */
export function buildDebugField(): TileMap {
  const b = new MapBuilder(40, 30, 'grass', 4242);
  b.terrainPath('dirt', 4, 15, 34, 15, 5);
  b.terrainPath('dirt', 20, 4, 20, 26, 3, false);
  b.terrainBlob('stone', 12, 8, 4);
  b.terrainBlob('stone', 30, 22, 3.5);
  b.terrainRect('stone', 26, 5, 6, 5);
  b.bakeTerrain();
  b.solidBorder(1);
  return b.build();
}
