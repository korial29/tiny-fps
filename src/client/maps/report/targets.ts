// The map report's targets: names with `*` for one part of a name, held against a map's measures
// by pose-report's check() (pose/report/proportions.ts).
import { check } from '../../pose/report/proportions';
import type { Check, Targets } from '../../pose/report/proportions';
import { EVERY, OWN } from './data';

/** Whether the measure `name` is picked by `pattern`: equal, a `*` for one part, or a leading part (`sym` for every sym.*). */
export const picks = (pattern: string, name: string): boolean => {
  const re = new RegExp(
    `^${pattern
      .split('*')
      .map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
      .join('[^.]+')}(\\..+)?$`,
  );
  return re.test(name);
};

/**
 * A --targets file's targets for the map `map`: {name: [target, tol]} for every map, and
 * {<map>: {name: [target, tol]}} for that map alone, over them.
 */
export type TargetFile = Record<string, [number, number] | Targets>;
export const fileTargets = (file: TargetFile, map: string): Targets => {
  const all = Object.fromEntries(
    Object.entries(file).filter(([, v]) => Array.isArray(v)),
  ) as Targets;
  const own = file[map];
  return { ...all, ...(own && !Array.isArray(own) ? own : {}) };
};

/** The defaults of a map in MAPS (data.ts), none for another (ROOFTOPS, a test course). */
export const defaults = (map: string, inMaps: boolean): Targets =>
  inMaps ? { ...EVERY, ...OWN[map] } : {};

/**
 * Each target held against the measure `m`, a pattern for every name it picks; a target that picks
 * no name throws, as check() does on an unknown name. Only names `shown` are checked, all if none.
 */
export const hold = (m: Record<string, number>, targets: Targets, shown?: string[]): Check[] => {
  const concrete: Targets = {};
  for (const [pattern, t] of Object.entries(targets)) {
    const names = Object.keys(m).filter(n =>
      pattern.includes('*') ? picks(pattern, n) : n === pattern,
    );
    if (!names.length && !pattern.includes('*')) {
      throw new Error(`unknown measure ${pattern}; known: ${Object.keys(m).join(', ')}`);
    }
    for (const n of names) {
      concrete[n] = t;
    }
  }
  const kept = shown
    ? Object.fromEntries(Object.entries(concrete).filter(([n]) => shown.includes(n)))
    : concrete;
  return check(m, kept);
};
