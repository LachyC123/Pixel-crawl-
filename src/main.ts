import { Input } from './core/input';
import { Loop } from './core/loop';
import { assets } from './gfx/assets';
import { Camera } from './gfx/camera';
import { Renderer } from './gfx/renderer';
import { Player } from './game/player';
import { buildDebugField } from './content/maps/debugField';
import { AnimSheet } from './debug/animSheet';
import type { TileMap } from './world/tilemap';
import type { Actor } from './game/actor';

/** Minimal harness while the engine comes up; the campaign shell replaces it. */
class Sandbox {
  private renderer: Renderer;
  private input = new Input();
  private camera = new Camera();
  private map: TileMap;
  private player: Player;
  private actors: Actor[] = [];
  private loop: Loop;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new Renderer(canvas);
    this.renderer.resize();
    window.addEventListener('resize', () => this.renderer.resize());
    this.map = buildDebugField();
    this.camera.setBounds(this.map.pixelW, this.map.pixelH);
    this.player = new Player(20 * 16 + 8, 15 * 16 + 8);
    this.player.combatUnlocked = true;
    this.player.unlockedStyles.add('slice');
    this.player.unlockedStyles.add('pierce');
    this.player.unlockedStyles.add('crush');
    this.loop = new Loop(
      (dt) => this.update(dt),
      () => this.render(),
    );
  }

  start(): void {
    this.camera.follow(this.player.x, this.player.y);
    this.camera.snap();
    this.loop.start();
    (window as unknown as { __game: Sandbox }).__game = this;
  }

  private update(dt: number): void {
    this.player.control(dt, this.input, this.map, this.actors);
    for (const a of this.actors) a.update(dt);
    this.camera.follow(this.player.x, this.player.y);
    this.camera.update(dt);
    this.input.endFrame();
  }

  private render(): void {
    const r = this.renderer;
    r.clear();
    r.setCamera(this.camera.x, this.camera.y);
    r.beginWorld();
    this.map.drawLayer(r, 'ground');
    this.map.drawLayer(r, 'decor');
    this.map.drawProps(r);
    this.player.enqueue(r);
    for (const a of this.actors) a.enqueue(r);
    r.drawSorted();
    this.map.drawLayer(r, 'overhead');
    r.present();
  }
}

/** #anims opens the animation contact sheet instead of the world. */
function startAnimSheet(canvas: HTMLCanvasElement): void {
  const renderer = new Renderer(canvas);
  renderer.resize();
  window.addEventListener('resize', () => renderer.resize());
  const sheet = new AnimSheet();
  const input = new Input();
  const loop = new Loop(
    (dt) => {
      if (input.pressed('menu')) sheet.nextPage();
      sheet.update(dt);
      input.endFrame();
    },
    () => sheet.render(renderer),
  );
  loop.start();
  (window as unknown as { __sheet: AnimSheet }).__sheet = sheet;
}

async function boot(): Promise<void> {
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  await assets.loadAll();
  document.getElementById('boot')?.classList.add('hidden');
  if (location.hash === '#anims') startAnimSheet(canvas);
  else new Sandbox(canvas).start();
}

boot().catch((err) => {
  const el = document.getElementById('boot');
  if (el) el.textContent = `BOOT FAILED: ${String(err)}`;
  console.error(err);
});
