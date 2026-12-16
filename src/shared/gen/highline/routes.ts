// The routes of a generated Highline half, as Highline's own (routes/highline.ts): legs from the
// camp across the crossings (connect.ts Pass) to the centre line, and back. A high one keeps to
// the tall roofs, a low one to the others and off the high one's crossings where it can. The
// bots' mesh links each route's crossings as its legs (nav/build.ts), so a team's bots spread
// over them. No DOM, no Node API.
import { mirror } from '../../routes/legs';
import type { Leg } from '../../routes/legs';
import type { Pass } from './connect';
import { ROUTE_HEIGHT, ROUTE_REUSE } from './data';
import type { Plan, Vec3 } from './types';

/** A route's run: rushed, the bot running it does not stop to fight (Leg.rush). */
const go = (x: number, z: number, y: number): Leg => ({
  k: 'go',
  to: [x, z],
  y,
  sprint: true,
  rush: true,
});

/** A route's chain of legs from `from`, as the mesh links it. */
export interface Chain {
  from: Vec3;
  legs: Leg[];
}

/** The passes from the tower to the plaza that cost least, a block entered costing `cost`; none when the plaza is not reached. */
const cheapest = (p: Plan, passes: Pass[], cost: (b: number, k: number) => number) => {
  const n = p.blocks.length;
  const g = new Array<number>(n).fill(Infinity);
  const by = new Array<number>(n).fill(-1);
  const done = new Array<boolean>(n).fill(false);
  g[0] = 0;
  for (;;) {
    let i = -1;
    for (let k = 0; k < n; k++) {
      if (!done[k] && g[k] < Infinity && (i < 0 || g[k] < g[i])) {
        i = k;
      }
    }
    if (i < 0 || i === p.plaza) {
      break;
    }
    done[i] = true;
    passes.forEach(({ link }, k) => {
      const j = link.a === i ? link.b : link.b === i ? link.a : -1;
      if (j >= 0 && !done[j] && g[i] + cost(j, k) < g[j]) {
        [g[j], by[j]] = [g[i] + cost(j, k), k];
      }
    });
  }
  if (by[p.plaza] < 0) {
    return undefined;
  }
  const out: [from: number, pass: number][] = [];
  for (let b = p.plaza; b !== 0;) {
    const { link } = passes[by[b]];
    const a = link.a === b ? link.b : link.a;
    out.unshift([a, by[b]]);
    b = a;
  }
  return out;
};

/** The legs over pass `k` from block `from`: a jump's run-up and leap, or a run from its lane's end on one roof to its end on the other. */
const over = (passes: Pass[], k: number, from: number): Leg[] => {
  const { link, ends, jumps } = passes[k];
  const lowSide = link.low === from;
  const [a, b] = lowSide ? ends : [ends[1], ends[0]];
  if (jumps) {
    const j = lowSide ? jumps[0] : jumps[1];
    return [go(j.from[0], j.from[2], j.from[1]), ...j.legs];
  }
  return [go(a[0], a[2], a[1]), go(b[0], b[2], b[1])];
};

/** The block a pass leads to from `from`. */
const beyond = (passes: Pass[], k: number, from: number) => {
  const { link } = passes[k];
  return link.a === from ? link.b : link.a;
};

/**
 * Red's routes and blue's, by route: red's camp to the centre line and the centre line home, then
 * blue's, their mirror across the centre line. The high route first; a second only when it is not
 * the first again.
 */
export const routes = (p: Plan, passes: Pass[], base: Vec3): Chain[][] => {
  const hs = p.blocks.map(b => b.h);
  const [lo, hi] = [Math.min(...hs), Math.max(...hs)];
  const high = cheapest(p, passes, b => 1 + (ROUTE_HEIGHT * (hi - hs[b])) / (hi - lo || 1));
  if (!high) {
    return [];
  }
  const taken = new Set(high.map(([, k]) => k));
  const low = cheapest(
    p,
    passes,
    (b, k) => 1 + (ROUTE_HEIGHT * (hs[b] - lo)) / (hi - lo || 1) + (taken.has(k) ? ROUTE_REUSE : 0),
  );
  const ways = [high, ...(low && low.some(([, k]) => !taken.has(k)) ? [low] : [])];
  const length = 2 * p.zed;
  return ways.map(way => {
    const out = way.flatMap(([from, k]) => over(passes, k, from));
    const home = [...way]
      .reverse()
      .flatMap(([from, k]) => over(passes, k, beyond(passes, k, from)));
    // On the centre line, in line with the way onto the plaza.
    const last = out.at(-1)!;
    const mid: Vec3 = [last.to[0], last.y, p.zed];
    const red: Chain[] = [
      { from: base, legs: out },
      { from: mid, legs: [...home, go(base[0], base[2], base[1])] },
    ];
    return [
      ...red,
      ...red.map(({ from: [x, y, z], legs }) => ({
        from: [x, y, length - z] as Vec3,
        legs: legs.map(l => mirror(l, length)),
      })),
    ];
  });
};
