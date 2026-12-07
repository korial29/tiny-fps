import { TAU } from '../../../shared/physics';
import type { Vec3 } from '../../mesh';
import { BLOCK, CHEEK } from '../constants';
import { onShell, sheet, sub, unit } from '../maths';
import type { Spot } from '../maths';
import { CHEEK_BEVEL, CHEEK_END, CHEEK_FOOT, CHEEK_LEAN, CHEEK_SINK } from '../data';

/** Builds the cheek band's middle line in (u, y), `legs` steps along each straight leg. */
const cheekLine = (legs: number): [number, number][] => {
  // The band's middle line: the path's two legs, the corner rounded by a quarter circle.
  const [[u0, y0], [u1, y1], [u2, y2]] = CHEEK.path;
  const r = CHEEK.round;
  const line: [number, number][] = [];
  for (let i = 0; i <= legs; i++) {
    line.push([u0, y0 + (y1 + r - y0) * (i / legs)]);
  }
  for (let i = 1; i < 6; i++) {
    const a = (i / 6) * (TAU / 4);
    line.push([u1 - r + r * Math.cos(a), y1 + r - r * Math.sin(a)]);
  }
  for (let i = 0; i <= legs; i++) {
    line.push([u1 - r + (u2 - u1 + r) * (i / legs), y2]);
  }
  return line;
};

/** Builds one side's raised cheek band (`side` -1 or 1) into `out`. */
export const cheekPart = (side: number, legs: number, out: number[]) => {
  const line = cheekLine(legs);
  const [W, H] = [CHEEK.w, CHEEK.h];
  const pt = (u: number, y: number, off: number) => onShell(u * side, y, off)[0];
  const rows = line.map(([u, y], i) => {
    const [a, b] = [line[Math.max(i - 1, 0)], line[Math.min(i + 1, line.length - 1)]];
    // Across the band, in (u, y), then the 3D directions: out of the shell and across it.
    const d = unit([-(b[1] - a[1]), b[0] - a[0], 0]);
    const [, n] = onShell(u * side, y, 0);
    const across = unit(
      sub(pt(u + d[0] * 1e-3, y + d[1] * 1e-3, 0), pt(u - d[0] * 1e-3, y - d[1] * 1e-3, 0)),
    );
    const wall = (k: number) => unit([0, 1, 2].map(j => n[j] * CHEEK_LEAN + across[j] * k) as Vec3);
    const at = (k: number, off: number) => pt(u + d[0] * k, y + d[1] * k, off);
    // Its foot in the shell, the bevelled top's two edges, the other foot.
    return [
      [at(-W * CHEEK_FOOT, -CHEEK_SINK), wall(-1)],
      [at(-W, H), unit([0, 1, 2].map(j => n[j] + across[j] * -CHEEK_BEVEL) as Vec3)],
      [at(W, H), unit([0, 1, 2].map(j => n[j] + across[j] * CHEEK_BEVEL) as Vec3)],
      [at(W * CHEEK_FOOT, -CHEEK_SINK), wall(1)],
    ] as Spot[];
  });
  // Its ends closed flat.
  const end = (i: number, j: number): Spot => {
    const [u, y] = line[i];
    const [pu, py] = line[j];
    const t = unit(sub(pt(u, y, 0), pt(pu, py, 0)));
    return [pt(u, y, H * CHEEK_END), t];
  };
  sheet([[end(0, 1)], ...rows, [end(line.length - 1, line.length - 2)]], BLOCK, -1, out);
};
