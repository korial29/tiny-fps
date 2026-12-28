// The caves' small stones: dripstone up and down, columns, rubble.
import type { Vec3 } from '../../mesh';
import { add, chip, lump, rocky, turned } from './shapes';
import type { Ring } from './shapes';
import type { Spot } from './spot';

/** A dripstone from `s`, down (`way` -1) or up (1), `len` long: its foot flares in the rock, it swells at each old drip. */
export const drip = (s: Spot, way: 1 | -1, len: number, r: number) => {
  const n = len > 0.8 ? 7 : len > 0.35 ? 5 : 3;
  const [bx, bz] = [(s.r(1) - 0.5) * 0.14 * len, (s.r(2) - 0.5) * 0.14 * len];
  const rings = Array.from({ length: n + 1 }, (_, i): Ring => {
    const t = i / n;
    const swell = 1 + 0.16 * Math.sin(i * 2.3 + s.r(3) * 6);
    return [
      [s.p[0] + bx * t * t, s.p[1] + way * (t * len - (i ? 0 : 0.2)), s.p[2] + bz * t * t],
      i === n ? 0 : r * (i ? 1 : 1.7) * (1 - t) ** (way < 0 ? 1.25 : 0.85) * swell,
    ];
  });
  const o = { rough: 0.1, seed: s.r(5) * 6 };
  const sides = r > 0.14 ? 8 : r > 0.07 ? 6 : 5;
  // A triangle has one tint (mesh.ts): the body, then its pale wet tip.
  const cut = n - 2;
  const body = rocky(s.slot(s.r(4) > 0.4 ? 'rock' : 'warm'), s.l);
  const out = len > 0.6 ? s.big : s.out;
  turned(out, rings.slice(0, cut + 1), sides, body, o);
  turned(out, rings.slice(cut), sides, rocky(s.slot('pale'), s.l), o);
};

/** A stalactite and its stalagmite grown into one, from the floor at `s` up `h` metres. */
export const column = (s: Spot, h: number, r: number) => {
  const rings = Array.from({ length: 9 }, (_, i): Ring => {
    const t = i / 8;
    const waist = 0.55 + 3.3 * (t - 0.45) ** 2 + (i % 8 ? 0 : 0.4);
    return [
      [
        s.p[0] + 0.08 * Math.sin(t * 5 + s.r(6) * 6),
        s.p[1] - 0.15 + t * (h + 0.4),
        s.p[2] + 0.08 * Math.cos(t * 4),
      ],
      r * waist * (1 + 0.1 * Math.sin(i * 2.6 + s.r(7) * 6)),
    ];
  });
  const o = { rough: 0.12, seed: s.r(8) * 6 };
  turned(s.big, rings, 9, rocky(s.slot('warm'), s.l), o);
};

/** Fallen stones: one of radius `r` and the chips it broke in. */
export const rubble = (s: Spot, r: number) => {
  const t = s.slot(s.r(9) > 0.6 ? 'pale' : s.r(9) > 0.25 ? 'rock' : 'warm');
  lump(s.out, s.p, s.n, r, rocky(t, s.l), s.r(10));
  const n = 2 + Math.floor(s.r(11) * 4);
  for (let i = 0; i < n; i++) {
    const e = 6.28 * s.r(12 + i);
    const d = r * 1.1 + 0.3 * s.r(20 + i);
    const at = add(s.p, [Math.cos(e) * d, 0, Math.sin(e) * d]);
    chip(s.out, at, s.n, 0.03 + r * 0.3 * s.r(30 + i), rocky(t, s.l), s.r(40 + i));
  }
};

/** Rock fallen on a man's legs: blocks over them and chips round, `yaw` the way his head points; his feet are a metre behind his middle. */
export const fallen = (s: Spot, yaw: number) => {
  const [a, b] = [Math.sin(yaw), Math.cos(yaw)];
  const at = (x: number, z: number): Vec3 => add(s.p, [x * b + z * a, 0, z * b - x * a]);
  [
    [-0.12, 0.62, 0.3],
    [0.22, 0.86, 0.26],
    [-0.3, 0.98, 0.2],
    [0.05, 1.14, 0.24],
    [0.46, 0.6, 0.15],
    [-0.52, 0.7, 0.13],
    [0.5, 1.12, 0.16],
  ].forEach(([x, z, r], i) =>
    lump(s.big, at(x, z), [0, 1, 0], r, rocky(s.slot('rock'), s.l), 0.13 + i * 0.77),
  );
  for (let i = 0; i < 12; i++) {
    const [x, z] = [1.5 * (s.r(200 + i) - 0.5), 0.35 + 1.1 * s.r(220 + i)];
    chip(s.out, at(x, z), [0, 1, 0], 0.03 + 0.05 * s.r(240 + i), rocky(s.slot('rock'), s.l), i);
  }
};
