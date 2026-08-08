import type { AttackStyle } from '../game/player';

const SAVE_KEY = 'emberwake.save.v1';

export interface SaveData {
  version: 1;
  mapId: string;
  spawnId: string;
  questId: string | null;
  stepIndex: number;
  flags: Record<string, number>;
  carrying: string | null;
  hp: number;
  combatUnlocked: boolean;
  styles: AttackStyle[];
  playedSeconds: number;
}

/**
 * The single source of truth for chapter progress.
 *
 * The plan calls for one GameState/SaveState so destroyed props, restored
 * stations and NPC positions all persist coherently - every system reads world
 * changes from flags here rather than keeping private state.
 */
export class GameState {
  mapId = 'tavern';
  spawnId = 'start';
  questId: string | null = null;
  stepIndex = 0;
  carrying: string | null = null;
  hp = 12;
  combatUnlocked = false;
  styles = new Set<AttackStyle>();
  playedSeconds = 0;
  private flags: Record<string, number> = {};

  /** Flags are numeric so the same store handles booleans and counters. */
  get(flag: string): number {
    return this.flags[flag] ?? 0;
  }

  is(flag: string): boolean {
    return this.get(flag) > 0;
  }

  set(flag: string, value: number | boolean = true): void {
    this.flags[flag] = typeof value === 'boolean' ? (value ? 1 : 0) : value;
  }

  add(flag: string, amount = 1): number {
    const next = this.get(flag) + amount;
    this.flags[flag] = next;
    return next;
  }

  toJSON(): SaveData {
    return {
      version: 1,
      mapId: this.mapId,
      spawnId: this.spawnId,
      questId: this.questId,
      stepIndex: this.stepIndex,
      flags: { ...this.flags },
      carrying: this.carrying,
      hp: this.hp,
      combatUnlocked: this.combatUnlocked,
      styles: [...this.styles],
      playedSeconds: Math.round(this.playedSeconds),
    };
  }

  load(data: SaveData): void {
    this.mapId = data.mapId;
    this.spawnId = data.spawnId;
    this.questId = data.questId;
    this.stepIndex = data.stepIndex;
    this.flags = { ...data.flags };
    this.carrying = data.carrying;
    this.hp = data.hp;
    this.combatUnlocked = data.combatUnlocked;
    this.styles = new Set(data.styles);
    this.playedSeconds = data.playedSeconds ?? 0;
  }

  save(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.toJSON()));
    } catch {
      // Private browsing and file:// both block storage; losing the save is
      // preferable to breaking the run.
    }
  }

  static hasSave(): boolean {
    try {
      return localStorage.getItem(SAVE_KEY) !== null;
    } catch {
      return false;
    }
  }

  static restore(): GameState | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw) as SaveData;
      if (data.version !== 1) return null;
      const state = new GameState();
      state.load(data);
      return state;
    } catch {
      return null;
    }
  }

  static clear(): void {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      /* ignore */
    }
  }
}
