// The report of a run: the JSON and the compact text table.
import { compare } from './stats.mjs';

const f = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '-');
const k = v =>
  Number.isFinite(v) ? (v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : `${(v / 1e3).toFixed(1)}k`) : '-';
const signed = (v, d = 2) => (Number.isFinite(v) ? (v > 0 ? '+' : '') + v.toFixed(d) : '-');

/**
 * True when the GPU median is above the frame interval: the query counts work of overlapping frames
 * (the GPU runs behind, and the Apple tiled GPU overlaps passes), so the time is not the frame's cost.
 */
export const overlaps = a =>
  !!a && Number.isFinite(a.gpuMed?.v) && Number.isFinite(a.frame?.v) && a.gpuMed.v > a.frame.v;

/**
 * The metric deltas of a branch spot against its base's: { cpu, gpu, draws, verts } as compare() gives
 * them. When the GPU overlaps on either side (see overlaps), `gpu` is the frame interval's delta
 * instead and `onFrame` is true: judge on the frame.
 */
export const deltas = (branch, base) =>
  base && {
    cpu: compare(branch.cpuMed, base.cpuMed),
    onFrame: overlaps(branch) || overlaps(base),
    gpu:
      overlaps(branch) || overlaps(base)
        ? compare(branch.frame, base.frame)
        : compare(branch.gpuMed, base.gpuMed),
    draws: compare(branch.draws, base.draws, 0.5),
    verts: compare(branch.verts, base.verts, 1),
  };

/**
 * One row a spot: `s` is { id, dist, lod, branch: aggregate, base?: aggregate }. A `!` marks a delta
 * above twice the rounds' spread (on the CPU or the GPU median).
 */
export const row = s => {
  const b = s.branch;
  const d = deltas(b, s.base);
  const flag = d && (d.cpu.flag || d.gpu.flag) ? '!' : '';
  return [
    s.id,
    s.dist === undefined ? '-' : f(s.dist, 1),
    s.lod ?? '-',
    `${f(b.cpuMed.v)}/${f(b.cpuP99.v)}`,
    f(b.gpuMed.v) + (overlaps(b) ? '*' : ''),
    f(b.canvasMed?.v),
    f(b.frame?.v),
    f(b.draws.v, 0),
    k(b.verts.v),
    f(b.long.v, 0),
    d ? `${signed(d.cpu.delta)}/${signed(d.gpu.delta)}${d.onFrame ? 'f' : ''}${flag}` : '-',
  ];
};

const HEAD = [
  'spot',
  'dist m',
  'LOD',
  'CPU med/p99 ms',
  'GPU med ms',
  'canvas ms',
  'frame ms',
  'draws',
  'verts',
  'long',
  'delta cpu/gpu ms',
];

/** Rows as aligned text. */
export const table = (rows, head = HEAD) => {
  const all = [head, ...rows];
  const w = head.map((_, i) => Math.max(...all.map(r => String(r[i]).length)));
  return all
    .map(r =>
      r
        .map((c, i) => String(c).padEnd(w[i]))
        .join('  ')
        .trimEnd(),
    )
    .join('\n');
};

/** The share of the frame interval above which the rounds' spread is a flip of regime, not noise. */
export const REGIME = 0.4;

/**
 * True when the rounds of a spot read two frame regimes: the same code at about 7 ms one round and
 * 25 ms the next, GPU-bound, with the CPU unchanged (seen 2026-12-18, focus and window in front ruled
 * out). The median of the rounds then picks one; flagged so no delta is read from it.
 */
export const regimes = a =>
  !!a && Number.isFinite(a.frame?.v) && a.frame.spread > REGIME * a.frame.v;

/** One event's costs: `cpu`, `/gpu` when read back, `/frame` (the longest interval) when recorded. */
const cost = c =>
  `${f(c.cpu, 1)} cpu${c.gpu === null || c.gpu === undefined ? '' : `/${f(c.gpu, 1)} gpu`}${c.frame === null || c.frame === undefined ? '' : `/${f(c.frame, 1)} frame`}`;

/**
 * A map's events as text, each with its base's and the change when the base has it: `kill 7.2 cpu/
 * 18.0 gpu/16.9 frame (base 6.9/17.5/16.7: +0.3/+0.5/+0.2)`. The rounds of an event are too few for a spread:
 * no flag; repeat the run before reading a change under a few ms.
 */
export const eventLine = (e, base) => {
  const parts = Object.entries(e).map(([n, c]) => {
    const b = base?.[n];
    if (!b) {
      return `${n} ${cost(c)}${base ? ' (base: none)' : ''}`;
    }
    const keys = ['cpu', 'gpu', 'frame'].filter(
      k => Number.isFinite(c[k]) && Number.isFinite(b[k]),
    );
    return `${n} ${cost(c)} (base ${keys.map(k => f(b[k], 1)).join('/')}: ${keys.map(k => signed(c[k] - b[k], 1)).join('/')})`;
  });
  // An event the base had and the branch did not (a glory kill, by chance).
  for (const [n, b] of Object.entries(base ?? {})) {
    if (!e[n]) {
      parts.push(`${n} none (base ${cost(b)})`);
    }
  }
  return parts.join(', ') || 'none';
};

const median = v => {
  const a = v.filter(Number.isFinite).sort((x, y) => x - y);
  return a.length ? (a[a.length >> 1] + a[(a.length - 1) >> 1]) / 2 : NaN;
};

/** A frame this long, or twice its map's median, is a big drop (the user, 2026-12-18): replay that scene. */
export const DROP_MS = 1000 / 60;

/**
 * Per map of several scenes (the --hot tour): the median over its scenes of the frame, the CPU and the
 * GPU, and its worst scene; then each big drop, with the command that replays that scene alone.
 */
export const mapLines = spots => {
  const maps = new Map();
  for (const s of spots) {
    const map = s.id.slice(0, s.id.indexOf('.'));
    maps.set(map, [...(maps.get(map) ?? []), s]);
  }
  const out = [];
  for (const [map, list] of maps) {
    if (list.length < 2) {
      continue;
    }
    const frames = list.map(s => s.branch.frame?.v);
    const mid = median(frames);
    const worst = list.reduce((a, b) =>
      (b.branch.frame?.v ?? 0) > (a.branch.frame?.v ?? 0) ? b : a,
    );
    out.push(
      `map ${map} (${list.length} scenes, medians): frame ${f(mid)}, CPU ${f(median(list.map(s => s.branch.cpuMed.v)))}, GPU ${f(median(list.map(s => s.branch.gpuMed.v)))} ms; worst ${worst.id} ${f(worst.branch.frame?.v)} ms`,
    );
    for (const s of list) {
      const v = s.branch.frame?.v;
      if (v > DROP_MS || v > 2 * mid) {
        const cam = s.cam ? ` --target ${map} --cams ${s.cam}` : '';
        out.push(
          `  drop: ${s.id} ${f(v)} ms a frame (map median ${f(mid)}): replay it${cam ? ` with npm run perf --${cam} --pixel --art 1 --no-events` : ''}`,
        );
      }
    }
  }
  return out;
};

/** The text of a whole run: the spots, the events and the notes. */
export const text = run => {
  const out = [];
  out.push(
    `perf ${run.branch}${run.ref ? ` against ${run.ref}` : ''}: ${run.secs} s a spot, ${run.rounds} rounds after ${run.warmup} warm-up`,
  );
  if (run.versus) {
    const { target, runner, skipped } = run.versus;
    out.push(
      `${target}, survival room, branch only: the delta is against a ${runner} at the same spots of the same build${skipped ? `, not against ${skipped}, which is not measured` : ''}`,
    );
  }
  out.push(table(run.spots.map(row)));
  if (run.spots.some(s => overlaps(s.branch) || overlaps(s.base))) {
    out.push(
      '* : GPU overlaps (GPU ms above the frame interval): judge on frame; the delta is then the frame ms, marked f',
    );
  }
  out.push(...mapLines(run.spots));
  if (run.spots.some(s => s.base)) {
    out.push('! : the change is more than twice the spread between rounds');
  }
  for (const [map, e] of Object.entries(run.events)) {
    const span = run.versus ? 'worst frame while each lasts' : 'worst frame within 3 of each';
    out.push(`events ${map} (${span}, ms): ${eventLine(e, run.baseEvents?.[map])}`);
  }
  const flips = run.spots.filter(s => regimes(s.branch) || regimes(s.base));
  if (flips.length) {
    out.push(
      `two regimes: ${flips.map(s => s.id).join(', ')}: the frame interval of the rounds differs by more than ${REGIME * 100} % (the same build reads about 7 or 25 ms on landfall.busy, Fine, 2026-12-18): run it again, or more rounds, before reading a delta`,
    );
  }
  const fast = run.spots.filter(s => s.branch.fast?.v > 0 || s.base?.fast?.v > 0);
  if (fast.length) {
    out.push(
      `rAF bursts (timestamp steps under 1 ms, median a round; not frames, the frame interval averages them out): ${fast
        .map(
          s => `${s.id} ${f(s.branch.fast?.v, 0)}${s.base ? `/${f(s.base.fast?.v, 0)} base` : ''}`,
        )
        .join(', ')}`,
    );
  }
  for (const [map, ms] of Object.entries(run.firstDraw)) {
    out.push(`first draw ${map}: ${f(ms, 0)} ms from tinyFps() to the first frame drawn`);
  }
  out.push(...run.notes);
  return out.join('\n');
};
