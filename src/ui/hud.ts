import { Renderer, VIEW_H, VIEW_W } from '../gfx/renderer';
import type { DialogueRunner } from '../story/dialogue';
import type { GameState } from '../story/state';
import type { Player } from '../game/player';
import { virtual } from '../core/touch';
import { FONT_SMALL, drawText, measure, panel, wrap } from './text';

/**
 * The chapter HUD.
 *
 * Deliberately minimal and staged: the objective banner is always present in
 * plain language, while the health bar and attack strip only appear once Rook's
 * training unlocks combat, so new mechanics arrive inside story scenes.
 */
export class Hud {
  private objective: string | null = null;
  private objectiveFlash = 0;
  private toastText = '';
  private toastTimer = 0;
  private questTitle = '';

  setObjective(text: string | null, questTitle = this.questTitle): void {
    if (text === this.objective) return;
    this.objective = text;
    this.questTitle = questTitle;
    this.objectiveFlash = text ? 2.4 : 0;
  }

  toast(text: string): void {
    this.toastText = text;
    this.toastTimer = 2.6;
  }

  update(dt: number): void {
    if (this.objectiveFlash > 0) this.objectiveFlash -= dt;
    if (this.toastTimer > 0) this.toastTimer -= dt;
  }

  draw(
    r: Renderer,
    state: GameState,
    player: Player,
    prompt: string | null,
    dialogue: DialogueRunner,
    marker: { x: number; y: number } | null = null,
  ): void {
    r.beginScreen();
    if (!dialogue.active) {
      // The pointer goes under the panels so it never covers the objective.
      if (marker && !prompt) this.drawMarker(r, marker);
      this.drawObjective(r);
      if (prompt) this.drawPrompt(r, prompt);
    }
    if (state.combatUnlocked) this.drawVitals(r, player, state);
    if (state.carrying) this.drawCarrying(r, state.carrying);
    if (this.toastTimer > 0) this.drawToast(r);
    if (dialogue.active) this.drawDialogue(r, dialogue);
  }

  private drawObjective(r: Renderer): void {
    if (!this.objective) return;
    const lines = wrap(r, this.objective, VIEW_W - 28, FONT_SMALL);
    const h = 12 + lines.length * 9;
    const w = Math.min(
      VIEW_W - 16,
      Math.max(measure(r, this.questTitle, FONT_SMALL), ...lines.map((l) => measure(r, l, FONT_SMALL))) + 16,
    );
    const x = Math.round((VIEW_W - w) / 2);
    panel(r, x, 4, w, h, 0.85);
    // The banner brightens briefly whenever the objective changes.
    const hot = this.objectiveFlash > 0;
    drawText(r, this.questTitle, x + 8, 8, {
      font: FONT_SMALL,
      colour: hot ? '#e8b761' : '#9d8c6a',
    });
    lines.forEach((line, i) => {
      drawText(r, line, x + 8, 17 + i * 9, {
        font: FONT_SMALL,
        colour: hot ? '#fff6df' : '#d6c8a8',
      });
    });
  }

  /**
   * Point at the current objective.
   *
   * On screen it bobs above the target; off screen it pins to the edge and
   * aims that way, so "where do I go" is answerable at a glance without a
   * minimap. It hides whenever an interaction prompt is showing - at that
   * point the player has arrived and the pointer is just noise.
   */
  private drawMarker(r: Renderer, marker: { x: number; y: number }): void {
    const margin = 14;
    const bob = Math.sin(performance.now() / 320) * 2;
    const onScreen =
      marker.x > margin && marker.x < VIEW_W - margin && marker.y > margin && marker.y < VIEW_H - margin;

    if (onScreen) {
      const x = Math.round(marker.x);
      const y = Math.round(marker.y - 22 + bob);
      this.chevron(r, x, y, Math.PI / 2);
      return;
    }

    // Clamp to the screen edge and rotate towards the target.
    const cx = VIEW_W / 2;
    const cy = VIEW_H / 2;
    const angle = Math.atan2(marker.y - cy, marker.x - cx);
    const x = Math.max(margin, Math.min(VIEW_W - margin, cx + Math.cos(angle) * VIEW_W));
    const y = Math.max(margin, Math.min(VIEW_H - margin, cy + Math.sin(angle) * VIEW_H));
    this.chevron(r, Math.round(x), Math.round(y), angle);
  }

  /** A small filled arrowhead pointing along `angle`. */
  private chevron(r: Renderer, x: number, y: number, angle: number): void {
    const ctx = r.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fillStyle = '#e8b761';
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 1;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawPrompt(r: Renderer, prompt: string): void {
    // Touch players have a button, not a key, so do not name one.
    const label = virtual.everUsed ? prompt : `[E] ${prompt}`;
    const w = measure(r, label, FONT_SMALL) + 12;
    const x = Math.round((VIEW_W - w) / 2);
    const y = VIEW_H - 26;
    panel(r, x, y, w, 13, 0.88);
    drawText(r, label, x + 6, y + 3, { font: FONT_SMALL, colour: '#f2dfae' });
  }

  private drawVitals(r: Renderer, player: Player, state: GameState): void {
    const x = 6;
    const y = VIEW_H - 18;
    const w = 62;
    panel(r, x, y, w + 4, 12, 0.85);
    const frac = Math.max(0, player.hp / player.maxHp);
    r.rect(x + 2, y + 4, w, 4, '#3a1d1d');
    r.rect(x + 2, y + 4, Math.round(w * frac), 4, frac > 0.35 ? '#c0392b' : '#e07a3a');
    // Attack strip - only the styles Rook has actually taught.
    const styles: Array<[string, string]> = virtual.everUsed
      ? [['', 'slice'], ['', 'pierce'], ['', 'crush']]
      : [
          ['J', 'slice'],
          ['K', 'pierce'],
          ['L', 'crush'],
        ];
    let sx = x + w + 12;
    for (const [key, style] of styles) {
      if (!state.styles.has(style as 'slice' | 'pierce' | 'crush')) continue;
      const label = key ? `${key} ${style.toUpperCase()}` : style.toUpperCase();
      const lw = measure(r, label, FONT_SMALL) + 8;
      panel(r, sx, y, lw, 12, 0.8);
      drawText(r, label, sx + 4, y + 3, {
        font: FONT_SMALL,
        colour: player.attackStyle === style ? '#ffd98a' : '#9d8c6a',
      });
      sx += lw + 3;
    }
  }

  private drawCarrying(r: Renderer, item: string): void {
    const label = `Carrying: ${item}`;
    const w = measure(r, label, FONT_SMALL) + 12;
    const x = VIEW_W - w - 6;
    panel(r, x, VIEW_H - 18, w, 12, 0.85);
    drawText(r, label, x + 6, VIEW_H - 15, { font: FONT_SMALL, colour: '#cbb894' });
  }

  private drawToast(r: Renderer): void {
    const alpha = Math.min(1, this.toastTimer);
    const w = measure(r, this.toastText, FONT_SMALL) + 16;
    const x = Math.round((VIEW_W - w) / 2);
    const y = 48;
    panel(r, x, y, w, 14, 0.85 * alpha);
    drawText(r, this.toastText, x + 8, y + 4, {
      font: FONT_SMALL,
      colour: `rgba(240,224,180,${alpha})`,
    });
  }

  private drawDialogue(r: Renderer, dialogue: DialogueRunner): void {
    const line = dialogue.line;
    const choices = dialogue.choices;
    const boxH = 58;
    const y = VIEW_H - boxH - 6;
    const x = 10;
    const w = VIEW_W - 20;
    panel(r, x, y, w, boxH, 0.95);

    if (choices) {
      drawText(r, 'Choose:', x + 8, y + 7, { font: FONT_SMALL, colour: '#9d8c6a' });
      choices.forEach((choice, i) => {
        const selected = i === dialogue.selectedChoice;
        drawText(r, `${selected ? '>' : ' '} ${choice.label}`, x + 10, y + 20 + i * 10, {
          font: FONT_SMALL,
          colour: selected ? '#ffe6ac' : '#998a72',
        });
      });
      return;
    }

    if (!line) return;
    drawText(r, line.speaker.toUpperCase(), x + 8, y + 6, { font: FONT_SMALL, colour: '#e8b761' });
    const lines = wrap(r, dialogue.visibleText, w - 18, FONT_SMALL);
    lines.slice(0, 4).forEach((text, i) => {
      drawText(r, text, x + 8, y + 19 + i * 9, { font: FONT_SMALL, colour: '#efe3c8' });
    });
    if (dialogue.fullyRevealed) {
      // Blinking continue caret.
      const t = Math.floor(performance.now() / 400) % 2;
      if (t === 0) drawText(r, '▼', x + w - 14, y + boxH - 12, { font: FONT_SMALL, colour: '#e8b761' });
    }
  }
}
