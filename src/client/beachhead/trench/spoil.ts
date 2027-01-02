// The turned earth thrown up along the trenches (the user, 2026-12-22; the main session: earth colours,
// irregular rounded spoil, no green, no steps): one surface over the banks' boxes, on the sand's own layer so
// that the shader grains it, clods and stones lying on it.
import { hash } from '../../../shared/maths/hash';
import { fbm, noise } from '../../../shared/maths/noise';
import { SAND } from '../../landfall/data';
import { cross, sub, unit, type Vec3 } from '../../mesh';
import { ease } from '../../shape/ease';
import { quad } from '../../shape/emit';
import { rock } from '../../jungle/rocks';
import { blend } from '../../shape/vec';
import { CLODS, SPOIL } from './data';
import { cut, offFloor, spoilAt, type P } from './field';
import { bed } from './mud';
import type { Steps } from '../../render/detail/steps';

/** A corner of the banks: its place, its normal, how much of a bank it is and how far from the wall. */
interface Node {
  p: Vec3;
  n: Vec3;
  share: number;
  d: number;
}
const nameOf = (p: P) => `${p[0].toFixed(4)} ${p[1].toFixed(4)}`;

/** The earth's colour at (x, z), `share` of a bank and `d` m from the wall: damp by the wall and in the hollows, dry on the crests and the edge. */
export const earth = (x: number, z: number, share: number, d: number): number[] => {
  const n = fbm(x / 1.4 + 70, z / 1.4 + 70, 331, 3);
  const wide = noise(x / 5 + 20, z / 5 + 20, 337);
  const dry = ease(0.35 + 1.5 * (n - 0.5) + 0.9 * (wide - 0.5) + 0.5 * ease((d - 0.5) / 1.6));
  const c = blend(SPOIL.fresh, SPOIL.dug, ease(2 * dry));
  return blend(blend(c, SPOIL.dry, ease(2 * dry - 1)), SPOIL.edge, 1 - ease((share - 0.1) * 1.7));
};

/**
 * The banks and the floors' earth, at every distance. They cast nothing: no bank is as steep as the sun is high,
 * and the walls' own shapes (revet.ts) cast for what stands over the floors; `edge` is told each piece of the
 * floors' outline.
 */
export const spoil = (o: Steps, edge: (a: P, b: P) => void) => {
  const made = new Map<string, Node>();
  const T: string[] = [];
  const vert = (p: P): string => {
    const k = nameOf(p);
    if (!made.has(k)) {
      const [y, share] = spoilAt(p[0], p[1]);
      made.set(k, { p: [p[0], y, p[1]], n: [0, 0, 0], share, d: offFloor(p[0], p[1]) });
    }
    return k;
  };
  cut(
    t => {
      const ks = t.map(vert);
      const [a, b, c] = ks.map(k => made.get(k)!);
      if (a.share + b.share + c.share === 0) {
        return;
      }
      // From above the triangles go round from x to z: their faces look down unless turned.
      const f = cross(sub(c.p, a.p), sub(b.p, a.p));
      for (const v of [a, b, c]) {
        f.forEach((q, i) => (v.n[i] += q));
      }
      T.push(ks[0], ks[2], ks[1]);
    },
    bed(o),
    edge,
  );
  let { bare } = o.at(0, 0);
  T.forEach((k, i) => {
    const { p, n, share, d } = made.get(k)!;
    if (i % 3 === 0) {
      ({ bare } = o.at(p[0], p[2]));
    }
    const [r, g, b] = earth(p[0], p[2], share, d);
    bare.push(...p, ...unit(n), r, g, SAND, b);
  });
};

/** Clods and stones on the banks, none by the wall's edge nor where the bank ends. */
export const clods = (o: Steps) => {
  const { each, empty, r } = CLODS;
  for (let i = 0; i < 56 / each; i++) {
    for (let j = 0; j < 116 / each; j++) {
      const h = (k: number) => hash(i, j, 340 + k);
      const [x, z] = [104 + (i + h(1)) * each, 2 + (j + h(2)) * each];
      const d = h(0) < empty ? 0 : offFloor(x, z);
      if (d < 0.35 || d > 3.6) {
        continue;
      }
      const [y, share] = spoilAt(x, z);
      if (share < 0.25) {
        continue;
      }
      const { near, far } = o.at(x, z);
      const R = r[0] + (r[1] - r[0]) * h(3) * h(4);
      if (h(5) < 0.07) {
        rock(near, () => y, [x, z, 1.2 * R, 1.1 * R, 900 + i * 131 + j], 1);
        heap(far, [x, y, z], 1.2 * R, h(6), STONE);
      } else {
        const rgb = blend(SPOIL.dug, SPOIL.dry, h(7));
        clod(near, [x, y, z], R, h(6), rgb);
        if (R > CLODS.far) {
          heap(far, [x, y, z], R, h(6), rgb);
        }
      }
    }
  }
};

/** The bare rock's tone from afar, among the clods. */
const STONE = [0.3, 0.28, 0.25];
/** A clod or a stone past LEVEL.reach: five sides up to a point. */
const heap = (o: number[], [x, y, z]: Vec3, r: number, turned: number, rgb: number[]) => {
  const at = (k: number): Vec3 => {
    const a = ((k % 5) / 5 + turned) * 2 * Math.PI;
    return [x + 0.95 * r * Math.cos(a), y - 0.03, z + 0.95 * r * Math.sin(a)];
  };
  const top: Vec3 = [x + 0.1 * r, y + 0.72 * r, z];
  for (let k = 0; k < 5; k++) {
    const [a, b] = [at(k + 1), at(k)];
    const n = unit(cross(sub(b, a), sub(top, a)));
    for (const p of [a, b, top]) {
      o.push(...p, ...n, rgb[0], rgb[1], SAND, rgb[2]);
    }
  }
};

/** A clod of earth: a low lump of five sides, `turned` its turn. */
const clod = (o: number[], [x, y, z]: Vec3, r: number, turned: number, rgb: number[]) => {
  const at = (k: number, R: number, up: number): Vec3 => {
    const a = ((k % 5) / 5 + turned) * 2 * Math.PI;
    const w = R * (0.75 + 0.5 * hash(k % 5, Math.floor(turned * 997), 351));
    return [x + w * Math.cos(a), y + up, z + w * Math.sin(a)];
  };
  const top: Vec3 = [x + 0.2 * r, y + 0.75 * r, z];
  for (let k = 0; k < 5; k++) {
    const [a, b, c, d] = [
      at(k, r, -0.05),
      at(k + 1, r, -0.05),
      at(k + 1, 0.7 * r, 0.5 * r),
      at(k, 0.7 * r, 0.5 * r),
    ];
    for (const q of [
      [a, b, c, d],
      [d, c, top],
    ]) {
      const m = q.reduce((s, p) => [s[0] + p[0] / q.length, 0, s[2] + p[2] / q.length], [0, 0, 0]);
      const n = unit([m[0] - x, q.length === 4 ? 0.5 * r : 1.2 * r, m[2] - z]);
      const put = (p: Vec3) => o.push(...p, ...n, rgb[0], rgb[1], SAND, rgb[2]);
      if (q.length === 4) {
        quad(
          q,
          () => n,
          i => put(q[i]),
        );
      } else {
        const up = cross(sub(q[1], q[0]), sub(q[2], q[0]));
        (up[1] > 0 ? q : [q[0], q[2], q[1]]).forEach(put);
      }
    }
  }
};
