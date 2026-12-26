// pose-report's and motion-report's word on Kazehime (kaze/), on joints of her own: what her acts ask of them against
// their ranges (kaze/data/joints.ts), nothing of her through the floor, her circle or her body, her hands closed
// round her fans; and the chains and the sides whose stiffness is judged.
import { BAND, GIRTH, LIES } from '../../kaze/acts/data';
import type { Goddess } from '../../kaze/acts/goddess';
import { CHAINS, JOINT as J, JOINTS } from '../../kaze/data/joints';
import type { Chain } from '../../kaze/data/joints';
import { carried, pointOf, solveKaze } from '../../kaze/pose';
import type { Posed } from '../../kaze/pose';
import { inv } from '../../body/constants';
import type { Vec3 } from '../../mesh';
import { turn } from '../../rig';
import type { PlayerState } from '../../../shared/types';
import { outOf } from './limits';
import type { Violation } from './limits';

/** How far past its range a spring may ask a joint for (the joint stops there), degrees; how open a hand on its fan, degrees; how deep the cloth may be in what it is kept out of, which is fuller than she is, metres. */
export const SLACK = { asks: 9, open: 14, cloth: 0.125, sinks: 0.03 } as const;

export const solvedKaze = (g: Goddess, p: PlayerState): Posed =>
  solveKaze(g.pose, [p.x, p.y, p.z], p.yaw);

const far = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** How far `p` is from the line from `a` to `b`, and where on it, 0 to 1. */
const offLine = (p: Vec3, a: Vec3, b: Vec3): [number, number] => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const q = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const u = (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2);
  const t = Math.max(0, Math.min(1, u));
  return [far(p, [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t]), t];
};
/** Where the chain's joints and its tip are. */
export const strung = (s: Posed, { j, pts }: Chain): Vec3[] => [
  ...j.map(n => s.pos[n]),
  carried(s, j[j.length - 1], pts[pts.length - 1]),
];
/** `p` in the circle's plane: how far from its middle, how far behind it. */
export const inRing = (s: Posed, p: Vec3): [number, number] => {
  const c = s.pos[J.CIRCLE];
  const [x, y, z] = turn(inv(s.rot[J.CIRCLE]), [p[0] - c[0], p[1] - c[1], p[2] - c[2]]);
  return [Math.hypot(x, y), z];
};

/** What is out of range in a frame of her. */
export const divined = (g: Goddess, s: Posed): Violation[] => {
  const out: Violation[] = [];
  const put = (v?: Violation) => void (v && out.push(v));
  JOINTS.forEach(({ name, range, hinge }, j) => {
    const at = g.deg[j];
    if (!at) {
      return;
    }
    if (hinge) {
      put(outOf(name, 'open', at[0], [range.hinge![0], SLACK.open], 'deg'));
      return;
    }
    // Lying, the cloth is spread flat, past what it does in the air (pose.ts fallen()); she herself turns freely.
    if (j > J.GUSTS) {
      return;
    }
    (['x', 'y', 'z'] as const).forEach((a, i) => {
      const [lo, hi] = range[a] ?? [0, 0];
      if (j !== J.PELVIS || a === 'z') {
        put(outOf(name, a, at[i], [lo - SLACK.asks, hi + SLACK.asks], 'deg'));
      }
    });
  });
  // A joint nowhere passes every bound.
  s.pos.forEach((v, j) => {
    if (!v.every(Number.isFinite) || !s.rot[j].every(Number.isFinite)) {
      out.push({
        joint: JOINTS[j].name,
        dof: 'nowhere',
        value: NaN,
        lo: 0,
        hi: 0,
        over: 1,
        unit: 'm',
      });
    }
  });
  const { floor } = g;
  const low = (name: string, at: Vec3, least = -SLACK.sinks) =>
    put(outOf(name, 'sinks', at[1] - floor, [least, Infinity], 'm'));
  for (const n of ['handR', 'handL', 'fanR', 'fanL', 'eyes', 'chest'] as const) {
    low(n, pointOf(s, n), n.startsWith('hand') ? 0.03 : n.startsWith('fan') ? -0.02 : 0.1);
  }
  const legs = strung(s, CHAINS.under);
  const strands: [string, Chain, boolean][] = [
    ...CHAINS.hair.map((c, i): [string, Chain, boolean] => [`hair ${i}`, c, true]),
    ...CHAINS.ribbons.map((c, i): [string, Chain, boolean] => [`ribbon ${i}`, c, true]),
    ...CHAINS.sleeves.map((c, i): [string, Chain, boolean] => [`sleeve ${i}`, c, true]),
    ...CHAINS.panels.map((c, i): [string, Chain, boolean] => [`panel ${i}`, c, false]),
    ['under', CHAINS.under, false],
  ];
  for (const [name, chain, over] of strands) {
    strung(s, chain).forEach((at, i) => {
      if (!i) {
        return;
      }
      low(name, at, LIES - 0.05 - SLACK.sinks);
      if (over) {
        const [d, u] = offLine(at, s.pos[J.PELVIS], s.pos[J.NECK]);
        const thick = GIRTH.hips + (GIRTH.chest - GIRTH.hips) * u;
        put(outOf(name, 'in body', d, [thick - SLACK.cloth, Infinity], 'm'));
        const [k, v] = offLine(at, legs[0], legs[2]);
        const wide = GIRTH.hips + (GIRTH.knees - GIRTH.hips) * v;
        put(outOf(name, 'in legs', k, [wide - SLACK.cloth - 0.02, Infinity], 'm'));
      }
    });
  }
  // Her circle is behind her: neither her arms nor her fans go through it, but where she dives through its hoop.
  for (const n of ['handR', 'handL', 'fanR', 'fanL'] as const) {
    const [r, z] = inRing(s, pointOf(s, n));
    if (r > BAND.from && r < BAND.to) {
      // Turned level or edge on, it has her arms on either side.
      const deep = g.hung.upon && Math.abs(g.hoop.tips[0]) < 30 ? z : -Math.abs(z);
      put(outOf(n, 'in circle', deep, [-Infinity, -0.02], 'm'));
    }
  }
  const [head, up] = [carried(s, J.HEAD, [0, 2.5, 0]), carried(s, J.HEAD, [0, 2.68, 0])];
  for (const [n, by] of [
    ['handR', 0.17],
    ['handL', 0.17],
  ] as const) {
    put(outOf(n, 'in head', offLine(pointOf(s, n), head, up)[0], [by, Infinity], 'm'));
    const body = offLine(pointOf(s, n), s.pos[J.PELVIS], s.pos[J.NECK])[0];
    put(outOf(n, 'in body', body, [0.17, Infinity], 'm'));
  }
  put(outOf('hands', 'meet', far(pointOf(s, 'handR'), pointOf(s, 'handL')), [0.1, Infinity], 'm'));
  return out;
};

/** Her joints as motion-report names them, and the parent of each. */
export const DIVINE = { names: JOINTS.map(j => j.name), parents: JOINTS.map(j => j.parent) };
const named = ({ j }: Chain): string[] => j.map(n => JOINTS[n].name);
/**
 * The chains and the sides judged. Not the fingers, closed round the fans by the rules; nor her circle and its wind,
 * which turn at one pace by design. One act seen once goes and comes back once, as the Dreadnought's (machine.ts):
 * a joint is `periodic` only from the third time round.
 */
export const DIVINED = {
  chains: [
    ['pelvis', 'chest', 'neck', 'head'],
    ['shoulder R', 'elbow R', 'wrist R', 'fan R'],
    ['shoulder L', 'elbow L', 'wrist L', 'fan L'],
    ...[...CHAINS.sleeves, ...CHAINS.hair, ...CHAINS.ribbons, ...CHAINS.locks].map(named),
  ],
  sides: ['shoulder', 'elbow', 'wrist', 'fan', 'sleeve 0', 'hair 0', 'ribbon 0'].map(n => {
    const [a, i] = n.split(' ');
    return [`${a} R${i ? ` ${i}` : ''}`, `${a} L${i ? ` ${i}` : ''}`];
  }) as [string, string][],
  skip: ['circle', 'gusts', 'fingers R', 'fingers L', 'tips R', 'tips L'],
  cycles: 3,
};
