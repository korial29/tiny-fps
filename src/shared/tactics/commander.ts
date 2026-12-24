// The enemy commander (lot 1, 2026-12-19): every COMMAND_EVERY seconds it looks at the field and
// tells its squads where to go. A point of its own under attack draws the nearest squad back; the
// others each take the nearest point it does not hold that no other squad of its goes for; with
// every point held, a squad holds the nearest. Pure, no DOM (commander.test.ts).
import type { Vec3 } from '../nav';
import type { Point, Runner } from './points';
import { crowd } from './points';

const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/**
 * The point each of `team`'s squads goes to, by the squad's place in `centres` (undefined: the
 * squad is wiped out and gets none).
 */
export const command = (
  team: number,
  points: readonly Point[],
  runners: readonly Runner[],
  centres: readonly (Vec3 | undefined)[],
): (number | undefined)[] => {
  const out: (number | undefined)[] = centres.map(() => undefined);
  const free = new Set(centres.flatMap((c, k) => (c ? [k] : [])));
  const nearest = (at: Vec3, from: Iterable<number>) =>
    [...from].sort((a, b) => dist(centres[a]!, at) - dist(centres[b]!, at))[0];
  // Reinforce: a point it holds, or is taking, with enemies in it. The nearest pair of such a
  // point and a free squad first, then the next: by the points' order instead (2026-12-19 to
  // 2026-12-21), red, its own approach listed first, sent its one squad home while blue, the
  // middle listed before its own, sent its to the middle (fix/tactics-side-bias).
  const attacked = new Set(
    points.flatMap((p, i) => {
      const n = crowd(p, runners);
      const mine = p.owner === team || (p.owner < 0 && n[team] > 0);
      return mine && n[1 - team] > 0 ? [i] : [];
    }),
  );
  while (attacked.size && free.size) {
    let best: [number, number, number] | undefined;
    for (const i of attacked) {
      const k = nearest(points[i].at, free);
      const d = dist(centres[k]!, points[i].at);
      if (!best || d < best[2]) {
        best = [i, k, d];
      }
    }
    const [i, k] = best!;
    out[k] = i;
    free.delete(k);
    attacked.delete(i);
  }
  // Take: the nearest point not held and not already gone for, else hold the nearest held one.
  const taken = new Set(out.filter(i => i !== undefined));
  for (const k of [...free].sort((a, b) => a - b)) {
    const c = centres[k]!;
    const open = points
      .map((p, i) => ({ p, i }))
      .filter(({ p, i }) => p.owner !== team && !taken.has(i))
      .sort((a, b) => dist(a.p.at, c) - dist(b.p.at, c))[0];
    const hold = points
      .map((p, i) => ({ p, i }))
      .sort((a, b) => dist(a.p.at, c) - dist(b.p.at, c))[0];
    out[k] = open ? open.i : hold?.i;
    if (open) {
      taken.add(open.i);
    }
  }
  return out;
};

/**
 * The kinds a side still has to replace (the user, 2026-12-24), the first lost first: those it
 * `lost`, less one for each squad that `came` since the drop, its own kind when it lost one, else
 * the first.
 */
export const owed = (lost: readonly number[], came: readonly number[]): number[] => {
  const out = [...lost];
  for (const kind of came) {
    out.splice(Math.max(0, out.indexOf(kind)), 1);
  }
  return out;
};

/**
 * The kind the commander buys now, undefined while it saves up or has nothing to replace: the first
 * of `want` (owed()), and with one squad or none left (`squads`, those loading with them) the
 * dearest its `bank` pays for. `prices` by kind, Infinity for one it cannot load now.
 */
export const buying = (
  want: readonly number[],
  squads: number,
  prices: readonly number[],
  bank: number,
): number | undefined => {
  if (!want.length) {
    return undefined;
  }
  const pays = (k: number) => prices[k] <= bank;
  if (squads > 1) {
    return pays(want[0]) ? want[0] : undefined;
  }
  return prices
    .map((_, k) => k)
    .filter(pays)
    .sort((a, b) => prices[b] - prices[a])[0];
};
