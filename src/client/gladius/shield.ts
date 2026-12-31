// The shield of light: a circle that grows out of the bracelet's emitter round the arm, its rim first. Model space: its middle at
// the origin, facing -z. Pure functions of how far it is deployed. No DOM.
import { add, place, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { turn } from '../rig';
import type { Quat } from '../rig';
import type { Lod } from '../shape/cache';
import { once } from '../shape/cache';
import { grid } from '../shape/grid';
import type { Out } from '../verts';
import { lerp } from '../shape/vec';
import { TAU } from '../../shared/physics';
import { clamp } from '../../shared/maths/clamp';
import { lensAt } from './bracelet';
import type { Over } from './bracelet';
import { LIGHT, SHIELD as S } from './data';
import { farAs } from './parts';

/** The rim's radius, `open` of the way. */
export const rimAt = (open: number) => S.from + (S.r - S.from) * clamp(open);
/** The i-th inner circle's: it sets off after the rim, and never catches it up. */
export const circleAt = (i: number, open: number) => {
  const [share, , wait] = S.circles[i];
  return S.from + (share * S.r - S.from) * clamp((open - wait) / (1 - wait));
};

/**
 * The shield `open` of the way, 0 to 1, its lines wide enough to hold together `away` metres off; `away` 0 is
 * the wearer's own eyes, who sees through its middle. Nothing at `open` 0. */
export const shield = (lod: Lod, open: number, away = 0): number[] => {
  const out: number[] = [];
  if (open <= 0) {
    return out;
  }
  const R = rimAt(open);
  const n = S.sides[lod];
  const least = Math.min(S.least[0] * away, S.least[1]);
  /** Its face at the radius `r` and the turn `a`: a shallow dish, its rim back toward the arm. */
  const at = (r: number, a: number, up = 0): Vec3 => [
    r * Math.cos(a),
    r * Math.sin(a),
    S.dish * (r / S.r) ** 2 - up,
  ];
  const turnOf = (j: number) => ((j % n) * TAU) / n;
  /** A flat band between two radii, its colours at its two borders: one sheet, nothing is culled. */
  const band = (r0: number, r1: number, c0: readonly number[], c1: readonly number[]) =>
    grid(out, 1, n, (i, j) => [at(i ? r1 : r0, turnOf(j)), [0, 0, -1], [...(i ? c1 : c0)]], -2);
  // The cord, round; a band each side of it falls to the edge's blue.
  const m = S.round[lod];
  const cord = Math.min(Math.max(S.cord, least), R / 4);
  grid(
    out,
    n,
    m,
    (i, j) => {
      const [a, b] = [turnOf(i), ((j % m) * TAU) / m];
      const [c, s] = [Math.cos(b), Math.sin(b)];
      return [
        at(R + cord * c, a, cord * s),
        unit([c * Math.cos(a), c * Math.sin(a), -s]),
        [...LIGHT.core],
      ];
    },
    -2,
  );
  const wide = Math.min(S.band, R / 3);
  band(R - wide, R, LIGHT.edge, LIGHT.body);
  band(R, R + wide * 0.6, LIGHT.body, LIGHT.edge);
  S.circles.forEach(([, thin], i) => {
    const half = Math.max(thin, least);
    const r = circleAt(i, open);
    // From further off the inner one made a target of it.
    if (r > S.from + 2 * half && (lod > 1 || !i)) {
      band(r - half, r + half, LIGHT.dim, LIGHT.body);
    }
  });
  // Close, the ties run from the outer circle toward the rim, as far as the rim has got.
  const { n: ties, from, to } = S.ties;
  const half = Math.max(S.ties.half, least);
  const [r0, r1] = [circleAt(0, open), R * to];
  if (lod > 1 && r0 > from * S.r * 0.4) {
    for (let k = 0; k < ties; k++) {
      const a = ((k + 0.5) * TAU) / ties;
      const side: Vec3 = [-Math.sin(a) * half, Math.cos(a) * half, 0];
      const back = side.map(v => -v) as Vec3;
      grid(
        out,
        1,
        1,
        (i, j) => [add(at(i ? r1 : r0, a), j ? side : back), [0, 0, -1], [...LIGHT.dim]],
        -2,
      );
    }
  }
  // The panels, in the smoke's see-through material (layer -3: its red and its blue, how much it hides between them).
  const { middle, rim, hides, gap, from: window } = S.fill;
  const inner = away > 0 ? R * window : circleAt(0, open);
  const outer = R - wide;
  const across = n / ties;
  for (let k = 0; k < ties && outer > inner; k++) {
    grid(
      out,
      2,
      across,
      (i, j) => {
        const r = lerp(inner, outer, i / 2);
        const t = r / R;
        const spare = gap / 2 / Math.max(r, gap);
        const a = ((k + 0.5) * TAU) / ties + lerp(spare, TAU / ties - spare, j / across);
        const [red, blue] = [0, 1].map(c => lerp(middle[c], rim[c], t * t));
        return [at(r, a), [0, 0, -1], [red, hides, blue]];
      },
      -3,
    );
  }
  return out;
};

/** The shield's axes in the world for the left forearm `q`: right, up, forward, out of the back of the arm. */
export const shieldAxes = (q: Quat): Vec3[] => [
  turn(q, [0, 0, -1]),
  turn(q, [0, 1, 0]),
  turn(q, [-1, 0, 0]),
];

/** Appends the shield of the bracelet worn `over` a plate or a sleeve on the left wrist at `pos`, the forearm turned `q`, seen from `away` metres (0: his own eyes). */
export const raisedShield = (
  out: Out,
  pos: Vec3,
  q: Quat,
  lod: Lod,
  over: Over,
  open: number,
  away = 0,
) => {
  const [x, y, z] = lensAt(over);
  const at = add(pos, turn(q, [x - S.off, y, z]));
  const from = farAs(away);
  const disc =
    open < 1
      ? shield(lod, open, away)
      : once(`gladius shield ${lod} ${from}`, () => shield(lod, 1, from));
  place(out, disc, at, shieldAxes(q), [0, 0, 0], 1);
};
