// Seraphfall's skull (docs/SERAPH.md): the block a runner pulls up onto from the back. The head is
// raised, its crown up, and it has two faces, one toward each wing, turned a little toward the back and
// 40 degrees up toward Heaven, so each team sees one: a brow over two deep sockets with an ember low in each, the
// cheekbones and their arches back to the ear, the nose's hollow, a row of upper teeth and the
// jaw hanging a little open under them. Where a runner touches it (the top, the face toward the
// back) the cranium is pressed onto the box: a round plateau, the nape flat only over the back.
import { cross } from '../brick';
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { PLUME_EDGE } from './constants';
import { ball, blend, clamp, grid, sm, TAU, tone, tube } from './mesh';
import { bony } from './rib';

/** How far each face looks up from level, and how far it turns from its wing toward the back (radians). */
const TILT = (40 * Math.PI) / 180;
const TURN = (20 * Math.PI) / 180;
const [CT, ST, CP, SP] = [Math.cos(TILT), Math.sin(TILT), Math.cos(TURN), Math.sin(TURN)];
/**
 * A face's axes, side `s` (1 red's wing, +z): its up (toward the brow), where it looks, and across
 * it. On the plane between the faces (z = 0 from the head's centre) the two frames agree.
 */
const axes = (s: number): Vec3[] => [
  [ST * SP, CT, -s * ST * CP],
  [-CT * SP, ST, s * CT * CP],
  [CP, 0, s * SP],
];
/** The embers' glow in the sockets (layer -2): faint, a coal rather than a lamp. */
const EMBER = [0.95, 0.32, 0.07];
/** A hollow's dark. */
const HOLLOW = [0.16, 0.1, 0.08];

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** A point `u`, `f`, `l` metres along the axes of face `s` from `c`. */
const local = (c: Vec3, s: number, u: number, f: number, l: number): Vec3 => {
  const [U, F, L] = axes(s);
  return [
    c[0] + U[0] * u + F[0] * f + L[0] * l,
    c[1] + U[1] * u + F[1] * f + L[1] * l,
    c[2] + U[2] * u + F[2] * f + L[2] * l,
  ];
};
/** A bump 1 at its centre falling smoothly to 0 at 1 (the squared distance in units of its radii). */
const bump = (d2: number) => (d2 >= 1 ? 0 : (1 - d2) * (1 - d2));
/** The smooth minimum of `a` and `b`, never over either, rounding a knee `k` wide. */
const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
};

export const skull = (o: number[], p: Piece) => {
  const { min: lo, max: hi } = p;
  const c: Vec3 = [(lo[0] + hi[0]) / 2 + 5, lo[1], (lo[2] + hi[2]) / 2];
  /** Where a direction meets the cranium, before the box presses it: its distance, how hollow it is there (0 bone, 1 the socket's depth) and its ember. */
  const shape = (d: Vec3): [number, number, number] => {
    // An egg: taller over the brow than under the jaw, longer toward the nape than the temple.
    const rx = d[0] > 0 ? 11 : 17;
    const ry = d[1] > 0 ? 14.5 : 8;
    const e = 2.5;
    let r =
      1 /
      (Math.abs(d[0] / rx) ** e + Math.abs(d[1] / ry) ** e + Math.abs(d[2] / 10.8) ** e) ** (1 / e);
    // The face's features, by where the egg's point is in the frame of the face on its side.
    const [U, F, L] = axes(d[2] < 0 ? -1 : 1);
    const [u, f, m] = [dot(d, U) * r, dot(d, F) * r, dot(d, L) * r];
    const face = sm((f - 2) / 3);
    // The face narrows under the cheekbones toward the teeth.
    r *=
      1 -
      0.2 *
        sm((f - 6.2) / 2) *
        sm((-u + 0.5) / 5) *
        sm((Math.abs(m) - 2) / 5) *
        sm((10 - Math.abs(m)) / 2);
    let hollow = 0;
    let glow = 0;
    // The brow: a ridge over the two sockets, across the face.
    r += 1.4 * face * Math.exp(-(((u - 4.4) / 1.3) ** 2)) * sm((8.5 - Math.abs(m)) / 2);
    for (const k of [-1, 1]) {
      // A socket: a deep oval hollow, rounder at its rim.
      const b = bump(((u - 1.2) / 2.9) ** 2 + ((m - k * 4) / 3.1) ** 2) * face;
      r -= 3.4 * b;
      hollow = Math.max(hollow, b);
      glow = Math.max(glow, bump(((u - 1.2) / 1.6) ** 2 + ((m - k * 4) / 1.7) ** 2) * face);
      // The cheekbone under it, and its arch back along the side to the ear.
      r += 1.5 * face * bump(((u + 1.8) / 2.3) ** 2 + ((m - k * 6.6) / 2.3) ** 2);
      r +=
        0.8 *
        bump(((u + 2) / 1.2) ** 2) *
        sm((f + 3) / 2) *
        bump(((Math.abs(m) - 9) / 1.8) ** 2) *
        (k * m > 0 ? 1 : 0);
      // The temple's hollow over the arch.
      r -=
        0.7 *
        bump(((u - 1.5) / 3) ** 2 + ((f + 1) / 3) ** 2) *
        (k * m > 0 ? sm(Math.abs(m) / 3) : 0);
    }
    // The nose's hollow: a pear down the middle of the face, wider toward the teeth.
    const nose = bump(((u + 2.8) / 2.4) ** 2 + (m / (1.3 + 0.3 * (-1.5 - u))) ** 2) * face;
    r -= 2.6 * nose;
    hollow = Math.max(hollow, nose * 0.9);
    // Under the teeth the face is gone: the mouth, where the jaw hangs.
    const mouth =
      sm((-u - 4.4) / 1.2) * sm((u + 9.5) / 1.5) * sm((f - 6) / 2) * sm((4.4 - Math.abs(m)) / 1);
    r -= 3.8 * mouth;
    hollow = Math.max(hollow, mouth * 0.8);
    return [r, hollow, glow];
  };
  /** The cranium's point at `s` (0 the crown, 1 under the jaw) and `a` round it (0 the temple at +x), pressed onto the box. */
  const at = (s: number, a: number): [Vec3, number, number] => {
    // Closer round the faces, a quarter turn from the temple either way, and round the nape.
    const t = Math.PI * s;
    const ph = a + 0.3 * Math.sin(a) + 0.15 * Math.sin(2 * a);
    const d = unit([Math.sin(t) * Math.cos(ph), Math.cos(t), Math.sin(t) * Math.sin(ph)]);
    const [r, hollow, glow] = shape(d);
    const q: Vec3 = [c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r];
    // The top a runner walks: never over it, flat on it.
    q[1] = smin(q[1], hi[1], 0.4);
    // The face toward the back a runner pulls up on: nothing past it over the back's slab, and
    // past the box's sides it stands off the slab's end, whose ledge is taken.
    const side = sm((Math.abs(q[2] - (lo[2] + hi[2]) / 2) - (hi[2] - lo[2]) / 2 - 0.35) / 0.7);
    // Under the box the back of the head rounds in toward the jaw, clear of the heart's rim.
    const under = 2.2 * sm((lo[1] - 0.5 - q[1]) / 3);
    q[0] = -smin(-q[0], -lo[0] - 0.6 * side - under, 0.4);
    return [q, hollow, glow];
  };
  const [rings, round] = [32, 44];
  const e = 1e-3;
  grid(o, rings, round, (i, j) => {
    const s = 0.02 + (0.96 * i) / rings;
    const a = (j / round) * TAU;
    const [q, hollow] = at(s, a);
    // The normal from the surface itself: what the box pressed flat is flat.
    const [qs] = at(s + e, a);
    const [qa] = at(s, a + e);
    const [qb] = at(s - e, a);
    const [qc] = at(s, a - e);
    let m = unit(
      cross(
        [qs[0] - qb[0], qs[1] - qb[1], qs[2] - qb[2]],
        [qa[0] - qc[0], qa[1] - qc[1], qa[2] - qc[2]],
      ),
    );
    if (dot(m, [q[0] - c[0], q[1] - c[1], q[2] - c[2]]) < 0) {
      m = [-m[0], -m[1], -m[2]];
    }
    // Bone, worn pale where the box pressed it and on the brow and the cheeks, dark in the hollows.
    const top = sm((q[1] - hi[1] + 0.6) / 0.5);
    const col = blend(blend(bony(q), PLUME_EDGE, 0.25 * top), HOLLOW, 0.85 * hollow * hollow);
    return [q, m, tone(col, 1 - 0.25 * hollow)];
  });
  // The ends of the egg: a cap of a few triangles over each pole's hole.
  for (const [s0, s1] of [
    [0.02, 0],
    [0.98, 1],
  ]) {
    const [tip] = at(s1, 0);
    grid(o, 1, round, (i, j) => {
      const [q] = i ? [tip] : at(s0, (j / round) * TAU);
      return [q, unit([q[0] - c[0], q[1] - c[1], q[2] - c[2]]), bony(q)];
    });
  }
  const open = (10 * Math.PI) / 180;
  const hinge = [-2.4, 1.5];
  for (const f of [-1, 1]) {
    const [U] = axes(f);
    // An ember deep in each socket.
    for (const k of [-1, 1]) {
      ball(
        o,
        local(c, f, 1.2, 5.3, k * 4),
        [1.2, 1.2, 1.2],
        4,
        () => tone(EMBER, 0.75),
        undefined,
        -2,
      );
    }
    // The upper teeth: a row round the front of the mouth, one lobe a tooth.
    const path: Vec3[] = [];
    for (let i = 0; i <= 16; i++) {
      const th = (i / 16 - 0.5) * 2.7;
      path.push(local(c, f, -4.6, 6.6 + 2.6 * Math.cos(th), 4.3 * Math.sin(th)));
    }
    tube(
      o,
      path,
      i => {
        const lobe = Math.abs(Math.sin((i / 2) * Math.PI + Math.PI / 2));
        return [0.6 + 0.45 * lobe, 0.75 + 0.2 * lobe];
      },
      6,
      q => tone(bony(q), 1.12),
      U,
    );
    // The jaw: from the hinge under each ear down to its angle and round to the chin, hanging a
    // little open (turned 10 degrees about its hinges), its lower teeth along its top.
    const jaw = (u: number, g: number, l: number): Vec3 => {
      const [du, dg] = [u - hinge[0], g - hinge[1]];
      const [cu, su] = [Math.cos(open), Math.sin(open)];
      return local(c, f, hinge[0] + du * cu - dg * su, hinge[1] + du * su + dg * cu, l);
    };
    const bar: Vec3[] = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      if (t < 0.22 || t > 0.78) {
        // The ramus, the hinge to the angle.
        const k = t < 0.5 ? t / 0.22 : (1 - t) / 0.22;
        bar.push(jaw(-2.4 - 3.4 * k, 1.5 + 2 * k * k, (t < 0.5 ? -1 : 1) * (3.9 + 0.5 * k)));
      } else {
        // The body, the angle round to the chin.
        const th = ((t - 0.5) / 0.28) * 1.4;
        bar.push(jaw(-5.8 - 0.4 * Math.cos(th), 3.5 + 5 * Math.cos(th), 4.4 * Math.sin(th)));
      }
    }
    tube(
      o,
      bar,
      i => {
        const chin = 1 - Math.abs(i / 18 - 0.5) * 2;
        return [1.05 + 0.25 * chin, 0.75 + 0.15 * clamp(chin * 2)];
      },
      7,
      q => bony(q, 0.92),
      U,
    );
    // The lower teeth, on the jaw's top.
    const lower: Vec3[] = [];
    for (let i = 0; i <= 14; i++) {
      const th = (i / 14 - 0.5) * 2.5;
      lower.push(jaw(-5.1 + 0.4 * (1 - Math.cos(th)), 3.5 + 4.6 * Math.cos(th), 4 * Math.sin(th)));
    }
    tube(
      o,
      lower,
      i => {
        const lobe = Math.abs(Math.cos((i / 2) * Math.PI));
        return [0.45 + 0.3 * lobe, 0.6 + 0.1 * lobe];
      },
      6,
      q => tone(bony(q), 1.08),
      U,
    );
  }
};
