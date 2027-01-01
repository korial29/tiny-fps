// A car of the insurgent city (shared/revolt/cars.ts): its model in its paint, and what the riot did to it. From
// afar (`level` 1) its body, its glass and its wheels alone, in few pieces; its shadow's (2) fewer still.
import type { Car } from '../../../shared/revolt/cars';
import { SHAPES, groundOf } from '../../../shared/revolt/cars';
import { noise } from '../../../shared/maths/noise';
import type { Vec3 } from '../../mesh';
import type { Ink } from '../../yard/kit';
import { facet } from '../../yard/kit';
import { block } from '../../shape/rounded';
import { GAPS, arches, linesOf, lower, upper } from './body';
import type { Kind, Lines } from './body';
import { bus } from './bus';
import {
  ALLOY,
  ASH,
  GLASS,
  LAMP_ON,
  ORANGE,
  PAINTS,
  RUBBER,
  RUST,
  SEAT,
  SOOT,
  TAIL,
  TAIL_ON,
  TRIM,
} from './data';
import type { Inks } from './parts';
import { dirty } from './dirt';
import { box, cabin, ends, sides, sign, under } from './parts';
import { wheel } from './wheel';
import {
  CHROME,
  DULL,
  LACQUER,
  LIGHT,
  NOTHING,
  blend,
  clamp01,
  dice,
  mottle,
  paint,
  pose,
  within,
} from '../kit';
import type { Dice, Dye, To } from '../kit';

/** Burnt sheet metal: soot, rust in patches, ash on what faces up. */
export const burnt =
  (seed: number): Dye =>
  (p, n) => {
    const r = clamp01(mottle(p, 0.34, seed) * 3.4 - 1.25);
    const fine = 0.7 + 0.6 * mottle(p, 0.07, seed + 3);
    const c = blend(blend(SOOT, RUST, r), ASH, clamp01(n[1] * 0.7 * mottle(p, 0.5, seed + 5)));
    return [c[0] * fine, c[1] * fine, c[2] * fine];
  };
/** Dents the sheet: pushed in where a slow noise is high. */
const dented =
  (seed: number, deep: number): To =>
  ([x, y, z]) => {
    const n = noise(z * 1.9 + 40, y * 2.3 + 40 + Math.sign(x) * 7, seed, 1024);
    const k = 1 - deep * Math.max(0, n - 0.55) * 2;
    return [x * k, y - (y > 0.8 ? deep * 0.35 * Math.max(0, n - 0.5) : 0), z];
  };

/** The car's frame in the street: on its side it lies on its right-hand doors. */
const frameOf = ({ model, x, z, turn, wear }: Car, d: Dice): To => {
  const { w, roof } = SHAPES[model];
  const y = groundOf({ model, x, z, turn, wear } as Car);
  const yaw = (turn * Math.PI) / 2;
  if (wear === 'side') {
    const c = pose([x, y, z], yaw);
    // Its right becomes its floor, its wheels one of its sides.
    return ([a, b, e]) => c([b - roof / 2, w / 2 - a, e]);
  }
  return pose([x, y, z], yaw + d(-0.02, 0.02));
};

/** An open door, its glass gone, hung at its front edge. */
const door = (c: Lines, k: Inks, i: number, s: number, angle: number, to: To) => {
  const [z0, z1] = c.doors[i];
  const x = s * c.side(z0, 0.7);
  const turn = pose([x, 0, z0], s * angle);
  const w: To = within(to, turn);
  const put = (ink: Ink): Ink => ({ ...ink, to: w });
  const l = z1 - z0 - 0.02;
  const o = s * 0.5;
  const a = Math.min(-s * 0.09, 0);
  const b = Math.max(-s * 0.09, 0);
  block(put(k.body), [a, 0.28, 0], [b, c.hood - 0.03, l], 0.035);
  const inner = -s * 0.094;
  facet(
    put(k.trim),
    [
      [inner, 0.34, 0.08],
      [inner, c.hood - 0.1, 0.08],
      [inner, c.hood - 0.1, l - 0.08],
      [inner, 0.34, l - 0.08],
    ],
    [o, 0.6, l / 2],
  );
  block(
    put(k.seat),
    [Math.min(inner, inner - s * 0.06), 0.6, 0.25],
    [Math.max(inner, inner - s * 0.06), 0.68, l - 0.2],
    0.02,
  );
};

/** The boot's lid thrown up, and the dark hold under it. */
const boot = (c: Lines, k: Inks, to: To) => {
  const z0 = c.b1 + 0.02;
  const z1 = c.h - 0.1;
  const w = c.half(c.h - 0.3) - 0.14;
  const y = c.deck(z0) + 0.03;
  const lid = within(to, pose([0, y, z0], 0, 0, 1.05));
  block({ ...k.body, to: lid }, [-w, 0, 0], [w, 0.05, z1 - z0], 0.05);
  facet(
    { ...k.dark, to },
    [
      [-w, y + 0.008, z0 + 0.04],
      [w, y + 0.008, z0 + 0.04],
      [w, c.deck(z1) + 0.02, z1 - 0.06],
      [-w, c.deck(z1) + 0.02, z1 - 0.06],
    ],
    [0, 0, z0],
  );
};

export const car = (out: number[], it: Car, seed: number, level: 0 | 1 | 2 = 0) => {
  const far = level > 0;
  if (it.model === 'bus') {
    bus(out, it, seed, level);
    return;
  }
  const d = dice(seed + 3);
  const c = linesOf(it.model as Kind);
  const { wear } = it;
  const fire = wear === 'burnt';
  const wreck = wear === 'smashed' || wear === 'side';
  const at = frameOf(it, d);
  // A burnt one sits on its rims.
  const sunk = fire ? -(c.wheel * 0.3) : 0;
  const to: To = within(at, ([x, y, z]) => [x, y + sunk, z]);
  const shell: To = wear === 'whole' ? to : within(to, dented(seed, fire ? 0.1 : 0.06));
  const coat: Dye = fire
    ? burnt(seed)
    : dirty(it.kit === 'police' ? [0.62, 0.64, 0.66] : PAINTS[it.paint % PAINTS.length], seed);
  const of = (dye: Dye, layer = DULL, t = to) => paint(out, dye, layer, t);
  const soot = burnt(seed + 11);
  const k: Inks = {
    body: of(coat, fire ? DULL : LACQUER, shell),
    trim: of(fire ? soot : TRIM),
    chrome: of(fire ? soot : ALLOY, fire ? DULL : CHROME),
    glass: of(GLASS, LACQUER),
    dark: of([0.008, 0.008, 0.009]),
    seat: of(fire ? soot : SEAT),
    head:
      wear === 'open'
        ? of(LAMP_ON, LIGHT)
        : of(fire ? SOOT : [0.3, 0.32, 0.34], fire ? DULL : CHROME),
    tail: wear === 'open' ? of(TAIL_ON, LIGHT) : of(fire ? SOOT : TAIL, DULL),
    plate: of(fire ? SOOT : [0.5, 0.5, 0.46]),
  };
  const ajar = wear === 'open' ? [[0, -1], ...(c.doors.length > 1 ? [[1, 1]] : [])] : [];
  const open = (z: number, s: number) =>
    ajar.some(([i, e]) => e === s && z > c.doors[i][0] && z < c.doors[i][1]);

  lower(c, k.body, (z, s) => open(z, s), GAPS[level]);
  arches(c, far ? NOTHING : k.trim, k.dark);
  const gone = fire || wear === 'smashed' || wear === 'side';
  const broken = (p: string) => gone && (fire || p !== 'back' || seed % 2 > 0);
  const nothing: Ink = { out: { push: () => 0 } as unknown as number[], tex: 0, w: 0 };
  const on = upper(
    c,
    k.body,
    p => (broken(p) ? nothing : k.glass),
    p => (broken(p) && !far ? of([0.1, 0.13, 0.14], LACQUER) : undefined),
    d,
    it.model === 'van',
    level,
  );
  c.axles.forEach((a, i) => {
    for (const s of [-1, 1]) {
      const flat = !fire && wreck && (i * 2 + (s + 1) / 2 + seed) % 3 === 0;
      wheel(
        fire ? undefined : of(RUBBER),
        of(fire ? soot : ALLOY, fire ? DULL : CHROME),
        k.dark,
        [s * (c.half(a) - 0.125), c.wheel - (flat ? 0.03 : 0), a],
        s,
        c.wheel,
        level,
      );
    }
  });
  if (far) {
    // Its lamps, when they burn: they are seen from the street's end.
    if (level === 1 && wear === 'open') {
      for (const s of [-1, 1]) {
        const x = (w: number) => s * (c.half(0) - w);
        for (const [ink, y, e] of [
          [k.head, c.nose - 0.16, -1],
          [k.tail, c.tail - 0.2, 1],
        ] as const) {
          const z = e * (c.h + 0.012);
          facet(
            ink,
            [
              [x(0.16), y - 0.06, z - e * 0.06],
              [x(0.5), y - 0.06, z],
              [x(0.5), y + 0.06, z],
              [x(0.16), y + 0.06, z - e * 0.06],
            ],
            [0, y, 0],
          );
        }
      }
    }
    return;
  }
  ends(c, k);
  sides(c, k, open);
  if (it.model === 'van') {
    box(c, k, on);
  }
  cabin(c, k, it.model === 'van' ? 1 : 2, fire);
  // Its belly is seen when it lies on its side: undercoat and road dirt, not a black hole.
  under(
    c,
    wear === 'side'
      ? {
          ...k,
          dark: of(dirty([0.055, 0.05, 0.046], seed)),
          trim: of(dirty([0.12, 0.085, 0.06], seed + 1)),
        }
      : k,
  );
  for (const [i, s] of ajar) {
    door(c, k, i, s, d(0.8, 1.1), to);
  }
  if (wear === 'open' && it.model === 'sedan') {
    boot(c, k, to);
  }
  const mid = (c.z0 + c.z1) / 2;
  if (it.kit === 'taxi') {
    sign(
      of(wear === 'open' ? ORANGE : [0.5, 0.36, 0.1], wear === 'open' ? LIGHT : LACQUER),
      -0.3,
      0.3,
      c.roof,
      mid,
      0.17,
      0.09,
    );
  }
  if (it.kit === 'police') {
    sign(of([0.1, 0.25, 1.9], LIGHT), -0.58, -0.06, c.roof + 0.01, mid, 0.13, 0.13);
    sign(of([1.9, 0.08, 0.06], LIGHT), 0.06, 0.58, c.roof + 0.01, mid, 0.13, 0.13);
    for (const s of [-1, 1]) {
      const y0 = 0.56;
      for (let i = 0; i < 12; i++) {
        const [a, b] = [-0.9 + i * 0.17, -0.9 + (i + 1) * 0.17];
        const p = (z: number, y: number): Vec3 => [s * (c.side(z, y) + 0.005), y, z];
        facet(
          of(i % 2 ? [0.03, 0.09, 0.42] : [0.85, 0.75, 0.1], LACQUER),
          [p(a, y0), p(b, y0), p(b, y0 + 0.16), p(a, y0 + 0.16)],
          [0, 0.6, 0],
        );
      }
    }
  }
};
