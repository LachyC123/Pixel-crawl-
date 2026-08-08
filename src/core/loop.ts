/**
 * Fixed-timestep game loop.
 *
 * Simulation runs at a constant 60Hz so movement, animation timing and scripted
 * sequences behave identically regardless of display refresh rate; rendering
 * happens once per animation frame.
 */
export const STEP = 1 / 60;

export class Loop {
  private accumulator = 0;
  private last = 0;
  private running = false;
  private raf = 0;
  /** Wall-clock seconds of simulated time; handy for animations and debugging. */
  time = 0;

  constructor(
    private update: (dt: number) => void,
    private render: () => void,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const tick = (now: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(tick);
      // Clamp so a background tab or a breakpoint does not produce a huge catch-up burst.
      const frame = Math.min((now - this.last) / 1000, 0.25);
      this.last = now;
      this.accumulator += frame;
      let steps = 0;
      while (this.accumulator >= STEP && steps < 5) {
        this.update(STEP);
        this.time += STEP;
        this.accumulator -= STEP;
        steps++;
      }
      this.render();
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /** Advance deterministically - used by the headless screenshot harness. */
  stepManual(seconds: number): void {
    let remaining = seconds;
    while (remaining >= STEP) {
      this.update(STEP);
      this.time += STEP;
      remaining -= STEP;
    }
    this.render();
  }
}
