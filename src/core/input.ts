/**
 * Keyboard input with edge detection.
 *
 * Actions are indirected through a binding table so the combat HUD, dialogue and
 * menus can all ask the same questions ("was Interact pressed this frame?")
 * without caring which physical key produced it.
 */
import { clearVirtualPressed, virtual } from './touch';

export type Action =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'interact'
  | 'cancel'
  | 'run'
  | 'slice'
  | 'pierce'
  | 'crush'
  | 'menu'
  | 'debug';

const BINDINGS: Record<Action, string[]> = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  interact: ['KeyE', 'Space', 'Enter'],
  cancel: ['Escape', 'KeyQ'],
  run: ['ShiftLeft', 'ShiftRight'],
  slice: ['KeyJ', 'KeyZ'],
  pierce: ['KeyK', 'KeyX'],
  crush: ['KeyL', 'KeyC'],
  menu: ['Tab'],
  debug: ['Backquote'],
};

export class Input {
  private down = new Set<string>();
  private pressedThisFrame = new Set<string>();
  private releasedThisFrame = new Set<string>();
  /** Set while a scripted sequence owns the controls. */
  locked = false;

  constructor(target: EventTarget = window) {
    target.addEventListener('keydown', (ev) => {
      const e = ev as KeyboardEvent;
      if (e.repeat) return;
      if (this.isBound(e.code)) e.preventDefault();
      this.down.add(e.code);
      this.pressedThisFrame.add(e.code);
    });
    target.addEventListener('keyup', (ev) => {
      const e = ev as KeyboardEvent;
      this.down.delete(e.code);
      this.releasedThisFrame.add(e.code);
    });
    window.addEventListener('blur', () => {
      this.down.clear();
    });
  }

  private isBound(code: string): boolean {
    for (const codes of Object.values(BINDINGS)) if (codes.includes(code)) return true;
    return false;
  }

  /** Held state. Respects the scripted-sequence lock. */
  held(action: Action): boolean {
    if (this.locked && action !== 'interact' && action !== 'cancel' && action !== 'debug') return false;
    return BINDINGS[action].some((c) => this.down.has(c)) || virtual.held.has(action);
  }

  /** True on the frame the action went down. */
  pressed(action: Action): boolean {
    if (this.locked && action !== 'interact' && action !== 'cancel' && action !== 'debug') return false;
    return BINDINGS[action].some((c) => this.pressedThisFrame.has(c)) || virtual.pressed.has(action);
  }

  released(action: Action): boolean {
    return BINDINGS[action].some((c) => this.releasedThisFrame.has(c));
  }

  /** Raw held state, ignoring the lock - used by the pause/menu layer. */
  heldRaw(action: Action): boolean {
    return BINDINGS[action].some((c) => this.down.has(c));
  }

  /**
   * Normalised movement axes, -1..1 on each axis.
   *
   * The touch stick is analog and takes priority when a thumb is down, so a
   * phone player can walk slowly; the keyboard stays digital.
   */
  axis(): { x: number; y: number } {
    if (this.locked) return { x: 0, y: 0 };
    if (virtual.stickActive && (virtual.axisX !== 0 || virtual.axisY !== 0)) {
      const len = Math.hypot(virtual.axisX, virtual.axisY);
      const scale = len > 1 ? 1 / len : 1;
      return { x: virtual.axisX * scale, y: virtual.axisY * scale };
    }
    let x = 0;
    let y = 0;
    if (this.held('left')) x -= 1;
    if (this.held('right')) x += 1;
    if (this.held('up')) y -= 1;
    if (this.held('down')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = Math.SQRT1_2;
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  endFrame(): void {
    this.pressedThisFrame.clear();
    this.releasedThisFrame.clear();
    clearVirtualPressed();
  }
}
