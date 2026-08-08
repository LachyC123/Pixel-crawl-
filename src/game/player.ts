import { Animator } from '../gfx/anim';
import type { Input } from '../core/input';
import type { TileMap } from '../world/tilemap';
import { Actor } from './actor';
import { PLAYER_ANIMS, type Facing, type PlayerState } from './animsets';

export type AttackStyle = 'slice' | 'pierce' | 'crush';

export interface AttackProfile {
  /** Damage dealt to a target in the hit window. */
  damage: number;
  /** Stagger applied - crush is the answer to skeletons for exactly this reason. */
  stagger: number;
  /** Reach measured from the player's ground point. */
  reach: number;
  /** Half-width of the swing arc, perpendicular to facing. */
  spread: number;
  /** Fraction of the animation during which the hitbox is live. */
  hitFrom: number;
  hitTo: number;
  cooldown: number;
}

/**
 * The three attack languages from the plan.
 *
 * They are deliberately not three skins of one button: slice is the wide, fast,
 * low-stagger crowd option; pierce is a narrow committed poke with reach; crush
 * is slow with heavy stagger, which is what makes swapping weapons matter.
 */
export const ATTACKS: Record<AttackStyle, AttackProfile> = {
  slice: { damage: 2, stagger: 0.12, reach: 22, spread: 17, hitFrom: 0.25, hitTo: 0.55, cooldown: 0.1 },
  pierce: { damage: 3, stagger: 0.18, reach: 30, spread: 8, hitFrom: 0.35, hitTo: 0.6, cooldown: 0.16 },
  crush: { damage: 4, stagger: 0.55, reach: 24, spread: 20, hitFrom: 0.45, hitTo: 0.75, cooldown: 0.32 },
};

export type PlayerAction = 'none' | 'attack' | 'collect' | 'water' | 'fish' | 'hurt' | 'dead';

/** A carried object, drawn over the body while the Carry_* rig is playing. */
export interface CarriedSprite {
  image: string;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  /** Height above the player's feet at which the sprite's bottom sits. */
  lift: number;
  liftUp: number;
}

const WALK_SPEED = 46;
const RUN_SPEED = 78;
const CARRY_WALK_SPEED = 36;
const CARRY_RUN_SPEED = 56;

export class Player extends Actor {
  state: PlayerState = 'idle';
  action: PlayerAction = 'none';
  attackStyle: AttackStyle = 'slice';
  /** Set once Rook's training unlocks the combat HUD. */
  combatUnlocked = false;
  unlockedStyles = new Set<AttackStyle>();
  /** What the player is carrying, if anything - drives the Carry_* animations. */
  carrying: string | null = null;
  /** Art for the carried item; the carry animations draw empty hands. */
  carriedSprite: CarriedSprite | null = null;
  private cooldown = 0;
  private hitConsumed = false;
  /** Targets already struck by the current swing, so one swing hits once. */
  readonly struck = new Set<Actor>();

  constructor(x: number, y: number) {
    super(x, y);
    this.maxHp = 12;
    this.hp = 12;
    this.bodyW = 11;
    this.bodyH = 7;
    this.animator = new Animator(PLAYER_ANIMS.idle.down, 'idle:down');
  }

  get busy(): boolean {
    return this.action !== 'none' && this.action !== 'dead';
  }

  /** Play a one-shot chore or reaction animation; movement is locked until it ends. */
  beginAction(action: Exclude<PlayerAction, 'none' | 'attack'>, facing?: Facing): void {
    if (this.dead) return;
    if (facing) this.facing = facing;
    this.action = action;
    const state: PlayerState =
      action === 'collect' ? 'collect' : action === 'water' ? 'water' : action === 'fish' ? 'fish' : action === 'hurt' ? 'hit' : 'death';
    this.setState(state, true);
  }

  attack(style: AttackStyle): boolean {
    if (this.dead || this.busy || this.cooldown > 0 || this.carrying) return false;
    if (!this.unlockedStyles.has(style)) return false;
    this.attackStyle = style;
    this.action = 'attack';
    this.hitConsumed = false;
    this.struck.clear();
    this.setState(style, true);
    return true;
  }

  private setState(state: PlayerState, restart = false): void {
    this.state = state;
    const def = PLAYER_ANIMS[state][this.facing];
    this.animator.play(def, `${state}:${this.facing}`, restart);
  }

  /** The live hit rect for the current swing, or null when nothing is active. */
  hitbox(): { x: number; y: number; w: number; h: number } | null {
    if (this.action !== 'attack') return null;
    const profile = ATTACKS[this.attackStyle];
    const p = this.animator.progress;
    if (p < profile.hitFrom || p > profile.hitTo) return null;
    const { reach, spread } = profile;
    // Anchored slightly above the feet so it lines up with the character's torso.
    const cy = this.y - 12;
    switch (this.facing) {
      case 'up':
        return { x: this.x - spread, y: cy - reach, w: spread * 2, h: reach };
      case 'down':
        return { x: this.x - spread, y: cy, w: spread * 2, h: reach };
      case 'left':
        return { x: this.x - reach, y: cy - spread, w: reach, h: spread * 2 };
      default:
        return { x: this.x, y: cy - spread, w: reach, h: spread * 2 };
    }
  }

  /** Per-frame control: reads input, resolves state and moves the player. */
  control(dt: number, input: Input, map: TileMap, others: Actor[]): void {
    this.update(dt);
    if (this.cooldown > 0) this.cooldown -= dt;

    if (this.dead) {
      if (this.state !== 'death') this.setState('death', true);
      return;
    }

    if (this.busy) {
      if (this.animator.finished) {
        if (this.action === 'attack') this.cooldown = ATTACKS[this.attackStyle].cooldown;
        this.action = 'none';
        this.setState(this.carrying ? 'carryIdle' : 'idle', true);
      }
      return;
    }

    if (this.combatUnlocked && !this.carrying) {
      if (input.pressed('slice') && this.attack('slice')) return;
      if (input.pressed('pierce') && this.attack('pierce')) return;
      if (input.pressed('crush') && this.attack('crush')) return;
    }

    const axis = input.axis();
    const running = input.held('run');
    const speed = this.carrying
      ? running
        ? CARRY_RUN_SPEED
        : CARRY_WALK_SPEED
      : running
        ? RUN_SPEED
        : WALK_SPEED;

    if (axis.x !== 0 || axis.y !== 0) {
      // Face the dominant axis so diagonal movement still reads clearly.
      if (Math.abs(axis.x) > Math.abs(axis.y)) this.facing = axis.x < 0 ? 'left' : 'right';
      else this.facing = axis.y < 0 ? 'up' : 'down';
      this.moveAndCollide(map, axis.x * speed * dt, axis.y * speed * dt, others);
      const moving = running ? 'run' : 'walk';
      this.setState(this.carrying ? (running ? 'carryRun' : 'carryWalk') : moving);
    } else {
      this.setState(this.carrying ? 'carryIdle' : 'idle');
    }
  }

  /**
   * Draw the body, then the carried object over it.
   *
   * The object is drawn after the body so it reads as held in front of the
   * chest, and a little higher when walking away from the camera.
   */
  override draw(r: import('../gfx/renderer').Renderer): void {
    super.draw(r);
    const held = this.carriedSprite;
    if (!held || !this.carrying) return;
    // Only the carry poses actually raise the arms; a chore or attack does not.
    if (!this.state.startsWith('carry')) return;
    const lift = this.facing === 'up' ? held.liftUp : held.lift;
    r.blit(held.image, held.sx, held.sy, held.sw, held.sh, this.x - held.sw / 2, this.y - lift - held.sh);
  }

  /** True the first time the current swing's damage should be applied. */
  consumeHit(): boolean {
    if (this.action !== 'attack' || this.hitConsumed) return false;
    if (!this.hitbox()) return false;
    return true;
  }
}
