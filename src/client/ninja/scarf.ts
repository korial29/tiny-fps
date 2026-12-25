// The cloth wound round the ninja's neck, from his shoulders up under his hood (the user,
// 2026-12-25): a flared band in slanting turns, each a soft roll with a dark crease under it. Built
// once a level of detail, carried by the neck. Not on his own body: it is under his eyes.
import { WEAVE, place, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { turn } from '../rig';
import type { Quat } from '../rig';
import { cells, mean, quad, vertex } from '../shape/emit';
import { slopes } from '../shape/normal';
import { neg } from '../shape/vec';
import type { Out } from '../verts';
import { SCARF, SCARF_CLOTH, SCARF_DETAIL } from './data/scarf';

/** How far through its roll the cloth is at `a` round (0 the back) and `v` up: 0 in a crease, 1 on a roll's crest. */
const roll = (a: number, v: number) =>
  Math.abs(Math.sin(Math.PI * (SCARF.turns * v + SCARF.slant * Math.sin(a + 0.7)))) ** 0.7;

const shape = (a: number, v: number): Vec3 => {
  const { foot, top, bulge, flare } = SCARF;
  const front = (1 - Math.cos(a)) / 2;
  const k = (1 - v) ** flare;
  const at = (i: number) => top[i] + (foot[i] - top[i]) * k;
  const y = [top, foot].map(s => s[4] + (s[3] - s[4]) * front);
  const out = bulge * roll(a, v) * Math.min(1, 6 * v);
  const [x, z] = [Math.sin(a), Math.cos(a)];
  return [x * (at(0) + out), y[1] + (y[0] - y[1]) * v, z * (at(z > 0 ? 2 : 1) + out)];
};

const made: number[][] = [];
const make = (level: number) => {
  const out: number[] = [];
  const [round, up] = SCARF_DETAIL[level];
  const spot = (i: number, j: number): [Vec3, Vec3, number[]] => {
    const a = (2 * Math.PI * i) / round;
    if (j > up) {
      // Tucked in under the hood.
      const p = shape(a, 1);
      const r = 1 - SCARF.tuck / Math.hypot(p[0], p[2]);
      return [[p[0] * r, p[1] - 0.004, p[2] * r], [0, 1, 0], SCARF_CLOTH.map(c => c * 0.4)];
    }
    const v = j / up;
    const n = unit(slopes(shape, a, Math.min(v, 1 - 2e-3), 1e-3));
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const shade = 1 - SCARF.crease * (1 - roll(a, v));
    return [shape(a, v), n[0] * s + n[2] * c < 0 ? neg(n) : n, SCARF_CLOTH.map(x => x * shade)];
  };
  cells(round, up + 1, q => {
    const c = q.map(([i, j]) => spot(i, j));
    quad(
      c.map(s => s[0]),
      mean(c.map(s => s[1])),
      i => vertex(out, ...c[i], WEAVE),
    );
  });
  return out;
};

/** Appends the cloth for the neck joint at `at` turned by `q`, at the level of detail `level` (0 far, 1 near, 2 close), `k` times its size. */
export const scarf = (out: Out, at: Vec3, q: Quat, level: number, k = 1) =>
  place(
    out,
    (made[level] ??= make(level)),
    at,
    [turn(q, [1, 0, 0]), turn(q, [0, 1, 0]), turn(q, [0, 0, 1])],
    [0, 0, 0],
    k,
  );
