// The enemy commander (lot 1, 2026-12-19): every COMMAND_EVERY seconds it looks at the field and
// tells its squads where to go. A point of its own under attack draws the nearest squad back; the
// others each take the nearest point it does not hold that no other squad of its goes for; with
// every point held, a squad holds the nearest. Pure, no DOM (commander.test.ts).
import type { Vec3 } from '../../src/shared/nav';
import type { Point, Runner } from './points';
import { crowd } from './points';
import { NEAR_WIPE, RESERVE } from './data';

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
  // Reinforce: a point it holds, or is taking, with enemies in it.
  points.forEach((p, i) => {
    const n = crowd(p, runners);
    const mine = p.owner === team || (p.owner < 0 && n[team] > 0);
    if (mine && n[1 - team] > 0 && free.size) {
      const k = nearest(p.at, free);
      out[k] = i;
      free.delete(k);
    }
  });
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
 * The squad the commander reinforces (lot 2, 2026-12-20; spends at once since lot 4), by its place
 * in `squads`: of those with a reinforcement to buy, a wiped squad first, then the weakest (fewest
 * up), once `bank` pays for it; undefined while it saves up for that one, so that a wiped squad's
 * buy-back is not put off by cheaper top-ups. A top-up leaves RESERVE in the bank while another
 * squad stands at NEAR_WIPE or fewer, so that its buy-back follows at once (`reserve`: its kinds'
 * dearest rebuy, force.ts reserveOf()).
 */
export const reinforcing = (
  squads: readonly { up: number; cost: number }[],
  bank: number,
  reserve = RESERVE,
): number | undefined => {
  let first: number | undefined;
  squads.forEach((s, k) => {
    if (s.cost < Infinity && (first === undefined || s.up < squads[first].up)) {
      first = k;
    }
  });
  if (first === undefined) {
    return undefined;
  }
  const s = squads[first];
  const close = squads.some((q, k) => k !== first && q.up > 0 && q.up <= NEAR_WIPE);
  const keep = s.up > 0 && close ? reserve : 0;
  return s.cost + keep <= bank ? first : undefined;
};
