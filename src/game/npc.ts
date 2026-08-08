import { Animator } from '../gfx/anim';
import type { GameState } from '../story/state';
import type { Dialogue } from '../story/dialogue';
import { Actor } from './actor';
import { CITIZEN_ANIMS, MOB_ANIMS, NPC_ANIMS, type ActorAnimSet, type Facing } from './animsets';

export const ACTOR_SETS = { ...NPC_ANIMS, ...CITIZEN_ANIMS, ...MOB_ANIMS } as Record<string, ActorAnimSet>;

export interface NpcDef {
  id: string;
  /** Display name used by the dialogue box. */
  name: string;
  /** Key into ACTOR_SETS - knight, rogue, wizard, peasant, tavernA, tavernB, ... */
  look: string;
  /** Tile position. */
  tx: number;
  ty: number;
  facing?: Facing;
  /** Whether the player can talk to them right now, and what they say. */
  talk?: (s: GameState) => Dialogue | null;
  /** Hide entirely in some chapter states - NPCs relocate as the story moves. */
  present?: (s: GameState) => boolean;
  /** Wander within this radius in tiles; 0 keeps them staged in place. */
  roam?: number;
}

/**
 * A story NPC.
 *
 * These are deliberately not combat companions: the pack ships idle/run/death
 * for the named characters and no attack frames, so they stay narrative actors
 * for the whole free-pack chapter.
 */
export class Npc extends Actor {
  readonly def: NpcDef;
  readonly name: string;
  private set: ActorAnimSet;
  private roamTimer = 0;
  private homeX: number;
  private homeY: number;
  private moving = false;
  private targetX = 0;
  private targetY = 0;

  constructor(def: NpcDef) {
    super(def.tx * 16 + 8, def.ty * 16 + 16);
    this.def = def;
    this.name = def.name;
    this.set = ACTOR_SETS[def.look];
    if (!this.set) throw new Error(`unknown npc look: ${def.look}`);
    this.facing = def.facing ?? 'down';
    this.homeX = this.x;
    this.homeY = this.y;
    this.bodyW = 12;
    this.bodyH = 8;
    this.animator = new Animator(this.idleAnim(), `idle:${this.facing}`);
  }

  private idleAnim() {
    return this.facing === 'left' ? (this.set.idleLeft ?? this.set.idle) : this.set.idle;
  }

  private runAnim() {
    return this.facing === 'left' ? (this.set.runLeft ?? this.set.run) : this.set.run;
  }

  /** Turn to look at a point - NPCs face the player when spoken to. */
  faceTowards(x: number, y: number): void {
    const dx = x - this.x;
    const dy = y - this.y;
    if (Math.abs(dx) > Math.abs(dy)) this.facing = dx < 0 ? 'left' : 'right';
    else this.facing = dy < 0 ? 'up' : 'down';
  }

  roam(dt: number, map: import('../world/tilemap').TileMap, others: Actor[]): void {
    const radius = this.def.roam ?? 0;
    if (radius <= 0) {
      this.animator.play(this.idleAnim(), `idle:${this.facing}`);
      return;
    }
    this.roamTimer -= dt;
    if (!this.moving && this.roamTimer <= 0) {
      const angle = Math.random() * Math.PI * 2;
      const reach = Math.random() * radius * 16;
      this.targetX = this.homeX + Math.cos(angle) * reach;
      this.targetY = this.homeY + Math.sin(angle) * reach;
      this.moving = true;
    }
    if (this.moving) {
      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;
      if (Math.abs(dx) + Math.abs(dy) < 2) {
        this.moving = false;
        this.roamTimer = 2 + Math.random() * 4;
        this.animator.play(this.idleAnim(), `idle:${this.facing}`);
        return;
      }
      const len = Math.hypot(dx, dy) || 1;
      const speed = 22;
      if (Math.abs(dx) > Math.abs(dy)) this.facing = dx < 0 ? 'left' : 'right';
      else this.facing = dy < 0 ? 'up' : 'down';
      const before = { x: this.x, y: this.y };
      this.moveAndCollide(map, (dx / len) * speed * dt, (dy / len) * speed * dt, others);
      if (before.x === this.x && before.y === this.y) {
        // Blocked - give up on this destination rather than grinding into a wall.
        this.moving = false;
        this.roamTimer = 1 + Math.random() * 2;
      }
      this.animator.play(this.runAnim(), `run:${this.facing}`);
    }
  }

  /** Freeze on the idle pose while a conversation is running. */
  standStill(): void {
    this.moving = false;
    this.animator.play(this.idleAnim(), `idle:${this.facing}`);
  }
}
