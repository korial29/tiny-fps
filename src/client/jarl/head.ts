// The Jarl's head (data/head.ts): his horned war mask, which comes off whole; the scarred face under it, the
// Krigare's own (hunter/model/bare.ts) at his size, one eye blind; his dreadlocks and his beard.
import { FORGED, GILT, STRIDE, add, cross, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { kit } from '../classes/kit';
import { ease } from '../shape/ease';
import { tube } from '../shape/sweep';
import { body } from './body';
import {
  BEARD,
  BLIND,
  FACE_CUTS,
  GAZE,
  GLARE,
  HEAD_AT,
  HEAD_CHIN,
  HEAD_K,
  HORN,
  HORNS,
  JAW,
  LOCK,
  LOCKS,
  MASK,
  MASK_HOLES,
  MASK_ROOM,
  MASK_TEETH,
  PAINT,
  SCOWL,
  SPIKES,
} from './data/head';
import { BLOOD, BONE, BRONZE, EDGE, IRON, LEATHER, SCAR, STRAP } from './data/paint';
import { carve, mass, net, wayOut } from './field';
import type { Field } from './field';
import type { Hold, Tailor } from './skin';
import { curve, horn } from './trophies';
import { dice } from './wrap';

/** The glow's layer: its colour as it is, whatever the light. */
const GLOW = -2;
const BLUE: Vec3 = [0.12, 0.55, 1];

const iron = mass(MASK);
const holes = mass(MASK_HOLES.map(h => ({ ...h, k: 0.001 })));
const inside = mass(MASK_ROOM);
const faceplate: Field = (px, y, z) => {
  const x = Math.abs(px);
  return carve(carve(iron(x, y, z), holes(x, y, z), 0.005), inside(x, y, z), 0.004);
};

/** Moves the vertices `o` from the head's space onto him. */
const seat = (o: number[]) => {
  for (let i = 0; i < o.length; i += STRIDE) {
    for (let c = 0; c < 3; c++) {
      o[i + c] += HEAD_AT[c];
    }
  }
  return o;
};

const forged = new Map<number, number[]>();
/** The mask alone, in the head's space: made once a level, not to be written over. */
export const maskPart = (lod: number): number[] => {
  let o = forged.get(lod);
  if (o) {
    return o;
  }
  forged.set(lod, (o = []));
  const m = net(
    faceplate,
    [0, -0.08, -0.25],
    [0.17, 0.42, 0.21],
    lod > 2 ? 0.0085 : lod ? 0.0135 : 0.028,
  );
  const tints = m.p.map((p, i) => {
    const [x, y, z] = [Math.abs(p[0]), p[1], p[2]];
    const n = m.n[i];
    const deep = Math.min(inside(x, y, z), holes(x, y, z));
    if (deep < 0.005) {
      return [...mix(STRAP, [0.01, 0.01, 0.01], 0.6), -1];
    }
    // Edges worn bright where it is bent the most, a red hand's width of paint over the eyes, bronze on the crest.
    const bump =
      (faceplate(p[0] - n[0] * 0.012, y - n[1] * 0.012, z - n[2] * 0.012) + 0.012) / 0.012;
    if (y > 0.24 && x < 0.017 && y > 0.29 - 0.3 * (z + 0.18)) {
      return [...BRONZE, GILT];
    }
    const red =
      ease((0.02 - Math.abs(y - 0.165 - 0.35 * x)) / 0.02) * ease((dice(i >> 1, 4) + 0.4) / 0.6);
    return [...mix(mix(IRON, EDGE, 0.75 * ease(bump * 1.6)), BLOOD, 0.8 * red), FORGED];
  });
  for (const i of m.t) {
    const [r, g, b, l] = tints[i];
    o.push(...m.p[i], ...m.n[i], r, g, l, b);
  }
  const sides = lod > 2 ? 8 : 5;
  for (const s of [1, -1]) {
    const [a, b, w] = GAZE;
    tube(
      o,
      [0, 0.2, 0.8, 1].map((t): Vec3 => [
        s * (a[0] + (b[0] - a[0]) * t),
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
      ]),
      i => [i % 3 ? w : 0.001],
      sides,
      (_, i) => mix(BLUE, [0.75, 0.95, 1], i % 3 ? 0.35 : 0),
      [0, 1, 0],
      false,
      GLOW,
    );
    for (const [x, y0, y1, r] of lod ? MASK_TEETH : []) {
      const z = -0.196 + 0.7 * x;
      tube(
        o,
        [0, 0.5, 1].map((t): Vec3 => [
          s * x,
          y0 + (y1 - y0) * t,
          z - 0.006 * Math.sin(Math.PI * t),
        ]),
        i => [[r, r * 0.8, 0.0006][i]],
        sides,
        (_, i) => mix(BONE, [0.8, 0.74, 0.6], i / 2),
        [0, 0, 1],
      );
    }
    // The horns, clasped in bronze; his left one is a stump, splintered pale.
    const n = lod > 2 ? 16 : lod ? 10 : 6;
    const whole = curve(
      HORNS.map(([x, y, z]): Vec3 => [s * x, y, z]),
      n,
    );
    const path = s > 0 ? whole : whole.slice(0, Math.ceil(n * HORN.broken) + 1);
    horn(o, path, HORN.r, lod, s > 0 ? 0.0006 : 0.012, s > 0 ? BONE : [0.8, 0.73, 0.58]);
    const [p, q] = [whole[0], whole[1]];
    const d = unit(sub(q, p));
    tube(
      o,
      [-0.012, -0.008, 0.026, 0.03].map(t => add(p, d.map(v => v * t) as Vec3)),
      i => [HORN.r + (i % 3 ? 0.009 : -0.003)],
      lod > 2 ? 12 : 7,
      () => BRONZE,
      [0, 1, 0],
      false,
      GILT,
    );
  }
  return o;
};
/** The mask on his face. */
export const mask = (t: Tailor, lod: number) => t.solid(seat([...maskPart(lod)]), J.HEAD);

/** How much of a swelling there is at the height `y`: all of it at `at`, none `reach` away. */
const swell = (y: number, { at, reach }: { at: number; reach: number }) =>
  ease(1 - Math.abs(y - at) / reach);

/** His face: the Krigare's, at his size, painted and scarred. */
export const face = (t: Tailor, lod: number) => {
  const parts = kit.hunter.bareHead(lod ? 1 : 0);
  const on = (name: string) => {
    const v = [...parts[name]];
    for (let i = 0; i < v.length; i += STRIDE) {
      const y = (v[i + 1] - HEAD_CHIN) * HEAD_K;
      const ahead = ease((0.02 - v[i + 2]) / 0.1);
      v[i] *= HEAD_K * (1 + JAW.wide * swell(y, JAW));
      v[i + 1] = y + (name === 'Bare crown' ? SPIKES.longer * Math.max(0, y - SPIKES.from) : 0);
      v[i + 2] = v[i + 2] * HEAD_K - SCOWL.out * swell(y, SCOWL) * ahead;
      // The pole of the scalp has no normal of its own.
      if (!v[i + 3] && !v[i + 4] && !v[i + 5]) {
        v[i + 4] = 1;
      }
    }
    return v;
  };
  const [hide, crown, eyes, fangs] = ['Bare skull', 'Bare crown', 'Bare eyes', 'Bare fangs'].map(
    on,
  );
  // The paint runs over the brow, which comes with the crown.
  for (const v of [hide, crown]) {
    for (let i = 0; i < v.length; i += STRIDE) {
      const [x, y, z] = [Math.abs(v[i]), v[i + 1], v[i + 2]];
      const band = Math.min(y - PAINT[0] - 0.25 * x, PAINT[1] - y) / 0.012;
      const k = 0.7 * ease(band) * ease((-0.02 - z) / 0.04);
      [v[i + 6], v[i + 7], v[i + 9]] = mix([v[i + 6], v[i + 7], v[i + 9]], BLOOD, k);
    }
  }
  for (let i = 0; i < eyes.length; i += STRIDE) {
    if (eyes[i] < 0) {
      [eyes[i + 6], eyes[i + 7], eyes[i + 8], eyes[i + 9]] = [BLIND[0], BLIND[1], -1, BLIND[2]];
    } else {
      for (const c of [6, 7, 9]) {
        eyes[i + c] = Math.min(1, eyes[i + c] * GLARE);
      }
    }
  }
  const o = [...hide, ...crown, ...eyes, ...fangs];
  if (lod) {
    scars(o, [...hide, ...crown]);
  }
  t.solid(seat(o), J.HEAD);
};

/** The scars over the face `v` (STRIDE each), laid on it from ahead. */
const scars = (o: number[], v: number[]) => {
  /** The face's nearest point ahead at (x, y). */
  const ahead = (x: number, y: number): number => {
    let z = 0;
    for (let i = 0; i < v.length; i += 3 * STRIDE) {
      const [a, b, c] = [i, i + STRIDE, i + 2 * STRIDE];
      const area = (v[b] - v[a]) * (v[c + 1] - v[a + 1]) - (v[c] - v[a]) * (v[b + 1] - v[a + 1]);
      const s = ((x - v[a]) * (v[c + 1] - v[a + 1]) - (v[c] - v[a]) * (y - v[a + 1])) / area;
      const t = ((v[b] - v[a]) * (y - v[a + 1]) - (x - v[a]) * (v[b + 1] - v[a + 1])) / area;
      if (s >= 0 && t >= 0 && s + t <= 1) {
        z = Math.min(z, v[a + 2] + s * (v[b + 2] - v[a + 2]) + t * (v[c + 2] - v[a + 2]));
      }
    }
    return z;
  };
  for (const [knots, w] of FACE_CUTS) {
    const path = knots.flatMap((p, i) => {
      const q = knots[i + 1];
      return q
        ? [0, 0.2, 0.4, 0.6, 0.8].map(t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])
        : [p];
    });
    const n = path.length - 1;
    const rows = path.map(([x, y], i) => {
      const k = (w / 2) * Math.sin(Math.PI * Math.min(0.95, Math.max(0.05, i / n)));
      return [-1, 0, 1].map((s): Vec3 => [
        x + k * s,
        y,
        ahead(x + k * s, y) - (s ? 0.002 : 0.0045),
      ]);
    });
    for (let i = 0; i < n; i++) {
      for (const s of [0, 1]) {
        const [a, b, c, d] = [rows[i][s], rows[i][s + 1], rows[i + 1][s + 1], rows[i + 1][s]];
        let m = unit(cross(sub(b, a), sub(d, a)));
        const turned = m[2] > 0;
        m = turned ? (m.map(x => -x) as Vec3) : m;
        for (const p of turned ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) {
          o.push(...p, ...m, SCAR[0], SCAR[1], -1, SCAR[2]);
        }
      }
    }
  }
};

/** One dreadlock from `root` out along `way`, `long`: it falls and lies on him. */
const strand = (
  t: Tailor,
  root: Vec3,
  way: Vec3,
  long: number,
  i: number,
  lod: number,
  r: number[],
  free = 0,
) => {
  const n = lod > 2 ? 12 : lod ? 7 : 4;
  const step = long / n;
  const path = [root];
  let d = unit(add(way, [0, 0.35 - free, 0]));
  for (let k = 1; k <= n; k++) {
    d = unit(
      add(d, [
        0.12 * (dice(i * 17 + k) - 0.5),
        -0.9 * (12 / n) * 0.55,
        0.12 * (dice(i * 13 + k) - 0.5),
      ]),
    );
    let p = add(path[k - 1], d.map(v => v * step) as Vec3);
    // Over his shoulders and the pelt, not through them.
    for (let e = 0; e < 3; e++) {
      const h = body(...p) - LOCK.off;
      if (h < 0) {
        p = add(p, wayOut(body, p, 0.02).map(v => -v * h) as Vec3);
      }
    }
    d = unit(sub(p, path[k - 1]));
    path.push(p);
  }
  const o: number[] = [];
  const thick = (k: number) =>
    (r[0] + ((r[1] - r[0]) * k) / n) * (k === n ? 0.25 : 1) * (1 + 0.08 * (k % 2));
  tube(
    o, path, k => [thick(k)], lod > 2 ? 7 : lod ? 5 : 3,
    (_, k) => mix(LEATHER, STRAP, (i % 3) / 2 + 0.3 * (k % 2)), [0, 0, 1],
  ); // prettier-ignore
  // Bronze rings, one or two each.
  for (const at of lod ? [n >> 1, n - 2].slice(i % 2) : []) {
    const [a, b] = [path[at], path[at + 1]];
    const e = unit(sub(b, a));
    tube(
      o,
      [0, 0.004, 0.026, 0.03].map(v => add(a, e.map(c => c * v) as Vec3)),
      k => [thick(at) + (k % 3 ? 0.006 : -0.002)],
      lod > 2 ? 7 : 5,
      () => BRONZE,
      [0, 0, 1],
      false,
      GILT,
    );
  }
  // With his head at the root, with his chest from where they lie.
  t.cloth(o, (p): Hold => [J.HEAD, J.CHEST, ease((root[1] - 0.02 - p[1]) / 0.32)]);
};

/** His dreadlocks, over his shoulders and down his back, and his beard's under the chin. */
export const locks = (t: Tailor, lod: number) => {
  let i = 0;
  for (const s of [1, -1]) {
    for (const [a, y, long] of LOCKS) {
      const d: Vec3 = [s * Math.sin(a), 0, -Math.cos(a)];
      const open = Math.sqrt(1 - Math.max(0, (y - LOCK.brow) / LOCK.top) ** 2);
      const root = add(HEAD_AT, [d[0] * LOCK.round[0] * open, y, d[2] * LOCK.round[1] * open]);
      strand(t, root, d, long * (0.92 + 0.16 * dice(i)), i++, lod, LOCK.r);
    }
    for (const [x, z, long] of BEARD) {
      if (x || s > 0) {
        strand(
          t,
          add(HEAD_AT, [s * x, 0.012, z]),
          [s * 0.2, -0.5, -0.5],
          long,
          i++,
          lod,
          [0.019, 0.01],
          1,
        );
      }
    }
  }
};
