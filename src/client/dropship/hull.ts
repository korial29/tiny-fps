// The dropship's hull: its dark shell from the bay to the nose, the big armour plates over it (what shows between them
// is the panel lines), the raked canopy, the chin's eye and its twin guns.
import { PANE } from '../mesh';
import type { Vec3 } from '../mesh';
import { lathed, paired } from '../caves/ship/kit';
import { piece } from '../emblem/emit';
import { facets } from '../shape/sweep';
import { lerp } from '../shape/vec';
import { HULL } from '../../shared/tactics/dropship/data';
import {
  BELLY,
  BRIGHT,
  CHIN,
  DARK,
  FRAME,
  HIDE,
  IRON,
  PALE,
  PLATE,
  PLATES,
  RIVETS,
  WORN,
} from './data';
import type { Coat, PlateAt } from './data';
import { bar } from './lathe';
import { box, facing, partOf, plateOn, wedge } from './solid';
import type { Quad } from './solid';

type Flat = [x: number, y: number];
/** The right half of station k, from the belly's edge to the roof's. */
const half = (k: number): Flat[] => {
  const [, ...at] = HULL[k];
  return [0, 2, 4, 6, 8].map(i => [at[i], at[i + 1]]);
};
/** A station's outline, round from the belly's right edge. */
const outline = (k: number): Flat[] => {
  const h = half(k);
  return [...h, ...h.map(([x, y]): Flat => [-x, y]).reverse()];
};

/** The hull's rear end: its outline (x, y) and its z. */
export const stern = () => ({ at: outline(0), z: HULL[0][0] });

/** The hull's face `i` between the stations k and k + 1: along it, then up it; 4 is the roof, right to left. */
const faceOf = (k: number, i: number): Quad => {
  const [a, b] = [k, k + 1].map(s => half(s).map(([x, y]): Vec3 => [x, y, HULL[s][0]]));
  const over = (p: Vec3): Vec3 => [-p[0], p[1], p[2]];
  return i === 4 ? [a[4], b[4], over(b[4]), over(a[4])] : [a[i], b[i], b[i + 1], a[i + 1]];
};

/** The shell and its armour in `paint`; its rear end is the stern's (stern.ts). */
export const hull = (out: number[], lod: number, paint: number[]) => {
  // From afar, neither its shoulders' second edge nor the nose's last step.
  const seen = HULL.map((_, k) => k).filter(k => lod || k !== 4);
  const rings = seen.map(k =>
    outline(k)
      .filter((_, i) => lod || (i !== 3 && i !== 6))
      .map(([x, y]): Vec3 => [x, y, HULL[k][0]]),
  );
  const nose = HULL[HULL.length - 1];
  const under = rings[0].length - 1;
  facets(out, [...rings, [[0, 1.6, nose[0] - 0.03]]], (i, k) =>
    // The nose's cap is armour of its own.
    (i > rings.length - 3 ? PLATE : HIDE).map(c => c * (k === under ? 0.6 : 1)),
  );
  const coat: Record<Coat, number[]> = { plate: PLATE, pale: PALE, paint, glass: DARK };
  if (!lod) {
    // From afar: the brow and the nose pale, the glass, the nose's paint.
    const far = PLATES.filter(
      p => (p.coat === 'glass' && p.i > 2) || p.coat === 'paint' || p.i === 4,
    );
    for (const p of far) {
      const q = partOf(faceOf(p.k, p.i), p.u, p.w).map(v => [v[0], v[1] + 0.03, v[2]] as Vec3);
      const n = facing(q as unknown as Quad, [0, 2, q[0][2]]);
      const put = (o: number[]) => piece(o, q, n, coat[p.coat]);
      if (p.i === 4) {
        put(out);
      } else {
        paired(out, put);
      }
    }
    return;
  }
  PLATES.forEach((p, n) => {
    if (p.i === 4) {
      armour(out, p, n, lod, coat);
    } else {
      paired(out, o => armour(o, p, n, lod, coat));
    }
  });
  chin(out, lod);
  if (lod > 2) {
    frames(out);
    belly(out);
  }
};

const belly = (out: number[]) => {
  const { y, plates, keel } = BELLY;
  const under = (x: number, t: number, [a, b]: readonly number[], rgb: readonly number[]) =>
    box(out, [0, y - t / 2, (a + b) / 2], [x, t / 2, (a - b) / 2], rgb, { but: [1], foot: 1 });
  plates.z.forEach((z, k) => under(plates.x, plates.t, z, k % 2 ? FRAME : PLATE));
  under(keel.x, keel.t, keel.z, IRON);
};

const armour = (
  out: number[],
  p: PlateAt,
  n: number,
  lod: number,
  coat: Record<Coat, number[]>,
) => {
  const glass = p.coat === 'glass';
  const parts = lod > 2 ? (p.cut ?? 1) : 1;
  for (let c = 0; c < parts; c++) {
    const at = (t: number) => lerp(p.u[0], p.u[1], t);
    const gap = parts > 1 ? 0.012 : 0;
    const u = [at(c / parts) + (c ? gap : 0), at((c + 1) / parts) - (c + 1 < parts ? gap : 0)];
    const q = partOf(faceOf(p.k, p.i), u, p.w);
    plateOn(out, q, coat[p.coat], {
      from: [0, 2, (q[0][2] + q[1][2]) / 2],
      t: p.t,
      lod,
      seed: 3 * n + 17 * c,
      l: glass ? PANE : -1,
      rivets: glass || p.k > 2 ? 0 : RIVETS,
      wear: glass ? 0 : p.coat === 'paint' ? 1 : 0.75,
    });
  }
};

/** The canopy's bars, between its panes, bolted over the brow. */
const frames = (out: number[]) => {
  const q = faceOf(2, 4);
  const at = partOf(q, [0.05, 0.96], [0.475, 0.525]);
  wedge(out, at, at.map(([x, y, z]): Vec3 => [x, y + 0.09, z - 0.03]) as unknown as Quad, FRAME, {
    bevel: 0.012,
    foot: 1,
  });
  // A wiper to each pane, laid across its foot.
  paired(out, o => {
    const [a, b] = [
      partOf(q, [0.88, 0.89], [0.1, 0.12])[0],
      partOf(q, [0.45, 0.46], [0.2, 0.22])[0],
    ];
    const up = (p: Vec3): Vec3 => [p[0], p[1] + 0.075, p[2] - 0.03];
    bar(o, up(a), up(b), [0.018, 0.012], 4, DARK);
  });
};

const chin = (out: number[], lod: number) => {
  const fine = lod > 2;
  const sides = fine ? 14 : 6;
  box(out, [...CHIN.at], [...CHIN.half], IRON, { bevel: fine ? 0.05 : 0, worn: 1.5 });
  const [x, y, z] = CHIN.eye;
  const r = CHIN.r;
  // The eye: a ball looking ahead and a little down, its glass in a collar.
  const look: Vec3 = [0, -0.17, -0.985];
  const n = fine ? 5 : 2;
  const ball = Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const a = (i / n) * 2.5;
    return [r * Math.sin(a), -r * Math.cos(a)];
  });
  ball[0][0] = 0;
  lathed(out, ball, sides, [x, y, z], look, { rgb: FRAME });
  const rim = ball[ball.length - 1];
  if (fine) {
    const collar = [
      [rim[0], rim[1] - 0.001],
      [rim[0] * 0.95, rim[1] + 0.03],
    ] as const;
    lathed(out, collar, sides, [x, y, z], look, { rgb: BRIGHT });
  }
  lathed(
    out,
    [
      [rim[0] * 0.95, rim[1] + 0.02],
      [0, rim[1] + 0.035],
    ],
    sides,
    [x, y, z],
    look,
    { rgb: DARK, l: PANE },
  );
  paired(out, o => {
    const { gun } = CHIN;
    const [a, b] = gun.z;
    const at = (d: number): Vec3 => [gun.x, gun.y, d];
    bar(o, at(a), at(b), [gun.r, gun.r], fine ? 8 : 5, DARK, fine);
    if (fine) {
      // The barrel's jacket and its muzzle brake.
      bar(o, at(a), at(a - 0.42), [0.085, 0.08], 8, IRON, true);
      bar(
        o,
        at(b + 0.2),
        at(b + 0.02),
        [0.075, 0.075],
        8,
        FRAME.map(c => c * WORN.edge),
        true,
      );
      box(o, [gun.x, gun.y + 0.02, a + 0.02], [0.11, 0.12, 0.13], FRAME, { bevel: 0.025 });
    }
  });
};
