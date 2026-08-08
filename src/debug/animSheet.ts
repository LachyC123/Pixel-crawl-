import { Animator } from '../gfx/anim';
import { Renderer, VIEW_H, VIEW_W } from '../gfx/renderer';
import { CITIZEN_ANIMS, MOB_ANIMS, NPC_ANIMS, PLAYER_ANIMS, type Facing, type PlayerState } from '../game/animsets';

interface Cell {
  label: string;
  animator: Animator;
}

/**
 * Contact sheet of every animation in the pack.
 *
 * The plan warns that sheets vary in frame count and that the pack does not use
 * one anchor convention, so this scene exists to prove all of them line up on a
 * common ground line before content is built on top of them. Open with #anims.
 */
export class AnimSheet {
  private cells: Cell[] = [];
  private page = 0;
  private pages: Cell[][] = [];
  private readonly cols = 8;
  private readonly cellW = 58;
  private readonly cellH = 62;

  constructor() {
    const dirs: Facing[] = ['down', 'right', 'up'];
    for (const state of Object.keys(PLAYER_ANIMS) as PlayerState[]) {
      for (const dir of dirs) {
        this.cells.push({
          label: `${state}.${dir.slice(0, 1)}`,
          animator: new Animator(PLAYER_ANIMS[state][dir], `${state}:${dir}`),
        });
      }
    }
    for (const [name, set] of Object.entries(MOB_ANIMS)) {
      this.cells.push({ label: `${name}.idle`, animator: new Animator(set.idle, 'i') });
      this.cells.push({ label: `${name}.run`, animator: new Animator(set.run, 'r') });
      this.cells.push({ label: `${name}.die`, animator: new Animator(set.death, 'd') });
    }
    for (const [name, set] of Object.entries({ ...NPC_ANIMS, ...CITIZEN_ANIMS })) {
      this.cells.push({ label: `${name}.idle`, animator: new Animator(set.idle, 'i') });
      this.cells.push({ label: `${name}.run`, animator: new Animator(set.run, 'r') });
    }
    const perPage = this.cols * Math.floor((VIEW_H - 14) / this.cellH);
    for (let i = 0; i < this.cells.length; i += perPage) {
      this.pages.push(this.cells.slice(i, i + perPage));
    }
  }

  nextPage(): void {
    this.page = (this.page + 1) % this.pages.length;
  }

  setPage(n: number): void {
    this.page = Math.max(0, Math.min(this.pages.length - 1, n));
  }

  get pageCount(): number {
    return this.pages.length;
  }

  update(dt: number): void {
    for (const c of this.cells) {
      // Loop the one-shots so every state stays visible on the sheet.
      if (c.animator.finished) c.animator.play(c.animator.current, c.animator.playing, true);
      c.animator.update(dt);
    }
  }

  render(r: Renderer): void {
    r.clear('#16131c');
    r.beginScreen();
    const cells = this.pages[this.page] ?? [];
    const ctx = r.ctx;
    ctx.font = '8px ui-monospace, monospace';
    ctx.textBaseline = 'top';
    for (let i = 0; i < cells.length; i++) {
      const cx = (i % this.cols) * this.cellW + 4;
      const cy = Math.floor(i / this.cols) * this.cellH + 12;
      r.rect(cx, cy, this.cellW - 3, this.cellH - 4, '#201c2a');
      // Ground line: every sprite's feet must sit exactly here.
      const groundY = cy + this.cellH - 14;
      r.rect(cx, groundY, this.cellW - 3, 1, '#4c4160');
      const cell = cells[i];
      r.drawAnimFrame(cell.animator.current, cell.animator.frameIndex, cx + (this.cellW - 3) / 2, groundY);
      ctx.fillStyle = '#8f83a8';
      ctx.fillText(cell.label, cx + 2, cy + this.cellH - 12);
    }
    ctx.fillStyle = '#d8cbb0';
    ctx.fillText(
      `ANIMATION CONTACT SHEET  page ${this.page + 1}/${this.pages.length}  (Tab to page)`,
      4,
      2,
    );
    ctx.fillStyle = '#6f6486';
    ctx.fillText(`${this.cells.length} clips`, VIEW_W - 60, 2);
    r.present();
  }
}
