// The Krigare's evacuation ship: their iron assault craft (client/dropship/krigare/), its bay open.
import { ROLE } from '../../../shared/kit';
import type { Vec3 } from '../../mesh';
import {
  BLACK,
  BRASS,
  EMBER,
  EYE,
  GUN,
  IRON,
  RED,
  REACTOR,
  RUST,
  STEEL,
  STERN,
  WORNED,
} from '../../dropship/krigare/data';
import { KRIGARE as KIND } from '../../dropship/krigare/model';
import { bar } from '../../dropship/lathe';
import { box, plateOn } from '../../dropship/solid';
import type { Quad } from '../../dropship/solid';
import { assembled } from './assemble';
import { cabin } from './cabin';
import { CABIN, KRIGARE as K, RAMP } from './data';
import { bent, crest, paired, pipe } from './kit';

/** What fills the bay: pipes under its ceiling, an ember main along the walls' foot, chains, the pressure door's wheel. */
const hold = (out: number[], end: number) => {
  const { x, y, lean, top, in: inner } = CABIN;
  paired(out, o => {
    const run = (px: number, py: number): Vec3[] => [
      [px, py, RAMP.z - 0.12],
      [px, py, end + 0.02],
    ];
    pipe(o, run(x - 0.2, lean + 0.09), 0.05, 6, { rgb: GUN });
    pipe(o, run(x - 0.32, lean + 0.2), 0.032, 5, { rgb: BRASS });
    box(o, [x - 0.05, y + 0.1, (RAMP.z + end) / 2 - 0.35], [0.02, 0.02, 1.75], EMBER, {
      l: -2,
      foot: 1,
    });
    // A slab on each wall between two ribs, over the benches: iron, rust.
    for (let k = 0; k < 5; k++) {
      const z = RAMP.z - (k + 0.5) * CABIN.bay;
      const q: Quad = [
        [x, y + 1.24, z + 0.36],
        [x, y + 1.24, z - 0.36],
        [x, lean - 0.03, z - 0.36],
        [x, lean - 0.03, z + 0.36],
      ];
      plateOn(o, q, k % 3 === 1 ? RUST : IRON, {
        from: [3, 2, z],
        t: 0.02,
        lod: 3,
        seed: 301 + k,
        wear: 0.5,
        rivets: 0.36,
      });
    }
    // A hoist's chain hung by the ribs, near the way in.
    for (const [k, z] of [RAMP.z - CABIN.bay].entries()) {
      const hang = Array.from({ length: 5 }, (_, i): Vec3 => {
        const t = i / 4;
        return [
          inner - 0.04 + 0.06 * t,
          top - 0.1 - 0.2 * Math.sin(Math.PI * t),
          z - t * CABIN.bay * (k ? 1 : 0.9),
        ];
      });
      pipe(o, bent(hang, 2), 0.022, 4, { rgb: STEEL });
    }
    // Bolts of the end wall's door.
    for (const h of [0.35, 0.95, 1.5]) {
      bar(o, [0.36, y + h, end + 0.08], [0.56, y + h, end + 0.08], [0.035, 0.035], 6, STEEL, true);
      box(o, [0.62, y + h, end + 0.07], [0.07, 0.06, 0.05], GUN, { bevel: 0.018 });
    }
  });
  // The door: plated, its wheel, a red lamp over it.
  const door: Quad = [
    [-0.34, y + 0.12, end + 0.07],
    [0.34, y + 0.12, end + 0.07],
    [0.34, y + 1.62, end + 0.07],
    [-0.34, y + 1.62, end + 0.07],
  ];
  plateOn(out, door, WORNED, {
    from: [0, 2, end - 1],
    t: 0.03,
    lod: 3,
    seed: 311,
    wear: 1,
    rivets: 0.2,
  });
  const c: Vec3 = [0, y + 0.95, end + 0.17];
  const wheel = Array.from({ length: 11 }, (_, i): Vec3 => {
    const a = (i / 10) * 2 * Math.PI;
    return [c[0] + 0.2 * Math.cos(a), c[1] + 0.2 * Math.sin(a), c[2]];
  });
  pipe(out, wheel, 0.024, 5, { rgb: RED });
  bar(out, [0, c[1], end + 0.09], [0, c[1], c[2] + 0.02], [0.05, 0.04], 6, BLACK, true);
  for (const a of [0.5, 0.5 + Math.PI / 2]) {
    const [u, v] = [0.2 * Math.cos(a), 0.2 * Math.sin(a)];
    bar(out, [-u, c[1] - v, c[2]], [u, c[1] + v, c[2]], [0.016, 0.016], 4, RED);
  }
  box(out, [0, y + 1.78, end + 0.12], [0.1, 0.04, 0.04], EYE, { l: -2, foot: 1 });
};

export const krigare = () =>
  assembled(KIND, RED, EYE, still => {
    cabin(still, { ...K, lamp: [1.9, 0.75, 0.22], bays: 5, more: hold });
    // Their emblem: on the hood, for who comes up the ramp, and on the cowl, for who looks down on it.
    const [, , , , lip] = STERN.hood;
    crest(still, ROLE.HUNTER, [0, 3.73, lip[0] + 0.012], [1, 0, 0], [0, 1, 0], 0.19);
    const [, a, b] = REACTOR.cowl;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const up: Vec3 = [0, (b[1] - a[1]) / l, (b[0] - a[0]) / l];
    const at: Vec3 = [0, (a[1] + b[1]) / 2 + 0.01, (a[0] + b[0]) / 2 - 0.008];
    crest(still, ROLE.HUNTER, at, [-1, 0, 0], up, REACTOR.crest);
  });
