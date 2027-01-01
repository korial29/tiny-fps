// The casemates' steel: an angle bolted round the slit, outside and in, and round the back door; and the
// room's beams, its cable and its lamp. All of it clear of the openings: none of it in the gun's view.
import { CASEMATE } from '../../../shared/beachhead/frame';
import type { Vec3 } from '../../mesh';
import { tube } from '../../shape/sweep';
import { band } from '../band';
import type { Plan } from './index';
import { steel } from './cast';
import { ANGLE, INSIDE, PAINTED, ROUND } from './data';

/** A steel bar along `path`, `half` either side, from y0 to y1. */
const bar = (
  o: number[],
  path: [number, number][],
  half: number,
  y0: number,
  y1: number,
  lean = 0,
) => band(o, path, half, () => [y0, y1], steel, false, lean, ROUND.bar);

/** A bar along z at `x`, between z0 and z1. */
const across = (
  o: number[],
  x: number,
  [z0, z1]: [number, number],
  half: number,
  y0: number,
  y1: number,
) =>
  bar(
    o,
    [
      [x, z0],
      [x, z1],
    ],
    half,
    y0,
    y1,
  );

/** A bolt's head at `p`, out along x by `way`. */
const bolt = (o: number[], [x, y, z]: Vec3, way: number) => {
  const at = (d: number): Vec3 => [x + way * d, y, z];
  tube(
    o,
    [at(0), at(ANGLE.head * 0.9)],
    i => [[ANGLE.head, 0][i]],
    5,
    () => PAINTED,
  );
};

/** The angle round the slit on the front's outer face (`way` -1) or its inner one. */
const slitFrame = (o: number[], { f, front, lean }: Plan, way: number) => {
  const { wall, sill, slit, slitHalf, batter } = CASEMATE;
  const { wide, proud } = ANGLE;
  const half = 0.04;
  const top = sill + slit;
  // `back`: the sill's own set-back, lower than the front's line (index.ts).
  const run = (z0: number, z1: number, y0: number, y1: number, back = 0) => {
    const off = -way * (wall / 2 + proud - half) + lean(y1) - back;
    const path = front(off, z0, z1);
    bar(o, path, half, f + y0, f + y1, batter);
    return path;
  };
  const w = slitHalf + wide;
  const rows = [
    [run(-w, w, sill - wide, sill - 0.03, lean(sill)), sill - wide / 2],
    [run(-w, w, top, top + wide), top + wide / 2],
  ] as const;
  for (const s of [-1, 1]) {
    run(Math.min(s * slitHalf, s * w), Math.max(s * slitHalf, s * w), sill, top);
  }
  for (const [path, y] of rows) {
    for (let i = 1; i < path.length - 1; i++) {
      bolt(o, [path[i][0] + way * (half - 0.005), f + y, path[i][1]], way);
    }
  }
};

/** The door's steel, on the back wall's face at x, looking out along `way`. */
const doorFrame = (o: number[], { bz, f }: Plan, x: number, way: number) => {
  const { door, doorH } = CASEMATE;
  const { wide, proud } = ANGLE;
  const half = 0.05;
  const at = x + way * (proud - half);
  const box = (z0: number, z1: number, y0: number, y1: number) =>
    across(o, at, [bz + z0, bz + z1], half, f + y0, f + y1);
  const d = door / 2;
  box(-d - wide, -d + 0.015, -0.1, doorH);
  box(d - 0.015, d + wide, -0.1, doorH);
  box(-d - wide, d + wide, doorH - 0.01, doorH + wide);
  for (const s of [-1, 1]) {
    for (let y = 0.25; y < doorH; y += ANGLE.bolt) {
      bolt(o, [x + way * proud, f + y, bz + s * (d + wide / 2)], way);
    }
  }
};

export const fittings = (o: number[], plan: Plan) => {
  const { bx, bz, f } = plan;
  const { inside, side, ceil } = CASEMATE;
  slitFrame(o, plan, -1);
  slitFrame(o, plan, 1);
  doorFrame(o, plan, bx + inside[1], -1);
  doorFrame(o, plan, bx + inside[1] + side, 1);
  // The room.
  const [wide, deep] = INSIDE.beam;
  for (const x of INSIDE.beams) {
    across(o, bx + x, [bz - inside[2], bz + inside[2]], wide, f + ceil - deep, f + ceil + 0.03);
  }
  const y = f + INSIDE.cable;
  const back = bx + inside[1] - 0.03;
  const lamp: Vec3 = [back - 0.06, f + 2.36, bz];
  const wall = bz + inside[2] - 0.03;
  tube(
    o,
    [
      [bx - 2, y, wall],
      [bx + 1, y - 0.02, wall],
      [back - 0.05, y, wall],
      [back, y, wall - 0.05],
      [back, y + 0.01, bz + 1.4],
      [back, lamp[1], bz + 1.15],
      [back, lamp[1], bz + 0.1],
    ],
    () => [0.016],
    5,
    () => PAINTED,
  );
  across(o, back, [bz + 1.5, bz + 1.78], 0.07, y - 0.16, y + 0.16);
  // The lamp, glowing by itself (layer -2), behind two bars.
  const rod = (pts: Vec3[], r: number[], rgb: number[], layer = -1) =>
    tube(
      o,
      pts,
      i => [r[i]],
      8,
      () => rgb,
      [0, 1, 0],
      false,
      layer,
    );
  const span = (d: number): Vec3 => [lamp[0], lamp[1], lamp[2] + d];
  rod([span(-0.12), span(-0.1), span(0.1), span(0.12)], [0, 0.045, 0.045, 0], INSIDE.lamp, -2);
  for (const d of [-0.13, -0.045, 0.045, 0.13]) {
    rod(
      [span(d - 0.006), span(d - 0.006), span(d + 0.006), span(d + 0.006)],
      [0, 0.058, 0.058, 0],
      PAINTED,
    );
  }
};
