// The pure arithmetic of the perf harness: summaries of a recording, rounds, deltas and flags.

/** The median; the mean of the two middle values for an even count; NaN for an empty list. */
export const median = a => {
  if (!a.length) {
    return NaN;
  }
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** The `p`th percentile (nearest rank) of a list of numbers; NaN for an empty one. */
export const percentile = (a, p) => {
  if (!a.length) {
    return NaN;
  }
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1))];
};

/** Frames slower than this (ms between two drawn frames) are long: under 50 fps. */
export const LONG_MS = 20;

/** A frame interval this close to 33.3 ms, as the median, is a Mac locked at 30 fps. */
export const stuck = dt => Math.abs(dt - 33.3) < 3;

const present = a => a.filter(v => v !== null && v !== undefined);

/** Frames over which the frame interval is averaged before the median: see frameOf(). */
export const WINDOW = 10;

/** A rAF timestamp step under this is no frame a GPU can draw: Chrome's uncapped bursts (2026-12-18). */
export const FAST_MS = 1;

/**
 * The frame interval of a run from the callbacks' start times `at` (performance.now()): the median of
 * the mean interval over each `w` consecutive frames. Uncapped Chrome delivers frames in bursts (two
 * callbacks 0.1 ms apart, then a long gap), so the median of single steps read 0.1 ms on a spot drawn at
 * 60 fps (landfall.busy, 2026-12-17); a window of 10 averages a burst out, and the median still ignores a
 * rare stall (counted in `long`). Falls back to the mean for a run shorter than a window.
 */
export const frameOf = (at, w = WINDOW) => {
  if (at.length < 2) {
    return NaN;
  }
  if (at.length <= w) {
    return (at.at(-1) - at[0]) / (at.length - 1);
  }
  const means = [];
  for (let i = 0; i + w < at.length; i++) {
    means.push((at[i + w] - at[i]) / w);
  }
  return median(means);
};

/** Start times rebuilt from rAF steps, for a recording made before the probe kept `at`. */
const startsOf = dt => {
  let t = 0;
  return dt.map(d => (t += d));
};

/**
 * One recording (demo/perf-probe.ts Rec) as numbers. GPU is the frames the timer query read back
 * (`gpuN` of `n`); the first 20 frames are dropped as the page settles. `frame` is frameOf() the
 * callbacks' start times; `fast` counts the rAF timestamp steps under FAST_MS, which the old
 * median of rAF steps took for frames (kept to show the bursts); `long` counts the intervals over LONG_MS.
 */
export const summarize = (rec, skip = 20) => {
  const cut = a => a.slice(skip);
  const [cpu, dt, draws, verts] = [rec.cpu, rec.dt, rec.draws, rec.verts].map(cut);
  const gpu = present(cut(rec.gpu));
  const canvas = present(cut(rec.canvas ?? []));
  const at = rec.at?.length ? cut(rec.at) : startsOf(dt);
  const gaps = at.slice(1).map((t, i) => t - at[i]);
  const frame = frameOf(at);
  return {
    n: cpu.length,
    cpu: { med: median(cpu), p95: percentile(cpu, 95), p99: percentile(cpu, 99) },
    gpu: { med: median(gpu), p95: percentile(gpu, 95), n: gpu.length },
    canvas: { med: median(canvas), n: canvas.length },
    frame,
    stuck: stuck(frame),
    fast: dt.filter(v => v > 0 && v < FAST_MS).length,
    draws: median(draws),
    verts: median(verts),
    long: gaps.filter(v => v > LONG_MS).length,
  };
};

/**
 * The cost of each marked one-off event: the worst CPU and GPU frame, and the longest frame interval
 * (`frame`, from the callbacks' start times: the hitch a player sees), within `span` frames of it, or,
 * for one that lasts (`to`), from it to its end.
 */
export const eventCosts = (rec, span = 3) => {
  const out = {};
  for (const { name, i, to } of rec.marks) {
    const lo = to ? i : Math.max(0, i - span);
    const hi = to ? to : i + span + 1;
    const at = a => a.slice(lo, hi);
    const gpu = present(at(rec.gpu));
    // The interval that ends at each frame of the window, the first one's included.
    const starts = rec.at?.slice(Math.max(0, lo - 1), hi) ?? [];
    const gaps = starts.slice(1).map((t, k) => t - starts[k]);
    out[name] = {
      cpu: Math.max(...at(rec.cpu)),
      gpu: gpu.length ? Math.max(...gpu) : null,
      frame: gaps.length ? Math.max(...gaps) : null,
    };
  }
  return out;
};

/** The spread of a list: the widest gap between two values. */
export const spread = a => (a.length ? Math.max(...a) - Math.min(...a) : 0);

/** The rounds' summaries of one spot as one: each metric the median of the rounds', with its spread. */
export const aggregate = rounds => {
  const of = pick => rounds.map(pick).filter(Number.isFinite);
  const field = pick => ({ v: median(of(pick)), spread: spread(of(pick)) });
  return {
    rounds: rounds.length,
    cpuMed: field(r => r.cpu.med),
    cpuP99: field(r => r.cpu.p99),
    gpuMed: field(r => r.gpu.med),
    canvasMed: field(r => r.canvas?.med ?? NaN),
    frame: field(r => r.frame),
    fast: field(r => r.fast ?? NaN),
    draws: field(r => r.draws),
    verts: field(r => r.verts),
    long: field(r => r.long),
  };
};

/**
 * True when the rounds disagree by more than `tol` ms on the CPU median, the frame interval or the GPU
 * median: a third round. A round whose GPU median is above its frame interval counts work of the frames
 * it overlaps (report.mjs overlaps()), and its GPU is left out: the frame interval stands for it.
 */
export const disagree = (rounds, tol = 0.5) => {
  const off = pick => spread(rounds.map(pick).filter(Number.isFinite)) > tol;
  const own = r => (Number.isFinite(r.frame) && r.gpu.med > r.frame ? NaN : r.gpu.med);
  return off(r => r.cpu.med) || off(r => r.frame) || off(own);
};

/** The change of a branch metric against the base's, and whether it is more than twice the rounds' spread. */
export const compare = (branch, base, floor = 0.05) => {
  if (!Number.isFinite(branch.v) || !Number.isFinite(base.v)) {
    return { delta: NaN, flag: false };
  }
  const delta = branch.v - base.v;
  return {
    delta,
    flag: Math.abs(delta) > Math.max(floor, 2 * Math.max(branch.spread, base.spread)),
  };
};

/**
 * The events of a map's rounds as one: each event's median CPU, GPU and frame interval over the rounds
 * it was seen in (null where none was read back).
 */
export const medianEvents = list =>
  Object.fromEntries(
    Object.keys(Object.assign({}, ...list)).map(n => {
      const c = list.map(e => e[n]).filter(Boolean);
      const of = k => {
        const v = c.map(x => x[k]).filter(Number.isFinite);
        return v.length ? median(v) : null;
      };
      return [n, { cpu: of('cpu'), gpu: of('gpu'), frame: of('frame') }];
    }),
  );
