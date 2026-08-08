import { Input } from '../core/input';
import { Loop } from '../core/loop';
import { Renderer, VIEW_H, VIEW_W } from '../gfx/renderer';
import { GameState } from '../story/state';
import { virtual } from '../core/touch';
import { FONT, FONT_SMALL, drawText, measure, panel } from './text';

export type TitleChoice = 'new' | 'continue';

/**
 * Title screen.
 *
 * The plan's definition of done starts here: title -> New Game -> opening scene
 * with no developer intervention, and Continue must restore a real save.
 */
export class TitleScreen {
  private renderer: Renderer;
  private input = new Input();
  private loop: Loop | null = null;
  private options: TitleChoice[] = [];
  private index = 0;
  private elapsed = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new Renderer(canvas);
    this.renderer.resize();
    window.addEventListener('resize', () => this.renderer.resize());
  }

  run(onChoose: (choice: TitleChoice) => void): void {
    this.options = GameState.hasSave() ? ['continue', 'new'] : ['new'];
    this.loop = new Loop(
      (dt) => {
        this.elapsed += dt;
        if (this.input.pressed('up')) this.index = (this.index + this.options.length - 1) % this.options.length;
        if (this.input.pressed('down')) this.index = (this.index + 1) % this.options.length;
        if (this.input.pressed('interact')) {
          const choice = this.options[this.index];
          this.loop?.stop();
          this.input.endFrame();
          onChoose(choice);
          return;
        }
        this.input.endFrame();
      },
      () => this.render(),
    );
    this.loop.start();
  }

  private render(): void {
    const r = this.renderer;
    r.clear('#0a0810');
    r.beginScreen();

    // A slow ember glow behind the title, in the chapter's colour.
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 0.9);
    const cx = VIEW_W / 2;
    r.rect(0, 74, VIEW_W, 44, '#1a0f0a', 0.85);
    r.rect(0, 74, VIEW_W, 1, '#4a2a14', 0.6 + 0.4 * pulse);
    r.rect(0, 117, VIEW_W, 1, '#4a2a14', 0.6 + 0.4 * pulse);

    const title = 'EMBERWAKE';
    const ctx = r.ctx;
    ctx.save();
    ctx.font = '24px ui-monospace, "DejaVu Sans Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#120a06';
    ctx.fillText(title, cx + 2, 84);
    ctx.fillStyle = `rgb(${230 + Math.round(20 * pulse)}, ${150 + Math.round(40 * pulse)}, 70)`;
    ctx.fillText(title, cx, 82);
    ctx.restore();

    drawText(r, 'B R I A R H O L L O W   —   C H A P T E R   O N E', cx, 112, {
      font: FONT_SMALL,
      colour: '#8a7860',
      align: 'center',
    });

    const boxW = 128;
    const boxX = Math.round(cx - boxW / 2);
    const boxY = 152;
    panel(r, boxX, boxY, boxW, 14 * this.options.length + 10, 0.9);
    this.options.forEach((option, i) => {
      const selected = i === this.index;
      const label = option === 'new' ? 'NEW GAME' : 'CONTINUE';
      drawText(r, `${selected ? '>' : ' '} ${label}`, boxX + 12, boxY + 7 + i * 14, {
        font: FONT,
        colour: selected ? '#ffd88f' : '#7d7060',
      });
    });

    const hint = virtual.everUsed ? 'stick to select    E to confirm' : 'W/S select    E confirm';
    drawText(r, hint, cx - measure(r, hint, FONT_SMALL) / 2, VIEW_H - 20, {
      font: FONT_SMALL,
      colour: '#5d5346',
    });
    r.present();
  }
}
