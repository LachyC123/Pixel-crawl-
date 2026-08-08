import { Renderer } from '../gfx/renderer';
import type { Scene } from '../game/scene';
import type { GameState } from '../story/state';

/**
 * Render an entire map to an offscreen canvas.
 *
 * A 480x270 viewport shows about a third of the village, which makes it
 * impossible to judge whether buildings, roads and scenery compose. This draws
 * the whole map at 1:1 so layout problems are visible in one image.
 *
 * Exposed as `__game.snapshot()` and consumed by tools/mapshot.mjs.
 */
export function snapshotMap(scene: Scene, state: GameState): string {
  const { map } = scene;
  const canvas = document.createElement('canvas');
  canvas.width = map.pixelW;
  canvas.height = map.pixelH;

  // Renderer culls to its buffer size, so give it one the size of the map.
  const renderer = new Renderer(canvas);
  const buffer = renderer.buffer;
  buffer.width = map.pixelW;
  buffer.height = map.pixelH;
  renderer.ctx.imageSmoothingEnabled = false;
  renderer.scale = 1;

  renderer.clear('#0b0910');
  renderer.setCamera(0, 0);
  renderer.beginWorld();
  map.drawLayer(renderer, 'ground');
  map.drawLayer(renderer, 'decor');
  map.drawProps(renderer);
  for (const npc of scene.npcs) npc.enqueue(renderer);
  renderer.drawSorted();
  map.drawLayer(renderer, 'overhead');
  scene.drawOverlay(renderer, state);
  if (scene.tint) renderer.overlay(scene.tint.colour, scene.tint.alpha);

  const out = document.createElement('canvas');
  out.width = map.pixelW;
  out.height = map.pixelH;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buffer, 0, 0);
  return out.toDataURL('image/png');
}

/**
 * Same, with the collision grid drawn over the top.
 *
 * Solid tiles are the thing most likely to be wrong in a hand-authored map -
 * a prop footprint one tile off is invisible until the player walks into it.
 */
export function snapshotCollision(scene: Scene, state: GameState): string {
  const data = snapshotMap(scene, state);
  const { map } = scene;
  const out = document.createElement('canvas');
  out.width = map.pixelW;
  out.height = map.pixelH;
  const ctx = out.getContext('2d')!;
  const img = new Image();
  img.src = data;
  ctx.drawImage(img, 0, 0);
  ctx.fillStyle = 'rgba(255,40,90,0.4)';
  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      if (map.isSolid(tx, ty)) ctx.fillRect(tx * 16, ty * 16, 16, 16);
    }
  }
  return out.toDataURL('image/png');
}
