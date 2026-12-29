// The dropship's four lift pods: an armoured duct with the team's rim, its hub on vanes, and the engine slung under it.
// All of a pod tilts about its pivot, which the yoke holds (arms.ts). The blades turn: blades() builds one fan's, in its
// own frame, for whoever draws it to spin.
import { place } from '../mesh';
import type { Vec3 } from '../mesh';
import { about } from '../caves/ship/kit';
import { piece } from '../emblem/emit';
import { mirrorX } from '../shape/mirror';
import { BLADES, POD_H, POD_IN, POD_TILT, POD_Y, PODS } from '../../shared/tactics/dropship/data';
import { ARM, BRIGHT, BURNT, DARK, DUCT, ENGINE, FRAME, HIDE, IRON, PALE, PLATE } from './data';
import { bar, cut } from './lathe';
import type { Axes } from './parts';
import { box, plateOn, wedge } from './solid';
import type { Quad } from './solid';

/** How far up its axis a pod's pivot and its rotor's middle are from its own. */
export const PIVOT = POD_H * 0.05;
export const PIVOT_Y = POD_Y + PIVOT * Math.cos(POD_TILT);

/** Each pod's centre and axes (right, the duct's axis tilted forward, its back), mirrored in x. */
export const podFrames = (): { c: Vec3; axes: Axes }[] =>
  PODS.flatMap(([x, z]) =>
    [-1, 1].map(side => ({
      c: [side * x, POD_Y, z] as Vec3,
      axes: [
        [1, 0, 0],
        [0, Math.cos(POD_TILT), -Math.sin(POD_TILT)],
        [0, Math.sin(POD_TILT), Math.cos(POD_TILT)],
      ] as Axes,
    })),
  );

/** The right pod, about its middle, to each of the four places: into `all`, or each to its own of `each`. */
export const placed = (all: number[], right: number[], each?: number[][]) => {
  const left = mirrorX(right);
  podFrames().forEach(({ c }, i) => {
    const out = each?.[i] ?? all;
    for (const v of about(c[0] > 0 ? right : left, [-c[0], -c[1], -c[2]])) {
      out.push(v);
    }
  });
};

/** The four pods, their rims in `paint`; each goes to its own of `each`, when given: it is what tilts. */
export const pods = (all: number[], lod: number, paint: number[], each?: number[][]) => {
  const [{ axes }] = podFrames();
  const right: number[] = [];
  const own: number[] = [];
  duct(own, lod, paint);
  const back = axes[2].map(v => -v) as Vec3;
  place(right, own, [0, 0, 0], [axes[0], axes[1], back], [0, 0, 0], 1);
  if (lod) {
    engine(right, lod);
  }
  if (lod > 2) {
    // The boss the pivot's shaft turns in.
    const [x, y] = [ARM.pivot.x[1], PIVOT_Y - POD_Y];
    bar(right, [-1.05, y, 0], [-x, y, 0], [0.24, 0.2], 10, FRAME, true);
  }
  placed(all, right, each);
};

/** A small box's faces on x: too thin to be seen. */
const ENDS = [3, 5];
const UP: Vec3 = [0, 1, 0];
const O: Vec3 = [0, 0, 0];

/** The point `d` out from the duct's axis at the turn `a`, `x` along the circle there, `y` up. */
export const at = (a: number, d: number, x: number, y: number): Vec3 => [
  d * Math.cos(a) - x * Math.sin(a),
  y,
  d * Math.sin(a) + x * Math.cos(a),
];
/** A face looking out from the axis: `w` half its width, between two heights. */
export const outward = (a: number, d: number, w: number, [y0, y1]: readonly number[]): Quad => [
  at(a, d, -w, y0),
  at(a, d, w, y0),
  at(a, d, w, y1),
  at(a, d, -w, y1),
];

/** The duct in its own frame, its axis up. */
const duct = (o: number[], lod: number, paint: number[]) => {
  const { wall, rim, plates, hub, vanes } = DUCT;
  const [r, inner] = [wall[1][0], wall[0][0]];
  const ringed = (
    profile: readonly (readonly [number, number])[],
    n: number,
    rgb: (k: number) => readonly number[],
  ) => cut(o, profile, n, O, UP, rgb);
  const top = rim[rim.length - 1][1];
  if (!lod) {
    // Its wall, its rim, its well: one colour each.
    const far = [
      [r, wall[1][1]],
      [r + 0.04, top - 0.12],
      [inner, top],
      [inner, top - 0.02],
      [0, top - 0.02],
    ] as const;
    ringed(far.slice(0, 3), 6, k => (k ? paint : FRAME));
    ringed(far.slice(3), 6, () => DARK);
    return;
  }
  const fine = lod > 2;
  const n = fine ? 20 : 10;
  ringed(fine ? wall : wall.slice(1), n, k => (k || !fine ? FRAME : IRON));
  ringed(fine ? rim : rim.slice(1), n, k =>
    paint.map(c => c * (fine ? [0.6, 1, 1, 0.92] : [1, 1, 0.92])[k]),
  );
  ringed(
    [
      [inner, top],
      [inner, wall[0][1]],
    ],
    n,
    () => HIDE,
  );
  for (let k = 0; k < plates.n; k++) {
    const a = ((k + 0.5) * 2 * Math.PI) / plates.n;
    const rgb = k % 3 ? PLATE : PALE;
    if (!fine) {
      const q = outward(a, r + 0.03, plates.half, plates.h);
      piece(o, [...q], [Math.cos(a), 0, Math.sin(a)], rgb);
      continue;
    }
    plateOn(o, outward(a, r, plates.half, plates.h), rgb, {
      from: O,
      t: 0.06,
      lod,
      seed: 101 + k,
      wear: 0.8,
      rivets: 0.45,
    });
  }
  const [h0, h1] = hub.h;
  bar(o, [0, h0, 0], [0, h1, 0], [hub.r * 0.8, hub.r], fine ? 12 : 6, FRAME, fine);
  for (let k = 0; k < vanes.n; k++) {
    // From the hub to the duct.
    const a = (k * 2 * Math.PI) / vanes.n + 0.5;
    const [p, q]: Quad[] = [0.15, inner + 0.01].map(d => outward(a, d, vanes.w, vanes.h));
    wedge(o, p, q, FRAME, { but: [0, 1] });
  }
  if (!fine) {
    return;
  }
  // The rim's clamps, a hoop round its foot.
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    const [p, q] = [outward(a, 1.12, 0.05, [-0.36, 0.38]), outward(a, 1.215, 0.045, [-0.28, 0.29])];
    wedge(o, p, q, k % 2 ? IRON : FRAME, { but: [0] });
  }
  ringed(
    [
      [r + 0.01, -0.41],
      [r + 0.03, -0.37],
    ],
    n,
    () => BRIGHT,
  );
};

/** The engine on the ship's axes, about the pod's middle: its body, its intake ahead, its burnt nozzle aft. */
const engine = (o: number[], lod: number) => {
  const { x, y, z, nozzle } = ENGINE;
  const fine = lod > 2;
  const [cy, hy] = [(y[0] + y[1]) / 2, (y[1] - y[0]) / 2];
  const [cz, hz] = [(z[0] + z[1]) / 2, (z[1] - z[0]) / 2];
  box(o, [0, cy, cz], [x, hy, hz], PLATE, {
    bevel: fine ? 0.085 : 0,
    worn: 1.08,
    but: [1],
  });
  // Up to the duct.
  box(o, [0, -0.36, 0], [0.17, 0.12, 0.34], IRON, { but: [0, 1] });
  box(o, [0, cy + 0.01, z[0]], [x - 0.1, hy - 0.1, 0.02], DARK, { foot: 1, but: ENDS });
  const [a, b] = nozzle.z;
  const [r0, r1] = nozzle.r;
  const l = b - a;
  const mouth: Vec3 = [0, nozzle.y, a];
  const axis: Vec3 = [0, 0, 1];
  if (!fine) {
    const plain = [
      [r0, 0],
      [r1, l],
      [0, l],
    ] as const;
    cut(o, plain, 6, mouth, axis, k => (k ? DARK : BURNT));
    return;
  }
  const flared = [
    [r0 + 0.03, 0],
    [r0, l * 0.4],
    [r1, l],
    [r1 - 0.035, l],
    [r0 - 0.04, l * 0.3],
    [0, l * 0.3],
  ] as const;
  cut(o, flared, 10, mouth, axis, k => [IRON, BURNT, BRIGHT, DARK, DARK][k]);
  // Slats in its mouth; an access plate a side; straps round it; its pipes up to the duct.
  for (const d of [-0.05, 0.06]) {
    box(o, [0, cy + d, z[0] - 0.02], [x - 0.1, 0.012, 0.015], PALE, { foot: 1, but: ENDS });
  }
  for (const s of [-1, 1]) {
    const q: Quad = [
      [s * x, y[0] + 0.12, -0.3],
      [s * x, y[0] + 0.12, 0.32],
      [s * x, y[1] - 0.12, 0.32],
      [s * x, y[1] - 0.12, -0.3],
    ];
    plateOn(o, q, PALE, { from: [0, cy, 0], t: 0.025, lod, seed: 120 + s, wear: 1, rivets: 0.2 });
  }
  for (const d of [-0.44, 0.46]) {
    box(o, [0, cy, d], [x + 0.022, hy + 0.02, 0.035], IRON);
  }
  for (const s of [-1, 1]) {
    bar(
      o,
      [s * 0.26, y[1] - 0.1, 0.25],
      [s * 0.5, -0.24, 0.74],
      [0.035, 0.035],
      5,
      s > 0 ? BURNT : IRON,
    );
  }
};

/**
 * One fan's blades in its own frame (its axis +y, at the duct's middle): broad at their tips, twisted along their
 * length, over a spinner seen close.
 */
export const blades = (lod = 2): number[] => {
  const out: number[] = [];
  const r = [0.2, POD_IN - 0.02];
  for (let k = 0; k < BLADES; k++) {
    const a = (k * 2 * Math.PI) / BLADES;
    /** Its section at `d` out: `w` half its chord, pitched by `p`, `t` half as thick. */
    const end = (d: number, w: number, p: number, t: number): Quad => {
      const [c, s] = [Math.cos(p), Math.sin(p)];
      const put = (x: number, y: number) => at(a, d, x * c - y * s, x * s + y * c);
      return [put(-w, -t), put(w, -t * 0.4), put(w, t * 0.4), put(-w, t)];
    };
    wedge(out, end(r[0], 0.1, 0.75, 0.022), end(r[1], 0.16, 0.3, 0.012), IRON, {
      foot: 1,
      but: [0, 1],
    });
    if (lod > 2) {
      // Its tip painted, to be seen as it turns.
      const [p, q] = [end(r[1] - 0.12, 0.158, 0.36, 0.017), end(r[1] - 0.03, 0.163, 0.31, 0.016)];
      wedge(out, p, q, PALE, { foot: 1, but: [0, 1] });
    }
  }
  if (lod > 2) {
    const spinner = [
      [0.235, -0.02],
      [0.22, 0.12],
      [0.12, 0.22],
      [0, 0.25],
    ] as const;
    cut(out, spinner, 9, O, UP, k => (k ? FRAME : IRON));
  }
  return out;
};
