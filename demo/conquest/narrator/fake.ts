// Tests' stand-ins: Web Audio and the frames by hand, on one clock.
import { vi } from 'vitest';
import { createStage } from '../cinema/stage';
import type { SceneId } from '../cinema/scene';
import { createNarrator } from './narrator';
import { CUES } from './reading';
import type { Reading } from './reading';

let queue: FrameRequestCallback[] = [];
let now = 0;
/** What prefers-reduced-motion answers. */
export const motion = { still: false };
export const clock = {
  now: () => now / 1000,
  /** Moves the page's time on without a frame. */
  skip: (s: number) => void (now += s * 1000),
};

/** Web Audio by hand: its clock is the frames', its sources end when told. */
const audio = (state: string) => {
  const sources: {
    at: number;
    from: number;
    stopped: boolean;
    buffer?: AudioBuffer;
    onended: (() => void) | null;
  }[] = [];
  /** The silent sources that end with each reading's last word. */
  const voices: { until: number; onended: (() => void) | null }[] = [];
  const ctx = {
    state,
    stuck: false,
    get currentTime() {
      return this.stuck ? 1 : now / 1000;
    },
    destination: {},
    resume: () => (state == 'running' ? Promise.resolve() : new Promise(() => {})),
    close: vi.fn(() => Promise.resolve()),
    createGain: () => ({ gain: { value: 1, setTargetAtTime() {} }, connect: (to: unknown) => to }),
    createBufferSource() {
      const s = {
        at: 0,
        from: 0,
        stopped: false,
        buffer: undefined as AudioBuffer | undefined,
        onended: null as (() => void) | null,
        connect: (to: unknown) => to,
        start(at: number, from: number) {
          [s.at, s.from] = [at, from];
          sources.push(s);
        },
        stop: () => void (s.stopped = true),
      };
      return s;
    },
    createConstantSource() {
      const v = {
        until: Infinity,
        offset: { value: 1 },
        onended: null as (() => void) | null,
        connect: (to: unknown) => to,
        start() {},
        stop: (at: number) => void (v.until = at),
      };
      voices.push(v);
      return v;
    },
  };
  return { ctx, sources, voices };
};

/** Runs the frames of `seconds`. */
export const frames = (seconds: number, ms = 50) => {
  for (let t = 0; t < seconds * 1000; t += ms) {
    now += ms;
    const q = queue;
    queue = [];
    q.forEach(f => f(now));
  }
};
export const flush = () => new Promise(r => setTimeout(r, 0));

/** Before each test: the page's frames, clock and sizes by hand. */
export const stub = () => {
  queue = [];
  now = 0;
  motion.still = false;
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => queue.push(f));
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal('matchMedia', () => ({ matches: motion.still }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  HTMLCanvasElement.prototype.getContext = (() => null) as never;
};
export const unstub = () => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
};

export interface How {
  state?: string;
  level?: number;
  /** The lines whose file does not come. */
  missing?: (id: Reading) => boolean;
}

/** A stage with a narrator on the fake sound. */
export const stand = (
  scene: SceneId,
  { state = 'running', level = 1, missing = () => false }: How = {},
) => {
  const { ctx, sources, voices } = audio(state);
  const duck = vi.fn();
  const blip = vi.fn();
  let held = false;
  const stage = createStage(document.body, { caption: '', scene, held: () => held, blip });
  const narrator = createNarrator({
    duck,
    context: () => ctx as unknown as AudioContext,
    take: (_, id) =>
      Promise.resolve(
        missing(id) ? undefined : ({ duration: CUES[id].at(-1)![2] + 0.05 } as AudioBuffer),
      ),
    level: () => level,
  });
  return {
    ...{ ctx, sources, voices, duck, blip, stage, narrator },
    hold(on: boolean) {
      held = on;
      stage.onHold!(on);
    },
    shown: () =>
      [...stage.root.querySelectorAll('.cine-lines p')]
        .map(p => p.firstElementChild!.textContent)
        .join('\n')
        .trimEnd(),
  };
};
