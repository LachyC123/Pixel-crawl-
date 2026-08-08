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
    if (dx !== 0) {
      this.x += dx;
      if (this.collides(map, others)) {
        this.x -= dx;
        // Step in single pixels so we end up flush against the wall.
        const step = Math.sign(dx);
        for (let i = 0; i < Math.abs(dx); i++) {
          this.x += step;
          if (this.collides(map, others)) {
            this.x -= step;
            break;
          }
        }
      }
    }
    if (dy !== 0) {
      this.y += dy;
      if (this.collides(map, others)) {
        this.y -= dy;
        const step = Math.sign(dy);
        for (let i = 0; i < Math.abs(dy); i++) {
          this.y += step;
          if (this.collides(map, others)) {
            this.y -= step;
            break;
          }
        }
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
