// The landing's command post on the plateau (docs/ASSAULT.md "The summit"): a round concrete tower
// with a cornice and a parapet round its roof, vision slits all round, a ring of gabions with four
// ways in, and on the roof a mast with a flag and a dish turned to the sea. Over the ghost boxes of
// shared/beachhead/works.ts (TOWER, RING).
import { POST } from '../../shared/beachhead/frame';
import { gy } from '../../shared/beachhead/ground';
import { CP, RING_RUNS } from '../../shared/beachhead/works';
import { BAG } from '../../shared/beachhead/cover';
import { basis, type Vec3 } from '../mesh';
import { lathe, rod } from '../shape/lathe';
import { grid } from '../shape/grid';
import { section, skin } from '../shape/sweep';
import { gabion } from './barrier';
import { band } from './band';
import { CONCRETE, DARK, FLAG, STEEL } from './data';
import { concrete, flat, repaint } from './paint';

/** The tower's profile from its foot up: radius, height over the ground; the roof's well last. */
const TOWER: [number, number][] = [
  [CP.r + 0.25, -0.6],
  [CP.r + 0.25, 0.35],
  [CP.r + 0.1, 0.5],
  [CP.r, 0.62],
  [CP.r, CP.high - 0.6],
  [CP.r + 0.18, CP.high - 0.48],
  [CP.r + 0.2, CP.high - 0.12],
  [CP.r + 0.1, CP.high],
  [CP.r - 0.25, CP.high + 0.04],
  [CP.r - 0.38, CP.high - 0.08],
  [CP.r - 0.4, CP.high - 0.4],
];
/** Points round the tower. */
const ROUND = 48;

export const post = (): number[] => {
  const o: number[] = [];
  const [x, z] = POST;
  const g = CP.ground;
  const paint = concrete(CONCRETE.tower, g, 0.75, CONCRETE.panel);
  // Rings marching up, round from +x toward +z: skin() faces them out.
  const ring = (r: number, y: number) =>
    section([x, g + y, z], [1, 0, 0], [0, 0, 1], r, r, ROUND, 1);
  const roof = g + CP.high - 0.4;
  skin(o, [...TOWER.map(([r, y]) => ring(r, y)), [[x, roof, z]]], paint);
  // Vision slits all round, a dark band just proud of the wall, broken by the four piers between them.
  for (let q = 0; q < 4; q++) {
    const arc = Array.from({ length: 9 }, (_, k): [number, number] => {
      const t = (q + 0.12 + (0.76 * k) / 8) * (Math.PI / 2) + Math.PI / 4;
      return [x + (CP.r + 0.02) * Math.cos(t), z + (CP.r + 0.02) * Math.sin(t)];
    });
    band(o, arc, 0.04, () => [g + 2.55, g + 2.85], flat(DARK));
  }
  // The mast, its cross yard, the flag at its top.
  const [mx, mz] = [x + 1.2, z - 1.2];
  const top = g + CP.high + CP.mast - 0.4;
  rod(o, 1, [mx, roof, mz], [mx, top, mz], [1, 0, 0], 0.09, STEEL, -1, [1, 0.55]);
  rod(o, 1, [mx, top - 1.6, mz - 1.1], [mx, top - 1.6, mz + 1.1], [0, 1, 0], 0.04, STEEL);
  flag(o, [mx, top - 0.1, mz]);
  // The dish on the roof's edge, toward the sea and a little up.
  const [dx, dz] = [x - 1.6, z + 1.3];
  rod(o, 1, [dx, roof, dz], [dx, roof + 1.1, dz], [1, 0, 0], 0.08, STEEL);
  const from = o.length;
  lathe(
    o,
    [
      [0, -0.04],
      [0.5, 0.03],
      [0.9, 0.17],
      [1.1, 0.27],
      [1.12, 0.31],
      [0.9, 0.21],
      [0.5, 0.07],
      [0, 0],
    ],
    2,
    [dx, roof + 1.2, dz],
    STEEL,
    -1,
    basis(Math.PI / 2, 0.35),
    1,
    10,
  );
  repaint(o, from, flat(STEEL.map(v => v * 1.25)));
  // The gabion ring (the user, 2026-12-21: no sandbags).
  RING_RUNS.forEach((r, q) => gabion(o, r, BAG.courses * BAG.course, gy, 800 + q));
  return o;
};

/** The flag hanging from `at` on the mast, rippled, both faces. */
const flag = (o: number[], at: Vec3) => {
  const { long, high, cols, rows, rgb } = FLAG;
  const point = (i: number, j: number): Vec3 => {
    const u = j / cols;
    return [
      at[0] - long * u,
      at[1] - (high * i) / rows - 0.15 * u * u,
      at[2] + 0.12 * Math.sin(u * 7) * u,
    ];
  };
  // Down the hoist and out along the fly, a quad's first triangle faces -z: the back face is wound the other way.
  for (const side of [1, -1]) {
    const n: Vec3 = [0, 0, -side];
    grid(o, rows, cols, (i, j) => {
      const jj = side > 0 ? j : cols - j;
      return [point(i, jj), n, rgb.map(v => v * (0.9 + 0.1 * (i % 2)))];
    });
  }
};
