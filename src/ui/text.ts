import type { Renderer } from '../gfx/renderer';

export const FONT = '8px ui-monospace, "DejaVu Sans Mono", monospace';
export const FONT_SMALL = '7px ui-monospace, "DejaVu Sans Mono", monospace';

export interface TextStyle {
  colour?: string;
  font?: string;
  /** Drop shadow keeps text legible over bright tiles. */
  shadow?: string;
  align?: CanvasTextAlign;
}

export function drawText(r: Renderer, text: string, x: number, y: number, style: TextStyle = {}): void {
  const ctx = r.ctx;
  ctx.save();
  ctx.font = style.font ?? FONT;
  ctx.textBaseline = 'top';
  ctx.textAlign = style.align ?? 'left';
  const px = Math.round(x);
  const py = Math.round(y);
  if (style.shadow !== 'none') {
    ctx.fillStyle = style.shadow ?? 'rgba(0,0,0,0.75)';
    ctx.fillText(text, px + 1, py + 1);
  }
  ctx.fillStyle = style.colour ?? '#efe3c8';
  ctx.fillText(text, px, py);
  ctx.restore();
}

export function measure(r: Renderer, text: string, font = FONT): number {
  const ctx = r.ctx;
  ctx.save();
  ctx.font = font;
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}

/** Greedy word wrap to a pixel width. */
export function wrap(r: Renderer, text: string, maxWidth: number, font = FONT): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (measure(r, candidate, font) <= maxWidth || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Parchment-ish panel used by every UI surface, so the HUD reads as one system. */
export function panel(r: Renderer, x: number, y: number, w: number, h: number, alpha = 0.92): void {
  r.rect(x, y, w, h, '#17131c', alpha);
  r.rect(x + 1, y + 1, w - 2, 1, '#3d3348', alpha);
  r.rect(x + 1, y + h - 2, w - 2, 1, '#0c0910', alpha);
  r.strokeRect(x, y, w, h, '#5b4a36');
}
