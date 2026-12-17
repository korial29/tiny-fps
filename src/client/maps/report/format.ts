// The map report as text: a line per measure with its unit and, held to a target, its delta and OK
// or FAIL; then the notes, where each worst one is and each route leg's landing.
import type { Check } from '../../pose/report/proportions';
import { UNITS } from './data';
import type { MapReport } from './measure';

/** The unit of the measure `name`: by its whole name, its last part or its first, metres else. */
export const unitOf = (name: string): string => {
  const parts = name.split('.');
  return UNITS[name] ?? UNITS[parts.at(-1)!] ?? UNITS[parts[0]] ?? 'm';
};

const num = (v: number) => (Number.isFinite(v) ? String(v) : v > 0 ? 'inf' : '-inf');

/** The measures of `r` named in `names`, one a line, each with its check when it has one. */
export const measureLines = (r: MapReport, names: string[], checks: Check[]): string[] => {
  const by = new Map(checks.map(c => [c.name, c]));
  const width = Math.max(0, ...names.map(n => n.length));
  return names.map(name => {
    const v = r.measure[name];
    const c = by.get(name);
    const base = `${name.padEnd(width)} ${num(v).padStart(10)} ${unitOf(name)}`.trimEnd();
    return c
      ? `${base.padEnd(width + 18)}   target ${c.target} +-${c.tol}  delta ${c.delta >= 0 ? '+' : ''}${+c.delta.toFixed(3)}  ${c.ok ? 'OK' : 'FAIL'}`
      : base;
  });
};
