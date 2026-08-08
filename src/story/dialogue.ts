import type { GameState } from './state';

export interface DialogueLine {
  speaker: string;
  text: string;
  /** Runs when this line is first shown - used for story beats mid-conversation. */
  onShow?: (s: GameState) => void;
}

export interface DialogueChoice {
  label: string;
  next?: DialogueLine[];
  onPick?: (s: GameState) => void;
}

export interface Dialogue {
  lines: DialogueLine[];
  choices?: DialogueChoice[];
  onEnd?: (s: GameState) => void;
}

/**
 * One conversation at a time, advanced with the interact key.
 *
 * Lines reveal character-by-character so conversations have pacing; pressing
 * interact once completes the reveal, pressing again advances.
 */
export class DialogueRunner {
  private dialogue: Dialogue | null = null;
  private index = 0;
  private revealed = 0;
  private revealTimer = 0;
  private choiceIndex = 0;
  private pendingChoices: DialogueChoice[] | null = null;
  /** Characters revealed per second. */
  speed = 45;

  get active(): boolean {
    return this.dialogue !== null;
  }

  get line(): DialogueLine | null {
    if (!this.dialogue) return null;
    return this.dialogue.lines[this.index] ?? null;
  }

  get visibleText(): string {
    const line = this.line;
    if (!line) return '';
    return line.text.slice(0, Math.floor(this.revealed));
  }

  get fullyRevealed(): boolean {
    const line = this.line;
    return !line || this.revealed >= line.text.length;
  }

  get choices(): DialogueChoice[] | null {
    return this.pendingChoices;
  }

  get selectedChoice(): number {
    return this.choiceIndex;
  }

  start(dialogue: Dialogue, state: GameState): void {
    this.dialogue = dialogue;
    this.index = 0;
    this.revealed = 0;
    this.revealTimer = 0;
    this.pendingChoices = null;
    this.choiceIndex = 0;
    dialogue.lines[0]?.onShow?.(state);
    if (dialogue.lines.length === 0) this.finish(state);
  }

  update(dt: number): void {
    if (!this.dialogue || this.pendingChoices) return;
    const line = this.line;
    if (!line) return;
    this.revealTimer += dt;
    this.revealed = Math.min(line.text.length, this.revealTimer * this.speed);
  }

  moveChoice(delta: number): void {
    if (!this.pendingChoices) return;
    const n = this.pendingChoices.length;
    this.choiceIndex = (this.choiceIndex + delta + n) % n;
  }

  /** Interact pressed: finish the reveal, take a choice, or step forward. */
  advance(state: GameState): void {
    if (!this.dialogue) return;
    if (this.pendingChoices) {
      const choice = this.pendingChoices[this.choiceIndex];
      this.pendingChoices = null;
      choice.onPick?.(state);
      if (choice.next && choice.next.length) {
        this.dialogue = { lines: choice.next, onEnd: this.dialogue.onEnd };
        this.index = 0;
        this.revealed = 0;
        this.revealTimer = 0;
        choice.next[0]?.onShow?.(state);
      } else {
        this.finish(state);
      }
      return;
    }
    if (!this.fullyRevealed) {
      this.revealed = this.line?.text.length ?? 0;
      this.revealTimer = this.revealed / this.speed;
      return;
    }
    this.index++;
    if (this.index >= this.dialogue.lines.length) {
      if (this.dialogue.choices && this.dialogue.choices.length) {
        this.pendingChoices = this.dialogue.choices;
        this.choiceIndex = 0;
        return;
      }
      this.finish(state);
      return;
    }
    this.revealed = 0;
    this.revealTimer = 0;
    this.dialogue.lines[this.index]?.onShow?.(state);
  }

  private finish(state: GameState): void {
    const onEnd = this.dialogue?.onEnd;
    this.dialogue = null;
    this.pendingChoices = null;
    onEnd?.(state);
  }
}
