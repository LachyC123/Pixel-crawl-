import { Animator } from '../gfx/anim';
import { Renderer } from '../gfx/renderer';
import type { TileMap } from '../world/tilemap';
import type { Facing } from './animsets';

/**
 * Anything that stands on the ground and can be walked into.
 *
 * Position is the actor's ground point (feet), which doubles as the y-sort key,
 * so a shared convention keeps the player, NPCs, mobs and tall props consistent.
 */
export abstract class Actor {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  facing: Facing = 'down';
  /** Body box, in pixels, centred on x and rising from y. */
  bodyW = 11;
  bodyH = 8;
  hp = 1;
  maxHp = 1;
  dead = false;
  /** Actors flash white briefly when hit; drives the tint in draw(). */
  flash = 0;
  animator!: Animator;
  /** Set false for corpses and scenery so they stop blocking movement. */
  blocks = true;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  get left(): number {
    return this.x - this.bodyW / 2;
  }

  get top(): number {
    return this.y - this.bodyH;
  }

  /** Axis-separated tile collision; sliding along walls falls out for free. */
  moveAndCollide(map: TileMap, dx: number, dy: number, others: Actor[] = []): void {
    this.moveAxis(map, others, dx, 0);
    this.moveAxis(map, others, 0, dy);
  }

  /**
   * Move along one axis, stopping flush against whatever is in the way.
   *
   * Sub-pixel deltas have to be handled properly: at walking speed one frame is
   * about 0.8px, so a whole-pixel fallback step would either overshoot or, if
   * the single pixel is blocked, refuse to move at all.
   */
  private moveAxis(map: TileMap, others: Actor[], dx: number, dy: number): void {
    if (dx === 0 && dy === 0) return;
    const ox = this.x;
    const oy = this.y;
    this.x += dx;
    this.y += dy;
    if (!this.collides(map, others)) return;
    this.x = ox;
    this.y = oy;
    // Creep forward in fractions of the requested move to end up touching.
    const steps = Math.max(2, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 4));
    const sx = dx / steps;
    const sy = dy / steps;
    for (let i = 0; i < steps; i++) {
      this.x += sx;
      this.y += sy;
      if (this.collides(map, others)) {
        this.x -= sx;
        this.y -= sy;
        return;
      }
    }
  }

  collides(map: TileMap, others: Actor[] = []): boolean {
    const l = this.left;
    const t = this.top;
    const r = l + this.bodyW - 1;
    const b = t + this.bodyH - 1;
    if (
      map.isSolidAtPixel(l, t) ||
      map.isSolidAtPixel(r, t) ||
      map.isSolidAtPixel(l, b) ||
      map.isSolidAtPixel(r, b) ||
      map.isSolidAtPixel((l + r) / 2, b)
    ) {
      return true;
    }
    for (const o of others) {
      if (o === this || o.dead || !o.blocks) continue;
      if (l < o.left + o.bodyW && r > o.left && t < o.top + o.bodyH && b > o.top) return true;
    }
    return false;
  }

  update(dt: number): void {
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt);
    this.animator.update(dt);
  }

  /** Queue this actor into the renderer's y-sorted list. */
  enqueue(r: Renderer): void {
    r.push(this.y, () => this.draw(r));
  }

  draw(r: Renderer): void {
    r.shadow(this.x, this.y - 1, Math.max(5, this.bodyW / 2));
    // Direction is baked into the chosen animation (the "left" variants carry
    // flip), so nothing extra is mirrored here.
    const anim = this.animator.current;
    const frame = this.animator.frameIndex;
    if (this.flash > 0) r.drawAnimFrameTinted(anim, frame, this.x, this.y, '#ffffff', 0.75);
    else r.drawAnimFrame(anim, frame, this.x, this.y);
  }

  damage(amount: number): void {
    if (this.dead) return;
    this.hp -= amount;
    this.flash = 0.12;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.blocks = false;
    }
  }
}
