import type { GameState } from './state';

export interface QuestStep {
  id: string;
  /**
   * Plain-language objective: person + action + destination.
   * "Bring the grain sack to Bram in the tavern kitchen." - never "explore".
   */
  objective: string;
  /** True once the player has satisfied this step. */
  done: (s: GameState) => boolean;
  /** Fires once when the step becomes current. */
  onEnter?: (s: GameState) => void;
  /** Fires once when the step completes. */
  onComplete?: (s: GameState) => void;
}

export interface Quest {
  id: string;
  /** Shown in the log, e.g. 'PROLOGUE - "Morning Bell"'. */
  title: string;
  steps: QuestStep[];
  onStart?: (s: GameState) => void;
  onComplete?: (s: GameState) => void;
  /** Quest that begins automatically when this one ends. */
  next?: string;
}

/**
 * Linear quest chains with small optional branches.
 *
 * One primary quest is active at a time by design: the plan's rule against the
 * "thrown into a game" feeling depends on there being exactly one current
 * objective in plain language at any moment.
 */
export class QuestLog {
  private quests = new Map<string, Quest>();
  /** Raised when a step completes, so the HUD can flash the new objective. */
  onObjectiveChanged: ((objective: string | null) => void) | null = null;
  onQuestCompleted: ((quest: Quest) => void) | null = null;

  register(...quests: Quest[]): void {
    for (const q of quests) this.quests.set(q.id, q);
  }

  get(id: string): Quest | undefined {
    return this.quests.get(id);
  }

  current(state: GameState): Quest | null {
    return state.questId ? (this.quests.get(state.questId) ?? null) : null;
  }

  currentStep(state: GameState): QuestStep | null {
    const quest = this.current(state);
    if (!quest) return null;
    return quest.steps[state.stepIndex] ?? null;
  }

  objective(state: GameState): string | null {
    return this.currentStep(state)?.objective ?? null;
  }

  start(id: string, state: GameState): void {
    const quest = this.quests.get(id);
    if (!quest) throw new Error(`unknown quest: ${id}`);
    state.questId = id;
    state.stepIndex = 0;
    quest.onStart?.(state);
    quest.steps[0]?.onEnter?.(state);
    this.onObjectiveChanged?.(this.objective(state));
  }

  /**
   * Advance past every satisfied step.
   *
   * Looping matters because one interaction can satisfy several steps at once -
   * handing over the sack both ends the delivery and starts the next errand.
   */
  update(state: GameState): void {
    let guard = 0;
    while (guard++ < 32) {
      const quest = this.current(state);
      if (!quest) return;
      const step = quest.steps[state.stepIndex];
      if (!step) {
        quest.onComplete?.(state);
        this.onQuestCompleted?.(quest);
        state.questId = null;
        state.stepIndex = 0;
        if (quest.next) {
          this.start(quest.next, state);
          continue;
        }
        this.onObjectiveChanged?.(null);
        return;
      }
      if (!step.done(state)) return;
      step.onComplete?.(state);
      state.stepIndex++;
      const nextStep = quest.steps[state.stepIndex];
      nextStep?.onEnter?.(state);
      this.onObjectiveChanged?.(nextStep?.objective ?? null);
    }
  }
}
