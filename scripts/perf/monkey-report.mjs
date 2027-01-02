// The pure half of `npm run perf -- --monkey` (docs/PERFORMANCE.md, "Monkey testing"): the CPU and GPU
// of a drop, the run's frame figures, whether a drop came back in the replays, and the table.
import { LONG_MS, median, percentile } from './stats.mjs';

/** A 60 Hz frame, ms: frames over it are counted apart. */
export const BUDGET_MS = 16.7;
/** Two drops this close in game seconds, in two plays of the same seed, are the same drop. */
export const MATCH_S = 1.5;
/** Drops in the table. */
export const WORST = 10;

const present = a => a.filter(v => v !== null && v !== undefined);

/**
 * The CPU and GPU of the drop's worst frame `i`. Its interval runs from the callback of frame i - 1 to
 * that of frame i, so the CPU is the worse of those two callbacks; the GPU, read some frames late and
 * on even frames only, the worst of frames i - 2 to i.
 */
export const splitOf = (cols, i) => {
  const cpu = Math.max(cols.cpu[i - 1] ?? 0, cols.cpu[i] ?? 0);
  const gpu = present([cols.gpu[i - 2], cols.gpu[i - 1], cols.gpu[i]]);
  return { cpu, gpu: gpu.length ? Math.max(...gpu) : null };
};

/** Whether performance.now() `at` falls in one of the screenshots' quiet stretches. */
const quietAt = (quiets, at) => quiets.some(([a, b]) => at >= a && at < b);

/** The run's frame figures: frame interval median, p99, long frames (over LONG_MS) and over BUDGET_MS, CPU and GPU. */
export const runStats = (cols, quiets = []) => {
  const dt = [];
  for (let i = 1; i < cols.at.length; i++) {
    if (!quietAt(quiets, cols.at[i])) {
      dt.push(cols.at[i] - cols.at[i - 1]);
    }
  }
  const gpu = present(cols.gpu);
  return {
    frames: cols.at.length,
    median: median(dt),
    p99: percentile(dt, 99),
    long: dt.filter(d => d > LONG_MS).length,
    over: dt.filter(d => d > BUDGET_MS).length,
    cpu: median(cols.cpu),
    cpu99: percentile(cols.cpu, 99),
    gpu: gpu.length ? median(gpu) : null,
  };
};

/** --orbit: the heights apart, metres: the ground, the fade into the globe (ORBIT.SEAM, FADE), space. */
export const BANDS = [
  ['under 300 m', -Infinity, 300],
  ['fade 300-450 m', 300, 450],
  ['orbit over 450 m', 450, Infinity],
  ['fade, looking down', 300, 450, true],
  ['orbit, looking down', 450, Infinity, true],
];
/** runStats() of each band's frames, by the heights [game seconds, metres, pitch] of the run, and the highest. */
export const bandStats = (cols, quiets, heights) => {
  let k = 0;
  const seen = cols.game.map(t => {
    while (k + 1 < heights.length && heights[k + 1][0] <= t) {
      k++;
    }
    return heights[k] ?? [0, 0, 0];
  });
  const rows = BANDS.map(([name, lo, hi, down]) => {
    const dt = [];
    const pick = [];
    for (let i = 1; i < cols.at.length; i++) {
      const [, y, pitch] = seen[i];
      if (y >= lo && y < hi && (!down || pitch < -0.35)) {
        pick.push(i);
        if (!quietAt(quiets, cols.at[i])) {
          dt.push(cols.at[i] - cols.at[i - 1]);
        }
      }
    }
    const gpu = present(pick.map(i => cols.gpu[i]));
    return {
      name,
      frames: dt.length,
      median: dt.length ? median(dt) : null,
      p99: dt.length ? percentile(dt, 99) : null,
      long: dt.filter(d => d > LONG_MS).length,
      gpu: gpu.length ? median(gpu) : null,
      gpu95: gpu.length ? percentile(gpu, 95) : null,
    };
  });
  return { top: Math.max(0, ...heights.map(h => h[1])), rows };
};

/** The events from `before` s ahead of `t` to `after` s past it, as a line. */
export const happened = (log, t, before = 2, after = 0.5) =>
  log
    .filter(e => e.t >= t - before && e.t <= t + after)
    .map(e => e.what)
    .filter((w, i, a) => a.indexOf(w) === i)
    .join(', ');

/** The command that replays the seed's few seconds around game second `t`. */
export const replayCmd = ({
  map,
  game = 'ctf',
  defend,
  orbit,
  role,
  holder,
  seed,
  t,
  minutes,
  pixel,
  art,
  uncapped,
  shadows,
  detail,
}) =>
  `npm run perf -- --monkey --maps ${map}${game === 'ctf' ? '' : ` --game ${game}`}${defend ? ' --defend' : ''}${orbit ? ' --orbit' : ''}${role ? ` --role ${role}` : ''}${holder ? ` --holder ${holder}` : ''} --seed ${seed}${map === 'caves' && minutes ? ` --minutes ${minutes}` : ''} --from ${Math.max(0, Math.floor(t - 3))} --to ${Math.ceil(t + 2)}${pixel ? '' : ' --no-pixel'}${art === 1 ? '' : ` --art ${art}`}${uncapped ? ' --uncapped' : ''}${shadows === 'standard' ? ' --shadows standard' : ''}${detail ? ` --detail ${detail}` : ''}`;

/** The worst `n` drops, by their worst frame. */
export const worst = (drops, n = WORST) => [...drops].sort((a, b) => b.ms - a.ms).slice(0, n);

/**
 * Marks each drop by the replays: `hits` the plays (of `tries`) with a drop within MATCH_S of it,
 * `mark` "repeats" when at least half of them had one, else "once"; "-" with no replay.
 */
export const matchTries = (drops, tries) =>
  drops.map(d => {
    const hits = tries.filter(list => list.some(x => Math.abs(x.t - d.t) <= MATCH_S)).length;
    const mark = !tries.length ? '-' : hits && 2 * hits >= tries.length ? 'repeats' : 'once';
    return { ...d, hits, tries: tries.length, mark };
  });

/**
 * A window replayed alone (--from, --to): the drops of every play, grouped by time (MATCH_S), each
 * group as its worst drop with the plays that had it.
 */
export const groupTries = tries => {
  const groups = [];
  tries.forEach((list, k) =>
    list.forEach(d => {
      const g = groups.find(x => Math.abs(x.t - d.t) <= MATCH_S);
      if (!g) {
        groups.push({ ...d, plays: new Set([k]) });
      } else {
        g.plays.add(k);
        if (d.ms > g.ms) {
          Object.assign(g, d, { plays: g.plays });
        }
      }
    }),
  );
  return groups.map(({ plays, ...g }) => ({
    ...g,
    hits: plays.size,
    tries: tries.length,
    mark:
      tries.length > 1 && plays.size >= 2 && 2 * plays.size >= tries.length ? 'repeats' : 'once',
  }));
};

const f1 = v => (v === null || v === undefined || Number.isNaN(v) ? '-' : v.toFixed(1));
const where = w =>
  `${w.x},${w.y},${w.z} yaw ${w.yaw} pitch ${w.pitch}${w.ship ? ' ship' : ''}${w.hp ? '' : ' down'}`;

/** One map's block: its header, the figures of the run and the worst drops, a line each. */
export const monkeyText = run => {
  const s = run.stats;
  const head = [
    `monkey ${run.map}  ${run.game ?? 'ctf'}${run.role ? `  ${run.role}` : ''}${run.holder ? `  held by ${run.holder}` : ''}  seed ${run.seed}  ${run.window ? `window ${run.window[0]}-${run.window[1]} s` : `${(run.secs / 60).toFixed(1)} min`}  ${run.pixel ? `pixel art ${run.art}` : 'classic'}${run.shadows ? `  ${run.shadows} shadows` : ''}${run.detail ? `  ${run.detail} details` : ''}  ${run.uncapped ? 'uncapped' : 'vsync'}  ${run.plays} play(s)`,
    `frames ${s.frames}  frame median ${f1(s.median)} ms  p99 ${f1(s.p99)}  long (>${LONG_MS} ms) ${s.long}  over ${BUDGET_MS} ms ${s.over}  CPU median ${f1(s.cpu)} p99 ${f1(s.cpu99)}  GPU median ${f1(s.gpu)}`,
  ];
  // The tactics' switches of view (demo/perf-rts.ts), each with the longest frame of the second after it.
  if (run.tabs?.length) {
    head.push(
      `Tab, longest frame: ${run.tabs.map(b => `t ${f1(b.t)} ${b.hero ? 'hero' : 'back'} ${f1(b.ms)} ms`).join(', ')}`,
    );
  }
  if (run.bands) {
    head.push(
      `highest ${run.bands.top} m`,
      ...run.bands.rows.map(
        b =>
          `${b.name}: frames ${b.frames}  median ${f1(b.median)} ms  p99 ${f1(b.p99)}  long ${b.long}  GPU median ${f1(b.gpu)} p95 ${f1(b.gpu95)}`,
      ),
    );
  }
  const rows = run.worst.map((d, n) =>
    [
      `#${n + 1} ${f1(d.ms)} ms (x${f1(d.ms / d.median)}, ${d.long} long, ${d.kind})`,
      `CPU ${f1(d.cpu)} GPU ${f1(d.gpu)}`,
      `t ${f1(d.t)} s`,
      `${d.goal}/${d.act}`,
      `${d.near} near`,
      d.what || 'nothing seen',
      where(d.where),
      `${d.mark}${d.tries ? ` ${d.hits}/${d.tries}` : ''}`,
      d.shot ?? 'no shot',
      d.replay,
    ].join(' | '),
  );
  return [
    ...head,
    rows.length
      ? 'worst drops: frame | split | time | doing | runners within 30 m | what happened | where | replays | shot | replay'
      : 'no drop',
    ...rows,
  ].join('\n');
};
