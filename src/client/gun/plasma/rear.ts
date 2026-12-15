// The back of the plasma pistol's body (the user, 2026-12-15: details on the back of the gun),
// near, in the AXIS frame: an end cap on the receiver's rear face (a chamfered frame round a dark
// plate with a lit status strip, a lit port in a chrome ring and two screws), heat-sink fins on
// the flanks' lower bevels behind the hand, and a notched rear sight on the deck's back edge.
import { TAU } from '../../../shared/physics';
import type { Vec3 } from '../../mesh';
import type { Paint } from '../loft';
import { GLOW } from '../paint';
import { chromed } from './paint';
import { face, prism } from './prism';
import { P, across, inset, whole } from './section';
import {
  END_CAP,
  END_PORT,
  END_SCREWS,
  END_STRIP,
  HEAT_FINS,
  NOTCH,
  NOTCH_X,
  RECEIVER,
  RECEIVER_F,
  SCREW,
  STRIP_GLOW,
} from './data';

/** The plate's dark recess, plain lit; the strip's and port's cyan (red on a low battery: lowGun). */
const plate: Paint = () => [0.03, 0.03, -1, 0.04];
const lit: Paint = () => [GLOW[0] * STRIP_GLOW, GLOW[1] * STRIP_GLOW, -2, GLOW[2] * STRIP_GLOW];
/** The screws' grey. */
const screw: Paint = (_, n) => [0.3 + 0.2 * n[2], 0.31 + 0.2 * n[2], -1, 0.33 + 0.2 * n[2]];

/** `n` points round (x, y) `r` out, at `f` forward. */
const round = (x: number, y: number, r: number, f: number, n: number) =>
  Array.from({ length: n }, (_, k) => {
    const t = ((k + 0.5) * TAU) / n;
    return P(x + r * Math.cos(t), y + r * Math.sin(t), f);
  });

/** Appends the back's details. */
export const rear = (out: number[]) => {
  const f0 = RECEIVER_F[0];
  const back = P(0, 0, -1);
  // Behind the face is less forward; the frame's faces all lean back, so turned from a point far ahead.
  const ahead = () => P(0, 0, f0 + 1);
  const { frame, out: o, sunk } = END_CAP;
  const s = whole(RECEIVER);
  const rings = [
    [frame[0], 0],
    [frame[1], o],
    [frame[2], o],
    [frame[3], sunk],
  ].map(([d, b]) => inset(s, d).map(([x, y]) => P(x, y, f0 - b)));
  prism(out, rings, ahead, chromed(0.15), [false, false]);
  const last = rings[3];
  const mid = P(0, 0, f0 - sunk);
  last.forEach((p, k) => face(out, [mid, last[(k + 1) % last.length], p], back, plate));
  // The status strip, a hair out of the plate.
  const { n, w, h, gap, y } = END_STRIP;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w + gap);
    const at = (a: number, b: number) => P(x + a, y + b, f0 - sunk - 0.0002);
    face(
      out,
      [at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)],
      back,
      lit,
    );
  }
  // The port: a chrome ring out of the plate round its glow.
  const { y: py, r, ring, out: po } = END_PORT;
  const f1 = f0 - sunk - po;
  const sides = 8;
  const [outer, top, inner] = [
    round(0, py, ring, f0 - sunk, sides),
    round(0, py, ring - po, f1, sides),
    round(0, py, r, f1, sides),
  ];
  prism(out, [outer, top], ahead, chromed(0.1), [false, false]);
  top.forEach((p, k) =>
    face(out, [p, top[(k + 1) % sides], inner[(k + 1) % sides], inner[k]], back, chromed(0.1)),
  );
  const c = P(0, py, f1 - 0.0001);
  inner.forEach((p, k) => face(out, [c, p, inner[(k + 1) % sides]], back, lit));
  // The screws in the frame's top corners.
  for (const [x, sy] of END_SCREWS) {
    prism(
      out,
      [round(x, sy, SCREW.r, f0 - o + 0.0002, 6), round(x, sy, SCREW.r * 0.8, f0 - o - SCREW.h, 6)],
      () => P(x, sy, f0),
      screw,
      [false, true],
    );
  }
  // The heat-sink fins on each flank's lower bevel: from RECEIVER's foot of the flat to its foot.
  const [top0, foot] = [RECEIVER[6], RECEIVER[7]];
  const { fs, u, h: fh, t, bevel } = HEAT_FINS;
  const dir = [foot[0] - top0[0], foot[1] - top0[1]];
  const l = Math.hypot(dir[0], dir[1]);
  // Out of the bevel.
  const nn = [-dir[1] / l, dir[0] / l];
  for (const sx of [-1, 1]) {
    const at = (k: number, d: number, f: number): Vec3 =>
      P(sx * (top0[0] + dir[0] * k + nn[0] * d), top0[1] + dir[1] * k + nn[1] * d, f);
    for (const f of fs) {
      // Its section across the bevel, chamfered at its outer edge, carried through its thickness.
      const section = (g: number, e: number) => [
        at(u[0], -0.0003, g),
        at(u[0] + e / l, fh, g),
        at(u[1] - e / l, fh, g),
        at(u[1], -0.0003, g),
      ];
      prism(
        out,
        [
          section(f - t / 2, bevel),
          section(f - t / 2 + bevel, 0),
          section(f + t / 2 - bevel, 0),
          section(f + t / 2, bevel),
        ],
        () => at((u[0] + u[1]) / 2, -0.01, f),
        chromed(0.2),
        [true, true],
      );
    }
  }
  // The rear sight's two ears on the deck's back edge.
  for (const sx of [-1, 1]) {
    across(
      out,
      NOTCH,
      NOTCH_X.map(x => [sx * x, 0]),
      chromed(0.1),
    );
  }
};
