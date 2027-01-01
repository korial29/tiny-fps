// The Jarl's head (data/head.ts): his war mask (mask.ts), which comes off whole; the scarred face under it, the
// Krigare's own (hunter/model/bare.ts) at his size, one eye blind; his dreadlocks and his beard.
import { GILT, STRIDE, add, cross, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { kit } from '../classes/kit';
import { ease } from '../shape/ease';
import { tube } from '../shape/sweep';
import {
  BEARD,
  BLIND,
  FACE_CUTS,
  GLARE,
  HEAD_AT,
  HEAD_CHIN,
  HEAD_K,
  JAW,
  LOCK,
  LOCKS,
  SWEPT,
  PAINT,
  SCOWL,
} from './data/head';
import { BLOOD, BRONZE, LEATHER, SCAR, STRAP } from './data/paint';
import { OWN_JAWS } from './data/teeth';
import { wayOut } from './field';
import type { Hold, Tailor } from './skin';
import { clad } from './hull';
import { maskPart } from './mask';
import { rows } from './teeth';
import { dice } from './wrap';

/** Moves the vertices `o` from the head's space onto him. */
const seat = (o: number[]) => {
  for (let i = 0; i < o.length; i += STRIDE) {
    for (let c = 0; c < 3; c++) {
      o[i + c] += HEAD_AT[c];
    }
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
  const spikes = kit.hunter.bareSpikes(lod ? 1 : 0);
  const on = (name: string) => {
    const v = [...parts[name]];
    if (name === 'Bare crown') {
      // No spikes on his: nothing there may read as a horn (the user, 2027-01-01).
      v.splice(spikes[0], spikes[1] - spikes[0]);
    }
    for (let i = 0; i < v.length; i += STRIDE) {
      const y = (v[i + 1] - HEAD_CHIN) * HEAD_K;
      const ahead = ease((0.02 - v[i + 2]) / 0.1);
      v[i] *= HEAD_K * (1 + JAW.wide * swell(y, JAW));
      v[i + 1] = y;
      v[i + 2] = v[i + 2] * HEAD_K - SCOWL.out * swell(y, SCOWL) * ahead;
      // The pole of the scalp has no normal of its own.
      if (!v[i + 3] && !v[i + 4] && !v[i + 5]) {
        v[i + 4] = 1;
      }
    }
    return v;
  };
  const [hide, crown, eyes] = ['Bare skull', 'Bare crown', 'Bare eyes'].map(on);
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
  const o = [...hide, ...crown, ...eyes];
  // Teeth of his own, whole rows: the Krigare's are a few pegs. The same near and close (draw.ts).
  rows(o, OWN_JAWS, lod ? 3 : 0);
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
        ahead(x + k * s, y) - (s ? 0.003 : 0.0055),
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
  aft = 0,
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
        0.12 * (dice(i * 13 + k) - 0.5) + aft * (12 / n),
      ]),
    );
    let p = add(path[k - 1], d.map(v => v * step) as Vec3);
    // Over his shoulders' plates and the power unit, not through them.
    for (let e = 0; e < 3; e++) {
      const h = clad(...p) - LOCK.off;
      if (h < 0) {
        p = add(p, wayOut(clad, p, 0.02).map(v => -v * h) as Vec3);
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
  // Rings of metal, one or two each.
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
      strand(
        t,
        root,
        d,
        long * (0.92 + 0.16 * dice(i)),
        i++,
        lod,
        LOCK.r,
        0,
        s < 0 ? SWEPT * ease((2.3 - a) / 0.9) : 0,
      );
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
