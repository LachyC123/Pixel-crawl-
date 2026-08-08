import { Input } from '../core/input';
import { Loop } from '../core/loop';
import { Camera } from '../gfx/camera';
import { Renderer } from '../gfx/renderer';
import { DialogueRunner, type Dialogue } from '../story/dialogue';
import { QuestLog } from '../story/quests';
import { GameState } from '../story/state';
import { Hud } from '../ui/hud';
import { Player } from './player';
import { Scene, type InteractionContext, type SceneDef } from './scene';
import type { Actor } from './actor';
import { snapshotMap } from '../debug/mapSnapshot';
import { carriedSprite } from '../content/items';

/**
 * Campaign shell.
 *
 * Owns the loop, the current scene and the story systems, and wires them into
 * the one context object that content files use to react to the player.
 */
export class Game {
  readonly state: GameState;
  readonly quests = new QuestLog();
  readonly dialogue = new DialogueRunner();
  readonly hud = new Hud();
  readonly player: Player;
  scene!: Scene;

  private renderer: Renderer;
  /** Public so the headless mobile/playthrough harnesses can inspect it. */
  readonly input = new Input();
  private camera = new Camera();
  private loop: Loop;
  private scenes = new Map<string, SceneDef>();
  private fade = 1;
  private fadeTarget = 0;
  private pendingTravel: { mapId: string; spawnId: string } | null = null;
  private prompt: string | null = null;
  private autosaveTimer = 0;

  constructor(canvas: HTMLCanvasElement, state = new GameState()) {
    this.renderer = new Renderer(canvas);
    this.renderer.resize();
    window.addEventListener('resize', () => this.renderer.resize());
    this.state = state;
    this.player = new Player(0, 0);
    this.loop = new Loop(
      (dt) => this.update(dt),
      () => this.render(),
    );
    this.quests.onObjectiveChanged = (objective) => {
      const quest = this.quests.current(this.state);
      this.hud.setObjective(objective, quest?.title ?? '');
    };
  }

  registerScenes(...defs: SceneDef[]): void {
    for (const def of defs) this.scenes.set(def.id, def);
  }

  /** Build a scene fresh from current story state, then place the player. */
  enter(mapId: string, spawnId: string): void {
    const def = this.scenes.get(mapId);
    if (!def) throw new Error(`unknown scene: ${mapId}`);
    this.scene = new Scene(def, this.state);
    this.state.mapId = mapId;
    this.state.spawnId = spawnId;
    const spawn = this.scene.spawn(spawnId);
    this.player.x = spawn.x;
    this.player.y = spawn.y;
    if (spawn.facing) this.player.facing = spawn.facing;
    this.camera.setBounds(this.scene.map.pixelW, this.scene.map.pixelH);
    this.camera.follow(this.player.x, this.player.y);
    this.camera.snap();
  }

  start(): void {
    this.player.hp = this.state.hp;
    this.player.combatUnlocked = this.state.combatUnlocked;
    this.player.unlockedStyles = new Set(this.state.styles);
    this.refreshCarry();
    this.enter(this.state.mapId, this.state.spawnId);
    const quest = this.quests.current(this.state);
    this.hud.setObjective(this.quests.objective(this.state), quest?.title ?? '');
    this.loop.start();
    (window as unknown as { __game: Game }).__game = this;
    // Harnesses build their own InteractionContext; give them the real resolver.
    (this as unknown as Record<string, unknown>).__carriedSprite = carriedSprite;
  }

  /** Context handed to every interaction callback in the content files. */
  private context(): InteractionContext {
    return {
      state: this.state,
      player: this.player,
      scene: this.scene,
      say: (dialogue: Dialogue) => this.say(dialogue),
      perform: (action, after) => {
        this.player.beginAction(action);
        this.pendingAfterAction = after ?? null;
      },
      travel: (mapId, spawnId) => {
        this.pendingTravel = { mapId, spawnId };
        this.fadeTarget = 1;
      },
      carry: (item) => {
        this.state.carrying = item;
        this.refreshCarry();
      },
      toast: (text) => this.hud.toast(text),
    };
  }

  private pendingAfterAction: (() => void) | null = null;

  say(dialogue: Dialogue): void {
    this.dialogue.start(dialogue, this.state);
    this.input.locked = true;
  }

  private update(dt: number): void {
    this.state.playedSeconds += dt;
    this.hud.update(dt);

    // Fade drives both scene transitions and the opening fade-in.
    const fadeSpeed = 3.2;
    if (this.fade < this.fadeTarget) this.fade = Math.min(this.fadeTarget, this.fade + dt * fadeSpeed);
    else if (this.fade > this.fadeTarget) this.fade = Math.max(this.fadeTarget, this.fade - dt * fadeSpeed);

    if (this.pendingTravel && this.fade >= 1) {
      const { mapId, spawnId } = this.pendingTravel;
      this.pendingTravel = null;
      this.enter(mapId, spawnId);
      this.syncStateFromPlayer();
      this.state.save();
      this.fadeTarget = 0;
    }

    if (this.dialogue.active) {
      this.dialogue.update(dt);
      if (this.dialogue.choices) {
        if (this.input.pressed('up')) this.dialogue.moveChoice(-1);
        if (this.input.pressed('down')) this.dialogue.moveChoice(1);
      }
      if (this.input.pressed('interact')) this.dialogue.advance(this.state);
      if (!this.dialogue.active) {
        this.input.locked = false;
        this.afterStoryBeat();
      }
      for (const npc of this.scene.npcs) {
        npc.standStill();
        npc.update(dt);
      }
      this.player.update(dt);
      this.camera.update(dt);
      this.input.endFrame();
      return;
    }

    const blockers: Actor[] = this.scene.npcs;
    const wasBusy = this.player.busy;
    this.player.control(dt, this.input, this.scene.map, blockers);
    if (wasBusy && !this.player.busy && this.pendingAfterAction) {
      const cb = this.pendingAfterAction;
      this.pendingAfterAction = null;
      cb();
      this.afterStoryBeat();
    }

    for (const npc of this.scene.npcs) {
      npc.roam(dt, this.scene.map, [this.player, ...this.scene.npcs]);
      npc.update(dt);
    }

    const found = this.scene.findInteraction(this.player, this.state);
    this.prompt = found?.label ?? null;
    if (found && !this.player.busy && this.input.pressed('interact')) {
      if (found.npc) {
        found.npc.faceTowards(this.player.x, this.player.y);
        const dialogue = found.npc.def.talk?.(this.state);
        if (dialogue) this.say(dialogue);
      } else if (found.item) {
        found.item.onInteract(this.context());
        this.afterStoryBeat();
      }
    }

    const portal = this.scene.portalAt(this.player);
    if (portal && !this.pendingTravel) {
      const blocked = portal.blocked?.(this.state) ?? null;
      if (blocked) {
        // Push the player back out and explain why, rather than an invisible wall.
        this.hud.toast(blocked);
        this.player.y += this.player.facing === 'up' ? 6 : this.player.facing === 'down' ? -6 : 0;
        this.player.x += this.player.facing === 'left' ? 6 : this.player.facing === 'right' ? -6 : 0;
      } else {
        this.pendingTravel = { mapId: portal.toMap, spawnId: portal.toSpawn };
        this.fadeTarget = 1;
      }
    }

    this.camera.follow(this.player.x, this.player.y);
    this.camera.update(dt);

    this.autosaveTimer += dt;
    if (this.autosaveTimer > 20) {
      this.autosaveTimer = 0;
      this.syncStateFromPlayer();
      this.state.save();
    }

    this.input.endFrame();
  }

  /**
   * Re-evaluate quest progress after anything that could satisfy a step.
   *
   * Public so test harnesses drive the same path the game does rather than
   * poking the quest log directly and missing the surrounding sync.
   */
  afterStoryBeat(): void {
    this.refreshCarry();
    this.syncStateFromPlayer();
    this.quests.update(this.state);
    this.state.save();
  }

  /**
   * Mirror the authoritative carried item onto the player.
   *
   * GameState owns `carrying`, not the Player: dialogue callbacks only receive
   * the state, so if the player also owned it, syncing player -> state would
   * immediately undo "Bram takes the sack from you" and the item could never be
   * put down.
   */
  private refreshCarry(): void {
    this.player.carrying = this.state.carrying;
    this.player.carriedSprite = carriedSprite(this.state.carrying);
  }

  private syncStateFromPlayer(): void {
    this.state.hp = this.player.hp;
    this.state.combatUnlocked = this.player.combatUnlocked;
    this.state.styles = new Set(this.player.unlockedStyles);
  }

  /** Content calls this to hand the player an item and switch to the carry rig. */
  giveCarry(item: string | null): void {
    this.state.carrying = item;
    this.refreshCarry();
  }

  unlockCombat(style: 'slice' | 'pierce' | 'crush'): void {
    this.player.combatUnlocked = true;
    this.player.unlockedStyles.add(style);
    this.state.combatUnlocked = true;
    this.state.styles.add(style);
  }

  /** Current objective's position in screen space, or null if it is elsewhere. */
  private markerScreenPos(): { x: number; y: number } | null {
    const marker = this.quests.marker(this.state);
    if (!marker) return null;
    return {
      x: marker.tx * 16 + 8 - this.camera.x,
      y: marker.ty * 16 + 8 - this.camera.y,
    };
  }

  /** Whole-map PNG of the current scene, for the map-authoring screenshot tool. */
  snapshot(): string {
    return snapshotMap(this.scene, this.state);
  }

  private render(): void {
    const r = this.renderer;
    r.clear('#0b0910');
    r.setCamera(this.camera.x, this.camera.y);
    r.beginWorld();
    this.scene.map.drawLayer(r, 'ground');
    this.scene.map.drawLayer(r, 'decor');
    this.scene.map.drawProps(r);
    this.player.enqueue(r);
    for (const npc of this.scene.npcs) npc.enqueue(r);
    r.drawSorted();
    this.scene.map.drawLayer(r, 'overhead');
    this.scene.drawOverlay(r, this.state);
    if (this.scene.tint) r.overlay(this.scene.tint.colour, this.scene.tint.alpha);
    this.hud.draw(r, this.state, this.player, this.prompt, this.dialogue, this.markerScreenPos());
    if (this.fade > 0) r.overlay('#05040a', this.fade);
    r.present();
  }
}
