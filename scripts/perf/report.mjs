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
  if (run.spots.some(s => s.base)) {
    out.push('! : the change is more than twice the spread between rounds');
  }
  for (const [map, e] of Object.entries(run.events)) {
    const parts = Object.entries(e).map(
      ([n, c]) => `${n} ${f(c.cpu, 1)} cpu${c.gpu === null ? '' : `/${f(c.gpu, 1)} gpu`}`,
    );
    const span = run.versus ? 'worst frame while each lasts' : 'worst frame within 3 of each';
    out.push(`events ${map} (${span}, ms): ${parts.join(', ') || 'none'}`);
  }
  for (const [map, ms] of Object.entries(run.firstDraw)) {
    out.push(`first draw ${map}: ${f(ms, 0)} ms from tinyFps() to the first frame drawn`);
  }
  out.push(...run.notes);
  return out.join('\n');
};
