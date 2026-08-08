import { assets } from './assets';
import type { ResolvedAnim } from './anim';
import { clamp } from '../core/math';

/**
 * Internal resolution. Everything is drawn into a buffer this size and then
 * blitted to the display canvas at an integer scale, which is what keeps the
 * pixel art crisp and the world scale consistent (16px tiles, ~30 tiles across).
 */
export const VIEW_W = 480;
export const VIEW_H = 270;

export interface DrawnSprite {
  /** Sort key - the actor's ground line, so overlaps resolve like a top-down world. */
  depth: number;
  draw: (r: Renderer) => void;
}

export class Renderer {
  readonly buffer: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  private display: HTMLCanvasElement;
  private displayCtx: CanvasRenderingContext2D;
  camX = 0;
  camY = 0;
  scale = 1;
  private queue: DrawnSprite[] = [];

  constructor(display: HTMLCanvasElement) {
    this.display = display;
    this.buffer = document.createElement('canvas');
    this.buffer.width = VIEW_W;
    this.buffer.height = VIEW_H;
    const bctx = this.buffer.getContext('2d');
    const dctx = display.getContext('2d');
    if (!bctx || !dctx) throw new Error('2d context unavailable');
    this.ctx = bctx;
    this.displayCtx = dctx;
    this.ctx.imageSmoothingEnabled = false;
    this.displayCtx.imageSmoothingEnabled = false;
  }

  /**
   * Fit the buffer to the window.
   *
   * The backing store stays an integer multiple of the 480x270 buffer so the
   * blit never resamples, and CSS then scales that to fit the viewport - which
   * may be fractional. Integer-only sizing breaks on phones: a 390pt-wide
   * iPhone gives a scale of 0, and forcing a minimum of 1 pushes a 480px canvas
   * off the side of the screen.
   */
  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const fit = Math.min(w / VIEW_W, h / VIEW_H);
    // Render at least 1x, and up to 4x on high-density displays for crispness.
    const scale = Math.max(1, Math.min(4, Math.floor(fit * (window.devicePixelRatio || 1))));
    this.scale = scale;
    this.display.width = VIEW_W * scale;
    this.display.height = VIEW_H * scale;
    // CSS size is the fitted size, letterboxed, and may be fractional.
    this.display.style.width = `${Math.floor(VIEW_W * fit)}px`;
    this.display.style.height = `${Math.floor(VIEW_H * fit)}px`;
    this.displayCtx.imageSmoothingEnabled = false;
  }

  clear(colour = '#0d0b10'): void {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.fillStyle = colour;
    this.ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  /** Camera is snapped to whole pixels; sub-pixel scroll shimmers on pixel art. */
  setCamera(x: number, y: number): void {
    this.camX = Math.round(x);
    this.camY = Math.round(y);
  }

  /** Screen-space transform for world drawing. */
  beginWorld(): void {
    this.ctx.setTransform(1, 0, 0, 1, -this.camX, -this.camY);
  }

  beginScreen(): void {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** Queue a y-sorted sprite; flushed by drawSorted(). */
  push(depth: number, draw: (r: Renderer) => void): void {
    this.queue.push({ depth, draw });
  }

  drawSorted(): void {
    this.queue.sort((a, b) => a.depth - b.depth);
    for (const item of this.queue) item.draw(this);
    this.queue.length = 0;
  }

  /** Blit a rectangle out of a source image. */
  blit(
    imageKey: string,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    dx: number,
    dy: number,
    flip = false,
  ): void {
    const img = assets.image(imageKey);
    const x = Math.round(dx);
    const y = Math.round(dy);
    if (flip) {
      this.ctx.save();
      this.ctx.translate(x + sw, y);
      this.ctx.scale(-1, 1);
      this.ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      this.ctx.restore();
    } else {
      this.ctx.drawImage(img, sx, sy, sw, sh, x, y, sw, sh);
    }
  }

  /**
   * Draw one animation frame with its ground anchor at (x, y).
   *
   * The anchor comes from the manifest, which measured it off the art, so a 32px
   * mob cell and a 64px player cell both land their feet on the same ground line.
   */
  drawAnimFrame(anim: ResolvedAnim, frame: number, x: number, y: number, flip = false): void {
    const { info } = anim;
    const sx = frame * info.frameW;
    const doFlip = flip !== Boolean(anim.flip);
    const ax = doFlip ? info.frameW - info.anchorX : info.anchorX;
    this.blit(
      info.path,
      sx,
      0,
      info.frameW,
      info.frameH,
      x - ax,
      y - info.anchorY,
      doFlip,
    );
  }

  /**
   * Same as drawAnimFrame but flooded with a colour - the hit flash.
   *
   * The frame is composited on a scratch canvas so the tint clips to the
   * sprite's own pixels instead of painting a rectangle over the world.
   */
  drawAnimFrameTinted(
    anim: ResolvedAnim,
    frame: number,
    x: number,
    y: number,
    colour: string,
    strength: number,
    flip = false,
  ): void {
    const { info } = anim;
    const doFlip = flip !== Boolean(anim.flip);
    const s = this.scratch(info.frameW, info.frameH);
    s.clearRect(0, 0, info.frameW, info.frameH);
    s.save();
    if (doFlip) {
      s.translate(info.frameW, 0);
      s.scale(-1, 1);
    }
    s.drawImage(
      assets.image(info.path),
      frame * info.frameW,
      0,
      info.frameW,
      info.frameH,
      0,
      0,
      info.frameW,
      info.frameH,
    );
    s.restore();
    s.globalCompositeOperation = 'source-atop';
    s.globalAlpha = strength;
    s.fillStyle = colour;
    s.fillRect(0, 0, info.frameW, info.frameH);
    s.globalAlpha = 1;
    s.globalCompositeOperation = 'source-over';
    const ax = doFlip ? info.frameW - info.anchorX : info.anchorX;
    this.ctx.drawImage(this.scratchCanvas!, Math.round(x - ax), Math.round(y - info.anchorY));
  }

  private scratchCanvas: HTMLCanvasElement | null = null;
  private scratchCtx: CanvasRenderingContext2D | null = null;

  private scratch(w: number, h: number): CanvasRenderingContext2D {
    if (!this.scratchCanvas) {
      this.scratchCanvas = document.createElement('canvas');
      this.scratchCtx = this.scratchCanvas.getContext('2d');
    }
    const c = this.scratchCanvas;
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const ctx = this.scratchCtx!;
    ctx.imageSmoothingEnabled = false;
    return ctx;
  }

  /** Soft elliptical drop shadow - grounds actors that have no baked shadow. */
  shadow(x: number, y: number, rx: number, ry = rx * 0.45, alpha = 0.32): void {
    const c = this.ctx;
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = '#000000';
    c.beginPath();
    c.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  rect(x: number, y: number, w: number, h: number, colour: string, alpha = 1): void {
    const c = this.ctx;
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = colour;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    c.restore();
  }

  strokeRect(x: number, y: number, w: number, h: number, colour: string): void {
    const c = this.ctx;
    c.save();
    c.strokeStyle = colour;
    c.lineWidth = 1;
    c.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
    c.restore();
  }

  /** Full-screen tint, used for fades and the night siege lighting. */
  overlay(colour: string, alpha: number): void {
    if (alpha <= 0) return;
    this.beginScreen();
    const c = this.ctx;
    c.save();
    c.globalAlpha = clamp(alpha, 0, 1);
    c.fillStyle = colour;
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    c.restore();
  }

  present(): void {
    this.displayCtx.setTransform(1, 0, 0, 1, 0, 0);
    this.displayCtx.imageSmoothingEnabled = false;
    this.displayCtx.clearRect(0, 0, this.display.width, this.display.height);
    this.displayCtx.drawImage(
      this.buffer,
      0,
      0,
      VIEW_W,
      VIEW_H,
      0,
      0,
      VIEW_W * this.scale,
      VIEW_H * this.scale,
    );
  }
}
