import { LIMB } from '../../../shared/types';
import { JOINT as J } from '../../rig';
import { KIND } from '../../face/features';
import { JACKET, GLOVE, clamp, sgn } from '../head';
import { SPLIT, TRUNK, LEG, SWING_R, SWING_L, ARM, CUFF, finer, LOFTS } from '../lofts';
import { TRUNK_X, LEG_X, ARM_X, WING, BOWL, PIT_X } from '../xeno';
import { ARM_CAP, ARM_HOLE, ARM_HOLE_END, ARM_ROOT, PIT_FLOOR } from '../data/arm';
import { put } from './context';
import type { Shape, Trunk } from './types';

/**
 * The body's lofts, ring by ring: the trunk first, whose rows the arms and the legs start from
 * (the shoulders' side, the pelvis' half), then each limb, both sides of a mirrored one. The head
 * goes on from the trunk's last row, so its rows are returned.
 */
/** The man's armpit blend, as the xenomorph's PIT_X. */
const PIT = [0.19, 1.2, 1.2, 0.13];

export const lofts = (s: Shape): Trunk => {
  const { lod, xeno, tier, v, t, c, l } = s;
  const [TR, LG, AR] = xeno ? [TRUNK_X, LEG_X, ARM_X] : [TRUNK, LEG, ARM];
  const N = TR.n[tier];
  const [cut, front, back, wide] = xeno ? PIT_X : PIT;
  /** The back vertex of a ring. */
  const H = N / 2;
  /** Whether the arm's opening is the small hole under the deltoid's ball (ARM_HOLE). */
  const holed = xeno && lod != 2;
  /** The opening's first vertex round the trunk's ring from the front; its last is as far from the back. */
  const G = holed ? Math.max(1, Math.round((ARM_HOLE_END / 360) * N)) : 1;
  /** Whether vertex `i` of a trunk's ring is strictly inside the opening, or on it, its ends too. */
  const inside = (i: number) => Math.min(i, N - i) > G && Math.min(i, N - i) < H - G;
  const round = (i: number) => Math.min(i, N - i) >= G && Math.min(i, N - i) <= H - G;
  /** The trunk's rows of vertices, where it splits, and the crotch vertices both legs share. */
  let T: number[][] = [];
  let S = 0;
  const crotch: number[] = [];
  const hole: number[] = [];
  for (const L of xeno ? [TR, LG, AR] : LOFTS) {
    s.kind = KIND.BODY;
    // The eye's own arms have their rings doubled too (the user, 2026-11-09: smoother arms).
    const arm = lod == 2 && L === AR;
    const n = L.n[tier];
    // The eye's own body has no head.
    if (!n || (lod == 2 && (L.z || L.x))) {
      continue;
    }
    // The eye's own body ends the trunk in a cap on the shoulders. Each sleeve but a far one ends
    // in a cuff over a thin wrist, where body.ts puts a hand with fingers (hands()); far, a mitten.
    const base =
      lod == 2 && L === TR
        ? [...L.rings.filter(r => r[0] < 1.45), [1.462, 0, 0, 0, 0, 2, JACKET]]
        : lod && L === AR
          ? [
              ...L.rings.filter(r => r[0] > 0.96 && (holed || r[0] != ARM_CAP[0])),
              [0.95, 0.222, 0, 0.035, 0.036, 2.6, GLOVE],
              CUFF,
              [0.91, 0.222, 0, 0, 0, 3, GLOVE],
            ]
          : lod
            ? L.rings
            : L.far.map(i => L.rings[i]);
    // Close, the trunk's rings doubled; the eye's arms' too.
    // Not the eye's trunk: doubled, its rings would come in front of the near plane.
    // The xenomorph's legs and arms, their rings doubled near and close: a smooth outline.
    const rings =
      (lod == 3 && L === TR) || arm || (xeno && lod && (L === LG || L === AR))
        ? finer(base, arm || L === LG || L === AR, holed && L === AR)
        : base;
    const up = rings[rings.length - 1][0] > rings[0][0];
    if (L === TR) {
      S = rings.findIndex((r, i) => i && r[0] == rings[i - 1][0]);
    }
    for (const m of L.m ? [1, -1] : [1]) {
      /** The left joints are the right ones' four ids before. */
      const side = (b: number) => (m > 0 ? b : b == SWING_R ? SWING_L : b > J.HEAD ? b - 4 : b);
      /** A vertex of a trunk row, seen from this side. */
      const col = (row: number[], i: number) => row[m < 0 ? (N - i) % N : i];
      const vertex = (x: number, y: number, z: number, u: number) => {
        // The toe bends the front of the foot.
        u = L === LG && y < 0.12 && !xeno ? 3 + clamp((-z - 0.04) / 0.14) : u;
        // The buttock stays more with the pelvis than the front of the hip does: 5 cm further back
        // than it was, it swung further with the thigh, and its skin stretched 2.5 times at 90 degrees.
        u = L === LG && !xeno && u < 1 ? u * (1 - 0.35 * (1 - u) * clamp(z / 0.06)) : u;
        const g = Math.min(Math.floor(u), L.chain.length - 2);
        // The shoulder is a chain like the arm under it: the chest, the collarbone and the shoulder
        // blade (the top of the shoulder, up to the neck, which rises in a shrug), then the
        // deltoid's cap over the joint, which goes with the arm, the armpit's skin half.
        const ax = Math.abs(x);
        const ease = (k: number) => clamp(k) ** 2 * (3 - 2 * clamp(k));
        const top = clamp((1.535 - y) / 0.05);
        // The arm's side of a slanting line through the humerus' head (0.19, 1.47), from the
        // armpit up over the point of the shoulder; the folds in front of the armpit and behind
        // it (the chest's and the back's muscles to the arm) stretch between, half and half, and
        // the deltoid over them, round the joint, is the arm's.
        const lift =
          L === TR
            ? ease(
                (0.85 * (ax - cut) -
                  0.53 * (y - 1.47) -
                  (z < 0 ? front : back) * Math.abs(z) * clamp((1.47 - y) / 0.08) +
                  0.03) /
                  wide,
              ) *
              top *
              clamp((y - SPLIT + 0.03) / 0.04)
            : 0;
        // The ninja's armpit goes up with his arm (PIT_FLOOR): not the marine's, whose plates are cut
        // along the armhole under it, nor the xenomorph's, whose opening is its own (ARM_ROOT).
        const F = PIT_FLOOR;
        const floor =
          L === TR && s.pit && y <= SPLIT + F.over
            ? F.share *
              ease((ax - F.from) / F.grow) *
              ease(1 - Math.abs(z) / F.depth) *
              ease((y - SPLIT + F.drop) / F.drop)
            : 0;
        const q = Math.max(lift, floor);
        // The xenomorph's collarbone carries the arm's opening too (2026-12-10): on the chest, the
        // opening stayed behind when the shoulders rolled forward and shrugged (STAND_PROTRACT), and
        // the cap over it stood out as a shelf over the arm hanging ahead of it.
        const k =
          L === TR
            ? ease((ax - 0.06) / 0.08) * top * clamp((y - SPLIT - (xeno ? -0.035 : 0.02)) / 0.03)
            : 0;
        const [clav, arm] = x < 0 ? [J.CLAVICLE_L, SWING_L] : [J.CLAVICLE_R, SWING_R];
        // The xenomorph's hip bones rise at the sides (the user, 2026-11-17: the hips go up): the
        // pelvis' girdle lifted the further out it is, a wing each side over the waist.
        const wing =
          xeno && L === TR
            ? WING * clamp((ax - 0.07) / 0.085) ** 3 * Math.exp(-(((y - 1.01) / 0.045) ** 2))
            : 0;
        // Its pelvis open in front as a skeleton's (the user, 2026-11-17: a hollow in the middle,
        // between the hip bones): the front sunk in toward the middle, under the belly.
        const bowl =
          xeno && L === TR && z < 0
            ? BOWL * (1 - clamp(ax / 0.11)) ** 1.5 * Math.exp(-(((y - 0.99) / 0.05) ** 2))
            : 0;
        return q
          ? put(s, [x, y, z], k > 0.5 ? clav : J.CHEST, arm, q)
          : k
            ? put(s, [x, y, z], J.CHEST, clav, k)
            : put(
                s,
                [x, y + wing, z + bowl],
                side(L.chain[Math.max(g, 0)]),
                side(L.chain[g + 1] ?? L.chain[0]),
                g < 0 ? 0 : u - g,
              );
      };
      const grid = rings.map(([at, cx, co, rx, ro, u], r) => {
        const row: number[] = [];
        if (!r && L === AR) {
          // The shoulder's side, then the torso's own side vertices, from the back to the front.
          for (let i = G; i <= H - G; i++) {
            row.push(col(T[S], i));
          }
          for (let i = H - G - 1; i > G; i--) {
            row.push(col(T[S - 1], i));
          }
        } else if (!r && L === LG) {
          // The pelvis' half, then the crotch from its back to its front.
          for (let i = 0; i <= H; i++) {
            row.push(col(T[0], i));
          }
          const [f, b] = [T[0][0] * 6, T[0][H] * 6];
          for (let i = 0; i < n - H - 1; i++) {
            const g = (i + 1) / (n - H);
            crotch[i] ??= put(
              s,
              [0, 1, 2].map(k => v[b + k] + (v[f + k] - v[b + k]) * g - (k == 1 ? 0.04 : 0)),
              J.PELVIS,
              J.PELVIS,
              0,
            );
            row.push(crotch[i]);
          }
          // Turned to start at the side, as the next ring does, so the strip does not twist.
          row.push(row.shift()!);
        } else {
          for (let i = 0; i < (rx ? n : 1); i++) {
            // The torso's ring at the split gets its other vertices from the shoulders' ring.
            if (L === TR && r == S - 1 && !inside(i)) {
              row.push(-1);
              continue;
            }
            const q = (i * 2 * Math.PI) / n;
            // The shoe is squarer than the leg, so its toe is not a point.
            // The shoulders are rounder than the chest under them: the deltoids' caps.
            // Eased over 8 cm, or the back creases in a line across the shoulder blades.
            const e =
              L === TR && rx > 0.19
                ? lod == 2
                  ? 2.6
                  : 1.9 + 0.1 * clamp((at - SPLIT) / 0.07)
                : // The shoe's square; the xenomorph's ankle round.
                  (L.e ?? 2) * (L === LEG && at < 0.12 ? 2 : 1);
            // The back widens over the 12 cm under the armpits toward the shoulders' ring, whose
            // vertices it takes at the split: no ridge across the shoulder blades. The chest does
            // not: it would stand out of the shoulders' front (the user, 2026-11-09: no shelf).
            const flare =
              L === TR && rx < 0.2 && at <= SPLIT && Math.cos(q) < 0
                ? 1 +
                  0.65 *
                    clamp((at - SPLIT + 0.12) / 0.12) *
                    clamp((Math.abs(Math.cos(q)) - 0.83) / 0.03)
                : 1;
            const k = L.bulge?.(at, q, n) ?? 1;
            // The xenomorph's torso at the split, whose sides are the inside of each arm's
            // opening: the inner half of the arm's own section round its root (ARM_ROOT), not the
            // trunk's whole side, or the arm's first strip webbed it to the chest (pass 20g).
            // The shoulders' ring there makes the outside of the opening, its front and back
            // included: the outer half of the arm's section.
            const root = xeno && L === TR && ((r == S - 1 && inside(i)) || (r == S && round(i)));
            const out = r == S ? 1 : -1;
            // Under the deltoid's ball, both halves round the small hole there (ARM_HOLE) instead.
            if (root && holed) {
              const [x, y, wide, deep] = ARM_HOLE;
              const a = ((Math.min(i, N - i) - G) / (H - 2 * G)) * Math.PI;
              const way = i < H ? m : -m;
              const k = vertex(way * (x + out * wide * Math.sin(a)), y, -deep * Math.cos(a), u);
              hole.push(k);
              row.push(k);
              continue;
            }
            const x = root
              ? Math.sign(Math.sin(q)) *
                (ARM_ROOT[0] + out * ARM_ROOT[1] * Math.abs(sgn(Math.sin(q), e)))
              : cx + rx * k * sgn(Math.sin(q), e) * flare;
            const o = root
              ? co + ARM_ROOT[2] * sgn(Math.cos(q), e)
              : co + ro * k * sgn(Math.cos(q), e);
            row.push(
              L.x
                ? vertex(m * at, x, o, u)
                : L.z
                  ? vertex(m * x, o, at, u)
                  : vertex(m * x, at, -o, u),
            );
          }
        }
        return row;
      });
      if (L === TR) {
        grid[S - 1] = grid[S - 1].map((k, i) => (k < 0 ? grid[S][i] : k));
        T = grid;
      }
      grid.slice(1).forEach((b, k) => {
        if (L === TR && k == S - 1) {
          return;
        }
        const a = grid[k];
        const [, , , , , , col, ...rules] = rings[k];
        // The head comes off at the neck, an arm at the shoulder, a leg at the hip: where its loft
        // meets the trunk.
        const part = L === TR ? LIMB.NONE : (L === AR ? LIMB.ARM_L : LIMB.LEG_L) + +(m > 0);
        const emit = (tri: number[], u: number) => {
          const angle = Math.abs(((u * 360 + 180) % 360) - 180);
          const h = rules.findIndex((l, g) => !(g % 2) && (l > 0 ? angle > l : angle < -l));
          if (new Set(tri).size > 2) {
            t.push(...(up !== m < 0 ? [tri[0], tri[2], tri[1]] : tri));
            c.push(...Array<number>(3).fill(h < 0 ? col : rules[h + 1]));
            l.push(part);
          }
        };
        if (a.length > 1 && b.length > 1 && a.length != b.length) {
          // A sleeve's first strip, from the shoulder's side to a ring of more sides: each step
          // goes along whichever ring is behind in its turn, so the triangles fan evenly.
          for (let i = 0, j = 0; i < a.length || j < b.length;) {
            if (i >= a.length || (j < b.length && (j + 1) / b.length <= (i + 1) / a.length)) {
              emit([a[i % a.length], b[(j + 1) % b.length], b[j]], (j + 0.5) / b.length);
              j++;
            } else {
              emit([a[i], a[(i + 1) % a.length], b[j % b.length]], (j + 0.5) / b.length);
              i++;
            }
          }
          return;
        }
        for (let i = 0; i < n; i++) {
          const [p, q, r, s] = [
            a[i % a.length],
            a[(i + 1) % a.length],
            b[(i + 1) % b.length],
            b[i % b.length],
          ];
          const angle = Math.abs(((((i + 0.5) / n) * 360 + 180) % 360) - 180);
          const h = rules.findIndex((l, g) => !(g % 2) && (l > 0 ? angle > l : angle < -l));
          for (const tri of [
            [p, q, r],
            [p, r, s],
          ]) {
            if (new Set(tri).size > 2) {
              t.push(...(up !== m < 0 ? [tri[0], tri[2], tri[1]] : tri));
              c.push(...Array<number>(3).fill(h < 0 ? col : rules[h + 1]));
              l.push(part);
            }
          }
        }
      });
    }
  }
  return { T, N, hole };
};
