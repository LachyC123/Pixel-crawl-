import { clamp, lerp } from '../core/math';
import { VIEW_H, VIEW_W } from './renderer';

/**
 * Follow camera with a soft deadzone and map clamping.
 *
 * Small maps that fit on screen are centred instead of clamped to a corner, so
 * interiors like the tavern read as rooms rather than scrolling levels.
 */
export class Camera {
  x = 0;
  y = 0;
  private targetX = 0;
  private targetY = 0;
  mapW = VIEW_W;
  mapH = VIEW_H;
  /** Extra vertical bias so the player sits slightly below centre. */
  lookAhead = 12;

  setBounds(mapW: number, mapH: number): void {
    this.mapW = mapW;
    this.mapH = mapH;
  }

  follow(px: number, py: number): void {
    this.targetX = px - VIEW_W / 2;
    this.targetY = py - VIEW_H / 2 - this.lookAhead;
  }

  /** Jump straight to the target - used on map entry so there is no slide-in. */
  snap(): void {
    this.x = this.targetX;
    this.y = this.targetY;
    this.clampToBounds();
  }

  update(dt: number): void {
    const smoothing = 1 - Math.pow(0.0001, dt);
    this.x = lerp(this.x, this.targetX, smoothing);
    this.y = lerp(this.y, this.targetY, smoothing);
    this.clampToBounds();
  }

  private clampToBounds(): void {
    this.x = this.mapW <= VIEW_W ? (this.mapW - VIEW_W) / 2 : clamp(this.x, 0, this.mapW - VIEW_W);
    this.y = this.mapH <= VIEW_H ? (this.mapH - VIEW_H) / 2 : clamp(this.y, 0, this.mapH - VIEW_H);
  }
}
