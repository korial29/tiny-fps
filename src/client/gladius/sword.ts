// The marine's sword of light: a hilt of dark metal for one hand and, out of its guard, a sabre's blade of blue light. Model space:
// the middle of the fist at the origin, x across the blade's faces, y toward its edge, the point toward -z. Pure functions of how
// far it is deployed. No DOM.
import { SHINE, add, place } from '../mesh';
import type { Vec3 } from '../mesh';
import { turn } from '../rig';
import type { Quat } from '../rig';
import { once } from '../shape/cache';
import type { Lod } from '../shape/cache';
import { grid } from '../shape/grid';
import { lerp } from '../shape/vec';
import type { Out } from '../verts';
import { BLADE, GRIP, LIGHT, METAL, PLATE, PLATES, RUBBER, SEAT, STRIPS, WORN } from './data';
import { farAs, plate, turned } from './parts';
import type { Row } from './parts';

const SIDES = [8, 12, 20];

/** The hilt at a level of detail: it carries no light. */
export const hilt = (lod: Lod): number[] =>
  once(`gladius hilt ${lod}`, () => {
    const out: number[] = [];
    const G = GRIP;
    const steps = lod ? G.grooves * 4 : 1;
    turned(
      out,
      Array.from({ length: steps + 1 }, (_, i): Row => {
        const t = i / steps;
        // Flat between the grooves: each is narrow.
        const cut = lod ? G.deep * Math.cos(Math.PI * G.grooves * t) ** 4 : 0;
        return [lerp(G.from, G.to, t), G.a - cut, G.b - cut];
      }),
      SIDES[lod],
      RUBBER,
      -1,
      G.square,
    );
    for (const { at, half, bevel, x = 0, plate: pale, near } of PLATES) {
      if (near && lod < 2) {
        continue;
      }
      for (const side of x ? [-x, x] : [0]) {
        plate(out, at, side, half, lod ? bevel : 0, pale ? PLATE : METAL, WORN, SHINE);
      }
    }
    return out;
  });

/** The strips lit in the hilt while the blade is out; nothing at `open` 0. */
export const lit = (lod: Lod, open: number): number[] => {
  const out: number[] = [];
  if (open > 0 && lod) {
    for (const { at, half } of STRIPS) {
      plate(out, at, 0, half, 0, LIGHT.ring, LIGHT.ring, -2);
    }
  }
  return out;
};

/** The blade's back and its edge the share `t` along it, whole, before its sweep. */
export const bordersAt = (t: number): [back: number, edge: number] => {
  const { line, wide } = BLADE;
  const i = Math.max(
    1,
    line.findIndex(([at]) => at >= t),
  );
  const [[t0, a0, b0], [t1, a1, b1]] = [line[i - 1], line[i]];
  const u = (t - t0) / (t1 - t0);
  return [wide * lerp(a0, a1, u), wide * lerp(b0, b1, u)];
};

/**
 * The blade `open` of the way out of the guard, 0 to 1: it slides out whole along its own curve, so its point is formed as soon
 * as it shows and its root stays in the rails. Nothing at 0. Flat at the back, it thins to its one edge; `away` metres off it is
 * thick enough to hold together edge on.
 */
export const blade = (lod: Lod, open: number, away = 0): number[] => {
  const out: number[] = [];
  if (open <= 0) {
    return out;
  }
  const { base, long, wide, line, across, sweep, least } = BLADE;
  const thick = Math.max(BLADE.thick, Math.min(least[0] * away, least[1]));
  const from = 1 - Math.min(open, 1);
  const n = BLADE.rows[lod];
  const all = [...line.map(([t]) => t), ...Array.from({ length: n }, (_, i) => i / n)];
  const rows = [from, ...[...new Set(all)].filter(t => t > from).sort((a, b) => a - b)];
  const at = (t: number, k: number, x: number): Vec3 => {
    const [back, edge] = bordersAt(t);
    // As thin toward the point as it is narrow.
    const thin = (thick * (edge - back)) / (2 * wide);
    return [x * thin, lerp(back, edge, k) - sweep * (t - from) ** 2, -(base + long * (t - from))];
  };
  for (const s of [-1, 1]) {
    grid(
      out,
      rows.length - 1,
      across.length - 1,
      (i, j) => {
        const [k, x, rgb] = across[j];
        return [at(rows[i], k, s * x), [s, 0, 0], [...rgb]];
      },
      -2,
    );
  }
  // Its back, flat.
  const [[, x, rgb]] = across;
  grid(out, rows.length - 1, 1, (i, j) => [at(rows[i], 0, j ? x : -x), [0, -1, 0], [...rgb]], -2);
  return out;
};

/** The hilt's middle in the world for the right wrist at `pos` turned by `q`: the middle of what the fingers close round. */
export const seatOf = (pos: Vec3, q: Quat): Vec3 => add(pos, turn(q, [-SEAT.palm, -SEAT.reach, 0]));
/** The sword's axes there [across, toward its edge, its point]: the hilt straight across the fingers, the edge ahead of the knuckles. */
export const seatAxes = (q: Quat): Vec3[] => [
  turn(q, [-1, 0, 0]),
  turn(q, [0, -1, 0]),
  turn(q, [0, 0, -1]),
];

/** Appends the sword in the right hand, its wrist at `pos` turned by `q`, its blade `open`, seen from `away` metres. */
export const heldGladius = (out: Out, pos: Vec3, q: Quat, lod: Lod, open: number, away = 0) =>
  sabreAt(out, seatOf(pos, q), seatAxes(q), lod, open, away);

/** The same with the hilt's middle at `at` by the axes `ax` [across, toward its edge, its point]. */
export const sabreAt = (out: Out, at: Vec3, ax: Vec3[], lod: Lod, open: number, away = 0) => {
  for (const v of [hilt(lod), lights(lod, open), whole(lod, open, away)]) {
    place(out, v, at, ax, [0, 0, 0], 1);
  }
};
/** The light all out is kept, by the half metre it is seen from: it lasts, and a frame draws many. */
const whole = (lod: Lod, open: number, away: number): number[] => {
  const from = farAs(away);
  return open < 1
    ? blade(lod, open, away)
    : once(`gladius blade ${lod} ${from}`, () => blade(lod, 1, from));
};
const lights = (lod: Lod, open: number): number[] =>
  open > 0 ? once(`gladius lit ${lod}`, () => lit(lod, 1)) : [];
