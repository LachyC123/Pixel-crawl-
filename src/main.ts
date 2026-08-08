import { Input } from './core/input';
import { Loop } from './core/loop';
import { assets } from './gfx/assets';
import { Renderer } from './gfx/renderer';
import { AnimSheet } from './debug/animSheet';
import { Game } from './game/game';
import { GameState } from './story/state';
import { CHAPTER_ONE } from './content/story/prologue';
import { TAVERN } from './content/maps/tavern';
import { TAVERN_UPSTAIRS } from './content/maps/tavernUpstairs';
import { TAVERN_STORE } from './content/maps/tavernStore';
import { VILLAGE } from './content/maps/village';
import { FARM } from './content/maps/farm';
import { RIVER } from './content/maps/river';
import { TitleScreen } from './ui/title';
import { TouchControls, isTouchDevice, virtual } from './core/touch';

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

let touch: TouchControls | null = null;

/**
 * On-screen controls, created once for touch devices.
 *
 * The attack buttons only appear after Rook's training unlocks each style,
 * matching the rule that new mechanics arrive inside story scenes.
 */
function ensureTouchControls(getState: () => GameState | null): void {
  if (touch || !isTouchDevice()) return;
  touch = new TouchControls([
    { action: 'interact', label: 'E' },
    { action: 'run', label: 'RUN' },
    { action: 'slice', label: 'J', visible: () => getState()?.styles.has('slice') ?? false },
    { action: 'pierce', label: 'K', visible: () => getState()?.styles.has('pierce') ?? false },
    { action: 'crush', label: 'L', visible: () => getState()?.styles.has('crush') ?? false },
  ]);
  touch.refresh();
  // Cheap enough to re-evaluate on a timer; unlocks are rare and event-free.
  setInterval(() => touch?.refresh(), 500);
}

function startGame(canvas: HTMLCanvasElement, state: GameState, fresh: boolean): void {
  const game = new Game(canvas, state);
  game.registerScenes(TAVERN_UPSTAIRS, TAVERN, TAVERN_STORE, VILLAGE, FARM, RIVER);
  game.quests.register(...CHAPTER_ONE);
  if (fresh) {
    state.mapId = 'tavernUpstairs';
    state.spawnId = 'start';
    game.quests.start('prologue', state);
  }
  ensureTouchControls(() => state);
  game.start();
}

function bootText(): HTMLElement | null {
  return document.getElementById('boot-text');
}

/** Report a boot failure on screen - the console is not where players look. */
function bootFail(html: string): void {
  const el = bootText();
  if (!el) return;
  el.innerHTML = html;
  el.className = 'boot-error';
}

async function boot(): Promise<void> {
  // Snapshot of the touch layer, for tools/mobiletest.mjs.
  (window as unknown as Record<string, unknown>).__virtualProbe = () => ({
    axisX: virtual.axisX,
    axisY: virtual.axisY,
    stickActive: virtual.stickActive,
    held: [...virtual.held],
    everUsed: virtual.everUsed,
  });
  // Tells the fallback watchdog in index.html that the module did start.
  (window as unknown as { __emberwakeBooting: boolean }).__emberwakeBooting = true;
  const canvas = document.getElementById('game') as HTMLCanvasElement;

  const label = bootText();
  const missing = await assets.loadAll((loaded, total) => {
    if (label) label.textContent = `LOADING BRIARHOLLOW…  ${loaded}/${total}`;
  });
  if (missing.length) {
    const shown = missing.slice(0, 6).map((p) => `<br>${p}`).join('');
    bootFail(
      `${missing.length} art file(s) could not be loaded, so the game cannot start.` +
        `<br><br>Check that <b>public/assets/pixelcrawler/</b> is being served:${shown}` +
        (missing.length > 6 ? `<br>…and ${missing.length - 6} more` : ''),
    );
    return;
  }
  document.getElementById('boot')?.classList.add('hidden');

  if (location.hash === '#anims') {
    startAnimSheet(canvas);
    return;
  }

  // #skip jumps straight into a fresh run, which is what the screenshot
  // harness uses; otherwise the title screen decides new game vs continue.
  if (location.hash === '#skip') {
    startGame(canvas, new GameState(), true);
    return;
  }

  ensureTouchControls(() => null);
  const title = new TitleScreen(canvas);
  title.run((choice) => {
    if (choice === 'continue') {
      const restored = GameState.restore();
      if (restored) {
        startGame(canvas, restored, false);
        return;
      }
    }
    GameState.clear();
    startGame(canvas, new GameState(), true);
  });
}

boot().catch((err) => {
  bootFail(`The game failed to start.<br><br><b>${String(err)}</b><br><br>See the browser console for the full stack.`);
  console.error(err);
});
