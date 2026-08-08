import type { Renderer } from '../gfx/renderer';
import type { Dialogue } from '../story/dialogue';
import type { GameState } from '../story/state';
import { TILE, type TilesetName } from '../world/tilesets';
import type { TileMap } from '../world/tilemap';
import { Npc, type NpcDef } from './npc';
import type { Player } from './player';

export interface Spawn {
  x: number;
  y: number;
  facing?: 'up' | 'down' | 'left' | 'right';
}

/** What an interaction can ask the game shell to do. */
export interface InteractionContext {
  state: GameState;
  player: Player;
  scene: Scene;
  say: (dialogue: Dialogue) => void;
  /** Play a one-shot chore animation, then run the callback. */
  perform: (action: 'collect' | 'water' | 'fish', after?: () => void) => void;
  travel: (mapId: string, spawnId: string) => void;
  /** Put an item in the player's hands, or null to empty them. */
  carry: (item: string | null) => void;
  toast: (text: string) => void;
}

export interface Interactable {
  id: string;
  /** Trigger area in pixels. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Prompt text, or null when this is currently inert. */
  label: (s: GameState) => string | null;
  onInteract: (ctx: InteractionContext) => void;
}

export interface Portal {
  x: number;
  y: number;
  w: number;
  h: number;
  toMap: string;
  toSpawn: string;
  /** Blocked doors are believable NPCs, repairs or gates - never invisible walls. */
  blocked?: (s: GameState) => string | null;
}

export interface SceneContent {
  map: TileMap;
  spawns: Record<string, Spawn>;
  npcs?: NpcDef[];
  interactables?: Interactable[];
  portals?: Portal[];
  /** Ambient tint, e.g. warm interior light or the night siege. */
  tint?: { colour: string; alpha: number };
  /** Drawn over everything - roofs and canopies the player walks under. */
  onDrawOverlay?: (r: Renderer, s: GameState) => void;
}

export interface SceneDef {
  id: string;
  name: string;
  build: (state: GameState) => SceneContent;
}

/** A live map instance: tiles, NPCs, interactables and exits. */
export class Scene {
  readonly def: SceneDef;
  readonly map: TileMap;
  readonly spawns: Record<string, Spawn>;
  readonly npcs: Npc[];
  readonly interactables: Interactable[];
  readonly portals: Portal[];
  readonly tint: { colour: string; alpha: number } | null;
  private readonly overlay: ((r: Renderer, s: GameState) => void) | null;

  constructor(def: SceneDef, state: GameState) {
    const content = def.build(state);
    this.def = def;
    this.map = content.map;
    this.spawns = content.spawns;
    this.interactables = content.interactables ?? [];
    this.portals = content.portals ?? [];
    this.tint = content.tint ?? null;
    this.overlay = content.onDrawOverlay ?? null;
    this.npcs = (content.npcs ?? [])
      .filter((n) => (n.present ? n.present(state) : true))
      .map((n) => new Npc(n));
  }

  spawn(id: string): Spawn {
    return this.spawns[id] ?? this.spawns.start ?? { x: TILE * 2, y: TILE * 2 };
  }

  npc(id: string): Npc | undefined {
    return this.npcs.find((n) => n.def.id === id);
  }

  /**
   * Closest thing the player can interact with, within reach.
   *
   * NPCs and world interactables compete on distance so standing between a
   * villager and a crop row always prompts for whichever is nearer.
   */
  findInteraction(
    player: Player,
    state: GameState,
  ): { label: string; npc?: Npc; item?: Interactable } | null {
    const reach = 22;
    let best: { label: string; npc?: Npc; item?: Interactable; d: number } | null = null;

    for (const npc of this.npcs) {
      if (!npc.def.talk) continue;
      if (!npc.def.talk(state)) continue;
      const d = Math.hypot(npc.x - player.x, npc.y - player.y);
      if (d > reach + 8) continue;
      if (!best || d < best.d) best = { label: `Talk to ${npc.name}`, npc, d };
    }

    for (const item of this.interactables) {
      const label = item.label(state);
      if (!label) continue;
      const cx = item.x + item.w / 2;
      const cy = item.y + item.h / 2;
      // Rect distance, so wide objects like a bar counter are reachable anywhere.
      const dx = Math.max(item.x - player.x, 0, player.x - (item.x + item.w));
      const dy = Math.max(item.y - player.y, 0, player.y - (item.y + item.h));
      const d = Math.hypot(dx, dy) || Math.hypot(cx - player.x, cy - player.y) * 0.01;
      if (dx > reach || dy > reach) continue;
      if (!best || d < best.d) best = { label, item, d };
    }

    return best ? { label: best.label, npc: best.npc, item: best.item } : null;
  }

  portalAt(player: Player): Portal | null {
    for (const p of this.portals) {
      if (
        player.x >= p.x &&
        player.x <= p.x + p.w &&
        player.y >= p.y &&
        player.y <= p.y + p.h
      ) {
        return p;
      }
    }
    return null;
  }

  drawOverlay(r: Renderer, state: GameState): void {
    this.overlay?.(r, state);
  }
}

/** Helper for content files: a pixel rect from tile coordinates. */
export const tileRect = (tx: number, ty: number, w = 1, h = 1) => ({
  x: tx * TILE,
  y: ty * TILE,
  w: w * TILE,
  h: h * TILE,
});

export type { TilesetName };
