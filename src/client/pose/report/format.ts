// pose-report's output: the frames' violations (run.ts) grouped by joint and movement, with the
// frame ranges they hold over and the worst of each, as a compact table or as JSON.
import { MODE } from '../../../shared/types';
import type { Checked } from './run';

/** One joint's movement out of range over a run: where, how often and how far at worst. */
export interface Group {
  joint: string;
  dof: string;
  unit: 'deg' | 'm';
  /** The frame ranges, first and last of each run of frames in a row. */
  frames: [number, number][];
  count: number;
  /** The value at its worst, the range it is out of, and by how much. */
  worst: number;
  lo: number;
  hi: number;
  over: number;
}

/** The groups of the frames' violations, the worst first. */
export const group = (frames: Checked[]): Group[] => {
  const by = new Map<string, Group>();
  for (const f of frames) {
    for (const v of f.out) {
      const key = `${v.joint} ${v.dof}`;
      let g = by.get(key);
      if (!g) {
        g = {
          joint: v.joint,
          dof: v.dof,
          unit: v.unit,
          frames: [],
          count: 0,
          worst: v.value,
          lo: v.lo,
          hi: v.hi,
          over: v.over,
        };
        by.set(key, g);
      }
      const last = g.frames[g.frames.length - 1];
      if (last && last[1] == f.i - 1) {
        last[1] = f.i;
      } else {
        g.frames.push([f.i, f.i]);
      }
      g.count++;
      if (v.over > g.over) {
        [g.worst, g.over, g.lo, g.hi] = [v.value, v.over, v.lo, v.hi];
      }
    }
  }
  // Worst first, an angle's degrees weighed as a contact's centimetres.
  const size = (g: Group) => g.over * (g.unit == 'm' ? 100 : 1);
  return [...by.values()].sort((a, b) => size(b) - size(a));
};

const MODES = Object.fromEntries(Object.entries(MODE).map(([k, v]) => [v, k.toLowerCase()]));

/** A value with its unit: degrees whole, metres in centimetres. */
const show = (v: number, unit: Group['unit'], sign = false) => {
  const s = unit == 'm' ? `${(v * 100).toFixed(1)}cm` : `${v.toFixed(0)}°`;
  return sign && v > 0 ? `+${s}` : s;
};

/** The frame ranges: "3-8,40,52-60". */
const ranges = (r: [number, number][]) =>
  r.map(([a, b]) => (a == b ? `${a}` : `${a}-${b}`)).join(',');

/** The report as text: a header, the table of groups (none when clean) and a one-line summary. */
export const table = (title: string, frames: Checked[]): string => {
  const groups = group(frames);
  const modes = [...new Set(frames.map(f => MODES[f.mode]))].join(',');
  const lines = [`${title}: ${frames.length} frames (${modes})`];
  if (groups.length) {
    const rows = [
      ['joint', 'what', 'frames', 'worst', 'limit', 'over'],
      ...groups.map(g => [
        g.joint,
        g.dof,
        ranges(g.frames),
        show(g.worst, g.unit),
        Number.isFinite(g.lo)
          ? `[${show(g.lo, g.unit)}, ${show(g.hi, g.unit)}]`
          : `≤ ${show(g.hi, g.unit)}`,
        show(g.over, g.unit, true),
      ]),
    ];
    const w = rows[0].map((_, c) => Math.max(...rows.map(r => r[c].length)));
    lines.push(
      ...rows.map(r =>
        r
          .map((s, c) => s.padEnd(w[c]))
          .join('  ')
          .trimEnd(),
      ),
    );
  }
  const bad = new Set(frames.filter(f => f.out.length).map(f => f.i)).size;
  const worst = groups[0];
  lines.push(
    groups.length
      ? `${groups.length} out of range in ${bad} of ${frames.length} frames; worst ${worst.joint} ${worst.dof} ${show(worst.over, worst.unit, true)}`
      : `clean: no joint out of range, no contact off, in ${frames.length} frames`,
  );
  return lines.join('\n');
};

/** The report as JSON. */
export const json = (meta: Record<string, unknown>, frames: Checked[]) =>
  JSON.stringify({ ...meta, frames: frames.length, groups: group(frames) }, null, 2);
