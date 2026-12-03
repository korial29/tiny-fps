// Landfall's buggy, its cabin (the user, 2026-11-28: an armoured buggy; then no roof and no panel
// behind, steel tubes as on Tranquility's rover; no windscreen, a see-through one cost 0.5 ms of
// a frame near by): a raked front hoop over the dash, a roll hoop behind the seats, rails between their tops, a bar along each door, braces back to the
// rear dampers' towers, the bare engine behind the crew, and a gun on a post on the roll hoop. In
// the body's frame (rover/mesh.ts P()): the team's colour in `t`, the rest in `o`.
import type { Vec3 } from '../mesh';
import { A, TOWER } from '../rover/constants';
import { LINK, P, TUBE, loft, panel, rod, section } from '../rover/mesh';
import { BELT, BELT_W, DARK, ENGINE, IRON, PAINT, SCREEN_A, STEEL } from './constants';

/** The cage's bare steel tubes, as light as the moon rover's. */
const CAGE = [0.44, 0.45, 0.48];

/** The front hoop's top, the roll hoop's shoulder and top: half width, height, ahead. */
const FRONT: Vec3 = [0.62, 1.05, 0.45];
const SHOULDER: Vec3 = [0.74, 0.85, -0.52];
const TOP: Vec3 = [0.6, 1.15, -0.6];

/** Appends the cabin at a level of detail (0 far, 1 mid, 2 near). */
export const cabin = (o: number[], t: number[], level: number): void => {
  const near = level > 1;
  const bar = (a: Vec3, b: Vec3, r = 0.045, rgb = CAGE) =>
    rod(o, near && r > 0.035 ? TUBE : LINK, a, b, r, rgb);
  const at = ([x, y, a]: Vec3, s: number) => P(s * x, y, a);
  const foot = (a: number): Vec3 => [BELT_W - 0.02, BELT, a];

  // The two hoops and the rails between their tops.
  for (const s of [-1, 1]) {
    bar(at(foot(SCREEN_A), s), at(FRONT, s));
    bar(at(foot(-0.5), s), at(SHOULDER, s));
    bar(at(SHOULDER, s), at(TOP, s));
    bar(at(FRONT, s), at(TOP, s), 0.04);
  }
  bar(at(FRONT, -1), at(FRONT, 1));
  bar(at(TOP, -1), at(TOP, 1));
  if (!level) {
    return;
  }
  // Braces back to the rear dampers' towers, and a bar along each door.
  for (const s of [-1, 1]) {
    bar(at(SHOULDER, s), P(s * TOWER[0], TOWER[1], -A), 0.04);
    bar(at([BELT_W, 0.62, -0.5], s), at([BELT_W - 0.02, 0.6, SCREEN_A - 0.05], s), 0.04);
  }

  // The bare engine behind the seats, in the open bay down to the engine deck.
  loft(
    o,
    section(-0.72, 0.36, 0.12, 0.42, -0.44),
    section(-1.28, 0.36, 0.12, 0.42, -0.44),
    [ENGINE, STEEL, DARK, STEEL],
    ENGINE,
    DARK,
  );
  for (const x of [-0.22, 0.22]) {
    bar(P(x, 0.12, -1.0), P(x, 0.3, -1.0), 0.09, STEEL);
    bar(P(x, 0.3, -1.0), P(x, 0.32, -1.0), 0.095, DARK);
  }

  // The gun on a post over the roll hoop's bar: the receiver behind a shield, the barrel ahead.
  const [ga, gy] = [TOP[2], TOP[1] + 0.2];
  bar(P(0, TOP[1], ga), P(0, gy - 0.06, ga), 0.04, STEEL);
  loft(
    o,
    section(ga + 0.18, 0.07, gy + 0.08, 0.07, gy - 0.06),
    section(ga - 0.28, 0.07, gy + 0.08, 0.07, gy - 0.06),
    [IRON, DARK, IRON, DARK],
    IRON,
    IRON,
  );
  bar(P(0, gy + 0.02, ga + 0.18), P(0, gy + 0.02, ga + 0.85), 0.03, DARK);
  panel(
    t,
    [
      P(-0.24, gy - 0.1, ga + 0.24),
      P(0.24, gy - 0.1, ga + 0.24),
      P(0.2, gy + 0.2, ga + 0.2),
      P(-0.2, gy + 0.2, ga + 0.2),
    ],
    PAINT,
    [0, 0, -1],
  );
  if (!near) {
    return;
  }
  panel(
    o,
    [
      P(-0.24, gy - 0.1, ga + 0.235),
      P(0.24, gy - 0.1, ga + 0.235),
      P(0.2, gy + 0.2, ga + 0.195),
      P(-0.2, gy + 0.2, ga + 0.195),
    ],
    DARK,
    [0, 0, 1],
  );
  // Its muzzle brake, a box of rounds on its left, and the roll hoop's diagonal.
  rod(o, LINK, P(0, gy + 0.02, ga + 0.78), P(0, gy + 0.02, ga + 0.88), 0.045, STEEL);
  const box = (a: number) =>
    section(a, 0.05, gy + 0.04, 0.05, gy - 0.1).map(([x, y, z]): Vec3 => [x - 0.13, y, z]);
  loft(o, box(ga - 0.02), box(ga - 0.22), [STEEL], STEEL, STEEL);
  bar(at(foot(-0.5), -1), at(TOP, 1), 0.035);
};
