import { assets } from './assets';
import type { SheetInfo } from './manifest.generated';

export interface AnimDef {
  /** Manifest key of the sheet. */
  sheet: string;
  /** Seconds per frame. */
  frameTime: number;
  loop: boolean;
  /** Optional subrange of the sheet, defaults to the whole strip. */
  from?: number;
  to?: number;
  /** Draw mirrored - the pack ships "Side" sheets facing right only. */
  flip?: boolean;
}

export interface ResolvedAnim extends AnimDef {
  info: SheetInfo;
  first: number;
  last: number;
  count: number;
  duration: number;
}

const cache = new Map<string, ResolvedAnim>();

export function resolve(def: AnimDef): ResolvedAnim {
  const key = `${def.sheet}|${def.from ?? ''}|${def.to ?? ''}|${def.frameTime}|${def.loop}|${def.flip ?? false}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const info = assets.sheet(def.sheet);
  const first = def.from ?? 0;
  const last = Math.min(def.to ?? info.frames - 1, info.frames - 1);
  const count = Math.max(1, last - first + 1);
  const resolved: ResolvedAnim = {
    ...def,
    info,
    first,
    last,
    count,
    duration: count * def.frameTime,
  };
  cache.set(key, resolved);
  return resolved;
}

/** Plays one animation at a time and reports when a one-shot has finished. */
export class Animator {
  current!: ResolvedAnim;
  private elapsed = 0;
  private name = '';
  finished = false;

  constructor(initial: AnimDef, initialName = 'idle') {
    this.play(initial, initialName);
  }

  /** Switching to the animation already playing is a no-op, so loops stay smooth. */
  play(def: AnimDef, name: string, restart = false): void {
    if (!restart && this.name === name && this.current) return;
    this.current = resolve(def);
    this.name = name;
    this.elapsed = 0;
    this.finished = false;
  }

  get playing(): string {
    return this.name;
  }

  update(dt: number): void {
    if (this.finished && !this.current.loop) return;
    this.elapsed += dt;
    if (!this.current.loop && this.elapsed >= this.current.duration) {
      this.elapsed = this.current.duration;
      this.finished = true;
    }
  }

  /** 0..1 through the animation - used to time attack hit windows. */
  get progress(): number {
    return this.current.duration <= 0 ? 1 : Math.min(1, this.elapsed / this.current.duration);
  }

  get frameIndex(): number {
    const { first, count, frameTime, loop } = this.current;
    let i = Math.floor(this.elapsed / frameTime);
    if (loop) i %= count;
    else i = Math.min(i, count - 1);
    return first + i;
  }
}
