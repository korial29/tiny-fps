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

/**
 * One recording (demo/perf-probe.ts Rec) as numbers. GPU is the frames the timer query read back
 * (`gpuN` of `n`); the first 20 frames are dropped as the page settles.
 */
export const summarize = (rec, skip = 20) => {
  const cut = a => a.slice(skip);
  const [cpu, dt, draws, verts] = [rec.cpu, rec.dt, rec.draws, rec.verts].map(cut);
  const gpu = present(cut(rec.gpu));
  const canvas = present(cut(rec.canvas ?? []));
  const gaps = dt.filter(v => v > 0);
  return {
    n: cpu.length,
    cpu: { med: median(cpu), p95: percentile(cpu, 95), p99: percentile(cpu, 99) },
    gpu: { med: median(gpu), p95: percentile(gpu, 95), n: gpu.length },
    canvas: { med: median(canvas), n: canvas.length },
    frame: median(gaps),
    stuck: stuck(median(gaps)),
    draws: median(draws),
    verts: median(verts),
    long: gaps.filter(v => v > LONG_MS).length,
  };
};

/**
 * The cost of each marked one-off event: the worst CPU and GPU frame within `span` frames of it, or,
 * for one that lasts (`to`), from it to its end.
 */
export const eventCosts = (rec, span = 3) => {
  const out = {};
  for (const { name, i, to } of rec.marks) {
    const at = a => (to ? a.slice(i, to) : a.slice(Math.max(0, i - span), i + span + 1));
    const gpu = present(at(rec.gpu));
    out[name] = {
      cpu: Math.max(...at(rec.cpu)),
      gpu: gpu.length ? Math.max(...gpu) : null,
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
    draws: field(r => r.draws),
    verts: field(r => r.verts),
    long: field(r => r.long),
  };
};

/** True when the rounds disagree by more than `tol` ms on the CPU or GPU median: a third round. */
export const disagree = (rounds, tol = 0.5) =>
  spread(rounds.map(r => r.cpu.med).filter(Number.isFinite)) > tol ||
  spread(rounds.map(r => r.gpu.med).filter(Number.isFinite)) > tol;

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
