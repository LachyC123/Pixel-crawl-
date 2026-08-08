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
import { VILLAGE } from './content/maps/village';
import { FARM } from './content/maps/farm';
import { RIVER } from './content/maps/river';
import { TitleScreen } from './ui/title';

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

function startGame(canvas: HTMLCanvasElement, state: GameState, fresh: boolean): void {
  const game = new Game(canvas, state);
  game.registerScenes(TAVERN_UPSTAIRS, TAVERN, VILLAGE, FARM, RIVER);
  game.quests.register(...CHAPTER_ONE);
  if (fresh) {
    state.mapId = 'tavernUpstairs';
    state.spawnId = 'start';
    game.quests.start('prologue', state);
  }
  game.start();
}

async function boot(): Promise<void> {
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  await assets.loadAll();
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
  const el = document.getElementById('boot');
  if (el) el.textContent = `BOOT FAILED: ${String(err)}`;
  console.error(err);
});
