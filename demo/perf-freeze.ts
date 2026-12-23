// The counters mode of the perf page (?counters=1, scripts/perf/counters.mjs; never shipped): a scene
// that is the same at every run, so that its GPU work (draws, vertices, programs, uploads) can be
// pinned with no GPU and no timer. Imported by perf.ts before anything else, it replaces, only in
// that mode, what ties the game to real time or chance:
//  - Math.random: a fixed seed;
//  - performance.now() and Date.now(): a clock that moves only when step() moves it, a 60th of a
//    second at a time;
//  - setTimeout, setInterval, scheduler.postTask and requestAnimationFrame: run by step(), in the
//    order they fall due on that clock (rAF callbacks once a step, at its end);
//  - the GPU timer queries: hidden (the probe and the pixel grain's Auto would read the GPU's speed);
//  - the fences: signalled at once (the GPU's speed again).
// What stays real is what the page waits on with wait() and breathe() below, and the network: the
// page loads every lazy chunk the match imports before it starts (perf.ts preload()).

export const frozen = new URLSearchParams(location.search).get('counters') === '1';

const realTimeout = window.setTimeout.bind(window);

/** Real milliseconds, whatever the mode. */
export const wait = (ms: number) => new Promise(r => realTimeout(r, ms));

/** One real task: the page's pending work (a chunk arriving, a message) runs before it resolves. */
export const breathe = () =>
  new Promise<void>(r => {
    const c = new MessageChannel();
    c.port1.onmessage = () => {
      c.port1.close();
      r();
    };
    c.port2.postMessage(0);
  });

/** The step of the clock, ms: one frame at 60 Hz. */
export const FRAME = 1000 / 60;
/** The fixed seed of Math.random. */
const SEED = 0x7f4a7c15;

interface Timer {
  id: number;
  due: number;
  f: (...a: unknown[]) => void;
  args: unknown[];
  /** An interval's period, ms. */
  every?: number;
}

let now = 1000;
let ids = 1;
let timers: Timer[] = [];
let frames: { id: number; cb: FrameRequestCallback }[] = [];

const add = (f: unknown, ms: unknown, args: unknown[], every: boolean) => {
  const d = Math.max(0, Number(ms) || 0);
  const t: Timer = { id: ids++, due: now + d, f: f as Timer['f'], args };
  if (every) {
    // Browsers clamp a short interval; 4 ms keeps a 0 ms one from looping forever.
    t.every = Math.max(4, d);
    t.due = now + t.every;
  }
  timers.push(t);
  return t.id;
};

const clear = (id?: number) => {
  timers = timers.filter(t => t.id !== id);
};

/** A thrown callback is reported as the page's own exception would be, and the step goes on. */
const run = (f: () => void) => {
  try {
    f();
  } catch (e) {
    queueMicrotask(() => {
      throw e;
    });
  }
};

/** Runs every timer due by `now`, earliest first (ties in the order they were set). */
const fire = () => {
  for (;;) {
    let next: Timer | undefined;
    for (const t of timers) {
      if (t.due <= now && (!next || t.due < next.due || (t.due === next.due && t.id < next.id))) {
        next = t;
      }
    }
    if (!next) {
      return;
    }
    const t = next;
    if (t.every) {
      t.due += t.every;
    } else {
      clear(t.id);
    }
    run(() => t.f(...t.args));
  }
};

/**
 * One frame of the frozen page: the clock moves a frame on and the timers due run, then `tick` (the
 * host's ticks due), then the frame callbacks; a real task between each, for the messages they post.
 */
export const step = async (tick: () => void) => {
  now += FRAME;
  fire();
  await breathe();
  run(tick);
  await breathe();
  const due = frames;
  frames = [];
  for (const { cb } of due) {
    run(() => cb(now));
  }
  await breathe();
};

if (frozen) {
  // mulberry32
  let s = SEED;
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const epoch = Date.UTC(2026, 0, 1);
  performance.now = () => now;
  Date.now = () => epoch + Math.floor(now);
  const w = window as unknown as Record<string, unknown>;
  w.setTimeout = (f: unknown, ms?: unknown, ...a: unknown[]) => add(f, ms, a, false);
  w.setInterval = (f: unknown, ms?: unknown, ...a: unknown[]) => add(f, ms, a, true);
  w.clearTimeout = clear;
  w.clearInterval = clear;
  w.requestAnimationFrame = (cb: FrameRequestCallback) => {
    const id = ids++;
    frames.push({ id, cb });
    return id;
  };
  w.cancelAnimationFrame = (id: number) => {
    frames = frames.filter(f => f.id !== id);
  };
  const sched = (globalThis as unknown as { scheduler?: Record<string, unknown> }).scheduler;
  if (sched) {
    sched.postTask = (f: () => unknown, o?: { delay?: number }) =>
      new Promise((resolve, reject) =>
        add(
          () => {
            try {
              resolve(f());
            } catch (e) {
              reject(e as Error);
            }
          },
          o?.delay ?? 0,
          [],
          false,
        ),
      );
  }
  const proto = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>;
  const getExtension = proto.getExtension as (this: unknown, name: string) => unknown;
  proto.getExtension = function (this: unknown, name: string) {
    return /timer_query/i.test(name) ? null : getExtension.call(this, name);
  };
  // A fence reads signalled at once: the radio's faces at load (play/radio.ts step()) wait on the
  // GPU's real time otherwise, and drawn one a frame they moved the match's start by as many frames
  // as there are faces, and by a number of waits that changed from run to run (2026-12-24).
  const getSyncParameter = proto.getSyncParameter as (
    this: unknown,
    s: unknown,
    p: number,
  ) => unknown;
  proto.getSyncParameter = function (this: WebGL2RenderingContext, sync: unknown, pname: number) {
    return pname === this.SYNC_STATUS ? this.SIGNALED : getSyncParameter.call(this, sync, pname);
  };
  const supported = WebGL2RenderingContext.prototype.getSupportedExtensions;
  WebGL2RenderingContext.prototype.getSupportedExtensions = function (
    this: WebGL2RenderingContext,
  ) {
    return supported.call(this)?.filter(n => !/timer_query/i.test(n)) ?? null;
  };
}
