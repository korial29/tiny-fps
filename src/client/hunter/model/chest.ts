import { GLOSS, SHINE, STRIDE, WEAVE, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J } from '../../rig';
import { NET_SLEEVE, bronze, stature, strap } from '../constants';
import { spots } from './hide';
import { net, yoke, yokeLine } from './net';
import { HUNTER_REST } from '../rest';
import type { Model } from './types';
import type { Slices } from '../../shape/slices';
import { part, sweep } from './surface';

export function* chestDetails(
  m: Model,
  chestFaces: number[],
  armFaces: number[],
  spotFaces: [number, number][],
): Slices<void> {
  const { lod, parts } = m;
  const skin = parts['Marine anatomy'];
  parts['Yoke'] = yoke(skin, chestFaces.concat(armFaces));
  yield;
  parts['Spots'] = spots(skin, spotFaces);
  yield;
  // A tribal necklace (the user, 2026-11-24): a cord from the neck down to the breastbone,
  // strung with small rodent skulls and fangs, a round jewel at its lowest. It lies on the
  // chest: `front` is where the skin's front, or the armour's, is at a place across it.
  part(m, 'Necklace');
  const breast: Vec3[] = chestFaces.flatMap(start =>
    [0, 1, 2].map((k): Vec3 => {
      const i = start + k * STRIDE;
      return [skin[i], skin[i + 1], skin[i + 2]];
    }),
  );
  // It lies over the side armour too.
  const guard = parts['Rib guard'];
  for (let i = 0; i < guard.length; i += STRIDE) {
    breast.push([guard[i], guard[i + 1], guard[i + 2]]);
  }
  const front = (x: number, y: number) => {
    let z = 0;
    for (let i = 0; i < breast.length; i += 3) {
      const [a, b, c] = [breast[i], breast[i + 1], breast[i + 2]];
      const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d,
        v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
      if (u >= 0 && v >= 0 && u + v <= 1) {
        z = Math.min(z, u * a[2] + v * b[2] + (1 - u - v) * c[2]);
      }
    }
    return z;
  };
  const cordAt = (t: number, off = 0.011): Vec3 => {
    const a = (t * Math.PI) / 2,
      x = 0.125 * Math.sin(a),
      y = 1.87 - 0.215 * Math.cos(a) ** 1.3;
    return [x, y, front(x, y) - off];
  };
  const beads = lod === 2 ? 8 : 6;
  const cord = Array.from({ length: 25 }, (_, i) => cordAt(i / 12 - 1));
  sweep(
    m,
    cord,
    cord.map(() => 0.0035),
    lod === 2 ? 6 : 4,
    strap,
    WEAVE,
  );
  yield;
  const bone: Vec3 = [0.74, 0.69, 0.56],
    ivory: Vec3 = [0.78, 0.6, 0.34],
    socket: Vec3 = [0.03, 0.028, 0.025];
  // A rodent's skull hung by its crown: the round brain case, the long narrowing snout, two
  // sockets and the pair of long incisors.
  for (const t of [-0.56, -0.27, 0.27, 0.56]) {
    const [x, y, z] = cordAt(t, 0.02);
    sweep(
      m,
      [0, -0.007, -0.016, -0.026, -0.036, -0.041].map((d, i): Vec3 => [x, y + d, z - 0.0012 * i]),
      [0.001, 0.0105, 0.0115, 0.0065, 0.004, 0.003],
      beads,
      bone,
    );
    for (const side of [-1, 1]) {
      sweep(
        m,
        [0, -0.004, -0.008].map((d): Vec3 => [x + side * 0.0058, y - 0.019, z - 0.004 + d]),
        [0.001, 0.0036, 0.001],
        6,
        socket,
      );
      sweep(
        m,
        [0, -0.005, -0.01].map((d): Vec3 => [x + side * 0.0016, y - 0.04 + d, z - 0.008]),
        [0.0016, 0.0012, 0.0003],
        4,
        ivory,
      );
    }
  }
  // Fangs between the skulls.
  for (const t of [-0.78, -0.42, -0.13, 0.13, 0.42, 0.78]) {
    const [x, y, z] = cordAt(t, 0.014);
    sweep(
      m,
      [0, -0.008, -0.018, -0.027].map((d, i): Vec3 => [x - 0.0015 * i * Math.sign(t), y + d, z]),
      [0.0025, 0.0036, 0.0026, 0.0003],
      6,
      bone,
    );
  }
  // The jewel: a bronze ring round a red stone, hung under the cord's lowest point.
  const [, low, lie] = cordAt(0, 0.016);
  const hub: Vec3 = [0, low - 0.034, lie];
  sweep(
    m,
    Array.from({ length: 2 * beads + 1 }, (_, i): Vec3 => {
      const a = (Math.PI * i) / beads;
      return [hub[0] + 0.026 * Math.sin(a), hub[1] + 0.026 * Math.cos(a), hub[2]];
    }),
    Array.from({ length: 2 * beads + 1 }, () => 0.0055),
    beads,
    bronze,
    SHINE,
  );
  sweep(
    m,
    [0.004, 0, -0.005, -0.008].map((d): Vec3 => [hub[0], hub[1], hub[2] + d]),
    [0.022, 0.0215, 0.014, 0.001],
    2 * beads,
    [0.42, 0.05, 0.04],
    GLOSS,
  );
  yield;
  // From the waist up to the yoke.
  parts['Chest net'] = yield* net(
    skin,
    chestFaces,
    ([x, y, z]) => ({
      angle: Math.atan2(x, -z) / (2 * Math.PI),
      y: y / stature,
      collar: yokeLine(x) + 0.01 - y / stature,
      low: y / stature - 1.105,
    }),
    28,
    18,
  );
  yield;
  // The sleeves: round each arm's line from the shoulder to the wrist, down to the bracer.
  parts['Arm net'] = yield* net(
    skin,
    armFaces,
    p => {
      const side = p[0] < 0 ? 0 : 1;
      const from = HUNTER_REST[[J.ARM_L, J.ARM_R][side]],
        to = HUNTER_REST[[J.HAND_L, J.HAND_R][side]];
      const line = sub(to, from),
        length = Math.hypot(...line),
        u = unit(line),
        d = sub(p, from);
      const t = d[0] * u[0] + d[1] * u[1] + d[2] * u[2];
      // Round the line, from two axes across it.
      const ax = unit([u[1], -u[0], 0]),
        az: Vec3 = [
          u[1] * ax[2] - u[2] * ax[1],
          u[2] * ax[0] - u[0] * ax[2],
          u[0] * ax[1] - u[1] * ax[0],
        ];
      return {
        angle:
          Math.atan2(
            d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2],
            d[0] * az[0] + d[1] * az[1] + d[2] * az[2],
          ) /
          (2 * Math.PI),
        y: t,
        collar: length * NET_SLEEVE - t,
        low: 1,
      };
    },
    10,
    16,
  );
}
