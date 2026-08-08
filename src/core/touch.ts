import type { Action } from './input';

/**
 * Shared virtual-input state.
 *
 * Both the title screen and the game construct their own `Input`, so touch
 * state lives at module scope rather than on an instance - whichever Input is
 * currently reading gets the same finger presses.
 */
export const virtual = {
  /** Analog stick, each axis -1..1. */
  axisX: 0,
  axisY: 0,
  stickActive: false,
  held: new Set<Action>(),
  pressed: new Set<Action>(),
  /** True once any touch has happened, so the HUD can adapt its key hints. */
  everUsed: false,
};

export function clearVirtualPressed(): void {
  virtual.pressed.clear();
}

function press(action: Action): void {
  virtual.held.add(action);
  virtual.pressed.add(action);
  virtual.everUsed = true;
}

function release(action: Action): void {
  virtual.held.delete(action);
}

/** Buttons on the right thumb, in draw order. */
interface ButtonDef {
  action: Action;
  label: string;
  /** Only shown once the story has unlocked the mechanic. */
  visible?: () => boolean;
}

/**
 * On-screen controls for touch devices.
 *
 * Built from DOM elements rather than drawn into the pixel canvas: the canvas
 * is a fixed 480x270 buffer, so anything drawn there would scale with the art
 * and end up finger-hostile on a phone. DOM lets the controls stay a constant
 * physical size and respect the safe-area inset.
 *
 * Movement is a floating stick - it appears wherever the left thumb lands
 * rather than at a fixed spot, which is what makes it usable one-handed.
 */
export class TouchControls {
  private root: HTMLDivElement;
  private stick: HTMLDivElement;
  private knob: HTMLDivElement;
  private buttons: Array<{ el: HTMLDivElement; def: ButtonDef }> = [];
  private stickTouchId: number | null = null;
  private stickOriginX = 0;
  private stickOriginY = 0;
  private readonly radius = 46;

  constructor(defs: ButtonDef[]) {
    this.root = document.createElement('div');
    this.root.className = 'touch-ui';

    this.stick = document.createElement('div');
    this.stick.className = 'touch-stick';
    this.knob = document.createElement('div');
    this.knob.className = 'touch-knob';
    this.stick.appendChild(this.knob);
    this.root.appendChild(this.stick);

    const pad = document.createElement('div');
    pad.className = 'touch-buttons';
    for (const def of defs) {
      const el = document.createElement('div');
      el.className = 'touch-btn';
      el.textContent = def.label;
      el.addEventListener('touchstart', (e) => {
        e.preventDefault();
        el.classList.add('down');
        press(def.action);
      });
      const up = (e: Event) => {
        e.preventDefault();
        el.classList.remove('down');
        release(def.action);
      };
      el.addEventListener('touchend', up);
      el.addEventListener('touchcancel', up);
      pad.appendChild(el);
      this.buttons.push({ el, def });
    }
    this.root.appendChild(pad);
    document.body.appendChild(this.root);

    // The movement stick claims touches that start on the left of the screen.
    const zone = document.createElement('div');
    zone.className = 'touch-zone';
    this.root.insertBefore(zone, this.root.firstChild);
    zone.addEventListener('touchstart', (e) => this.onStickStart(e), { passive: false });
    zone.addEventListener('touchmove', (e) => this.onStickMove(e), { passive: false });
    zone.addEventListener('touchend', (e) => this.onStickEnd(e), { passive: false });
    zone.addEventListener('touchcancel', (e) => this.onStickEnd(e), { passive: false });
  }

  private onStickStart(e: TouchEvent): void {
    e.preventDefault();
    if (this.stickTouchId !== null) return;
    const t = e.changedTouches[0];
    this.stickTouchId = t.identifier;
    this.stickOriginX = t.clientX;
    this.stickOriginY = t.clientY;
    virtual.stickActive = true;
    virtual.everUsed = true;
    this.stick.style.left = `${t.clientX}px`;
    this.stick.style.top = `${t.clientY}px`;
    this.stick.classList.add('active');
    this.knob.style.transform = 'translate(-50%, -50%)';
  }

  private onStickMove(e: TouchEvent): void {
    e.preventDefault();
    if (this.stickTouchId === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== this.stickTouchId) continue;
      let dx = t.clientX - this.stickOriginX;
      let dy = t.clientY - this.stickOriginY;
      const len = Math.hypot(dx, dy);
      if (len > this.radius) {
        dx = (dx / len) * this.radius;
        dy = (dy / len) * this.radius;
      }
      this.knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      // Small deadzone so resting a thumb does not drift the character.
      const dead = 8;
      if (len < dead) {
        virtual.axisX = 0;
        virtual.axisY = 0;
      } else {
        virtual.axisX = dx / this.radius;
        virtual.axisY = dy / this.radius;
      }
      this.emitDirection(len < dead ? null : this.dominant(dx, dy));
    }
  }

  private dominant(dx: number, dy: number): Action {
    if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
    return dy < 0 ? 'up' : 'down';
  }

  /**
   * Mirror the stick as discrete direction presses.
   *
   * Menus ask `pressed('up')`, not for an axis, so the stick has to emit edges
   * as it crosses into a new direction or the title screen cannot be navigated
   * by touch at all.
   */
  private currentDir: Action | null = null;

  private emitDirection(dir: Action | null): void {
    if (dir === this.currentDir) return;
    if (this.currentDir) release(this.currentDir);
    this.currentDir = dir;
    if (dir) press(dir);
  }

  private onStickEnd(e: TouchEvent): void {
    e.preventDefault();
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== this.stickTouchId) continue;
      this.stickTouchId = null;
      virtual.stickActive = false;
      virtual.axisX = 0;
      virtual.axisY = 0;
      this.emitDirection(null);
      this.stick.classList.remove('active');
    }
  }

  /** Hide buttons for mechanics the story has not unlocked yet. */
  refresh(): void {
    for (const { el, def } of this.buttons) {
      el.style.display = def.visible === undefined || def.visible() ? 'flex' : 'none';
    }
  }
}

/** Coarse pointer or no hover - phones and tablets, not a trackpad. */
export function isTouchDevice(): boolean {
  return (
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches === true || 'ontouchstart' in window)
  );
}
