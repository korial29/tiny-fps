// What grows and lies in the caves (the user, 2026-12-28: "details"), drawn only: placed on the points of the rock's
// skin, in groups as nature has them (by the water, round a glow, in the corners), bare rock between two groups. What
// stands higher than an ankle keeps to the foot of a wall, where nobody walks, and off the finds and the lairs.
import { hash, spanAt } from '../../../shared/caves/layout';
import { CAVES_PLACES } from '../../../shared/caves/places';
import type { Vec3 } from '../../mesh';
import type { Step } from '../../render/detail/steps';
import { CLEAR, HEAD, HUE } from '../data';
import type { Tint } from '../data';
import { burst, cluster } from '../crystals/build';
import { MIRRORS } from '../crystals/data';
import { dayOf, outOf, outdoors } from '../day/data';
import { trickle } from '../day/gorge';
import { open } from '../day/open';
import { creeper, fern, taproot, tuft } from '../day/plants';
import { flowstone } from '../flow';
import { sunken } from '../dive/growth';
import { drowned, huesAt } from '../flow/stretch';
import { LAIN } from '../dead/data';
import type { Lamp } from '../light';
import { noise3 } from '../skin';
import { setting } from '../set';
import { times } from './shapes';
import { crystals, moss, mushroom, roots, shelf } from './growth';
import { bones, claws, kit, web } from './remains';
import { walled } from './spot';
import type { Spot } from './spot';
import { column, drip, fallen, rubble } from './stones';
import type { Pool } from '../rock/pools';

interface Site {
  at: Float32Array;
  n: Float32Array;
  light: Float32Array;
  lamps: readonly Lamp[];
  slot: (t: Tint) => number;
  /** The tile a place is in (render/detail/steps.ts). */
  tile: (at: Vec3) => Step;
  /** The still pools it comes upon, for the rock to carry (rock/pools.ts). */
  pools: Pool[];
}

/** Metres round a glow its group grows over. */
const GROUP = 2.4;

/** What a place is like. */
interface Mood {
  /** The glow it is by, its colour, and how near: 1 at its foot, 0 from 2.4 m. */
  by?: Lamp;
  hue?: Vec3;
  near: number;
  /** Where water drips, and where things died: groups of each, -1 to 1. */
  wet: number;
  dead: number;
}

const far = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Places nothing may hide: the finds, the lairs. */
const KEEP: Vec3[] = [
  ...CAVES_PLACES.finds.map(f => f.at as Vec3),
  ...(CAVES_PLACES.supplies ?? []).map(f => f.at as Vec3),
  ...CAVES_PLACES.ambushes.flatMap(a => a.lairs.map(l => l.at as Vec3)),
];

/** What grows by a glow on the floor; whether anything does. */
const lit = (s: Spot, dice: number, { by, near, hue }: Mood, side: boolean, free: boolean) => {
  if (!by) {
    return false;
  }
  const { kind } = by.glow;
  if (kind === 'cap' && free && dice < near * (side ? 0.75 : 0.25)) {
    const h = side ? 0.12 + 0.34 * s.r(60) ** 2 : 0.06 + 0.1 * s.r(60);
    mushroom(s, h * (0.6 + 0.6 * near), Math.floor(s.r(61) * 3), hue);
    return true;
  }
  if (kind === 'moss' && dice < near * 0.8) {
    moss(s, 0.14 + 0.24 * s.r(62), s.r(63) > 0.7 ? times(hue!, 0.5) : undefined);
    return true;
  }
  if (kind === 'crystal' && side && free && dice < near * 0.5) {
    crystals(s, 0.14 + 0.4 * s.r(64) ** 2, hue!);
    return true;
  }
  return false;
};

const floor = (s: Spot, dice: number, mood: Mood, pools: Pool[]) => {
  const { wet, dead } = mood;
  const free = KEEP.every(k => far(k, s.p) > CLEAR);
  const side = walled(s.p, 0.55);
  if (lit(s, dice, mood, side, free)) {
    return;
  }
  if (side && free) {
    const s0 = spanAt(s.p[0], s.p[1] + 0.6, s.p[2]);
    const h = s0 ? s0[1] - s0[0] : 9;
    if (wet > 0.3 && dice < 0.035 && h < 4.4) {
      column(s, h, 0.13 + 0.1 * s.r(65));
    } else if (wet > 0.2 && dice < 0.22) {
      const len = 0.14 + 0.62 * s.r(66) ** 2;
      drip(s, 1, len, 0.06 + 0.16 * len);
    } else if (wet < -0.05 && dice < 0.3) {
      rubble(s, 0.07 + 0.2 * s.r(67) ** 2);
    } else if (wet < -0.3 && dice > 0.94) {
      mushroom(s, 0.1 + 0.14 * s.r(68), Math.floor(s.r(69) * 3));
    }
  } else if (dead > 0.42 && dice < 0.04) {
    bones(s);
  } else if (wet > 0.42 && dice < 0.035 && s.n[1] > 0.93) {
    pools.push({
      p: s.p,
      r: 0.3 + 0.45 * s.r(70),
      long: 6.28 * s.r(13),
      a: s.r(14) * 6,
      b: s.r(15) * 6,
    });
  } else if (wet < 0.05 && dice > 0.965) {
    rubble(s, 0.03 + 0.04 * s.r(71));
  }
};

/** What grows by the daylight, `day` of it (day/data.ts); whether anything does. Knee high by a wall, else ankle high. */
const grown = (s: Spot, day: number) => {
  const [dice, group] = [s.r(5), 0.6 + 0.8 * noise3(...s.p, 2.6, 44)];
  if (s.n[1] > 0.6) {
    const side = walled(s.p, 0.8);
    if (side && dice < 0.3 * day * group && KEEP.every(k => far(k, s.p) > CLEAR)) {
      fern(s, 0.35 + 0.4 * day * s.r(6));
      return true;
    }
    if (dice > 1 - 0.3 * day * group) {
      tuft(s, 0.12 + 0.16 * day * s.r(6));
      return true;
    }
  } else if (s.n[1] < -0.55) {
    const s0 = spanAt(s.p[0], s.p[1] - 0.6, s.p[2]);
    const room = s0 ? s.p[1] - s0[0] - HEAD : 0;
    if (room > 0.3 && dice < 0.16 * day * group) {
      roots(s, Math.min(room, 0.6 + 1.1 * s.r(6)));
      return true;
    }
  } else if (Math.abs(s.n[1]) < 0.45) {
    // Out of a wall: off a bank's side, knee high, a root stands on the grass as a hook.
    if (outdoors(s.p) && spanAt(s.p[0] - 0.4 * s.n[0], s.p[1] + 0.9, s.p[2] - 0.4 * s.n[2])) {
      return false;
    }
    if (dice < 0.045 * day * group) {
      creeper(s, 0.6 + 1.6 * s.r(6));
      return true;
    }
    if (dice > 1 - 0.012 * day) {
      taproot(s, 1 + 1.6 * s.r(6));
      return true;
    }
  }
  return false;
};

const roof = (s: Spot, dice: number, { wet, dead }: Mood) => {
  const s0 = spanAt(s.p[0], s.p[1] - 0.6, s.p[2]);
  const h = s0 ? s.p[1] - s0[0] : 0;
  const room = h - HEAD;
  if (wet > 0.15 && room > 0.25 && dice < 0.1 + 0.35 * wet) {
    // A long one among short ones, longer under a high roof.
    const len = Math.min(room, 0.18 + (0.5 + 0.12 * h) * s.r(50) ** 2.2);
    drip(s, -1, len, 0.04 + 0.13 * len * (0.7 + 0.6 * s.r(51)));
  } else if (wet < -0.2 && dead > 0.1 && room > 0.3 && dice < 0.07) {
    roots(s, Math.min(room, 0.5 + 0.9 * s.r(52)));
  }
};

const wall = (s: Spot, dice: number, { by, near, hue, wet, dead }: Mood) => {
  const s0 = spanAt(s.p[0] + s.n[0] * 0.4, s.p[1], s.p[2] + s.n[2] * 0.4);
  const [h, room] = s0 ? [s.p[1] - s0[0], s0[1] - s.p[1]] : [0, 9];
  const kind = near > 0.1 ? by?.glow.kind : undefined;
  if (kind === 'cap' && dice < near * 0.3) {
    shelf(s, 0.06 + 0.12 * s.r(60), hue);
  } else if (kind === 'moss' && dice < near * 0.6) {
    moss(s, 0.14 + 0.22 * s.r(61), s.r(62) > 0.75 ? times(hue!, 0.5) : undefined);
  } else if (kind === 'crystal' && dice < near * 0.35) {
    crystals(s, 0.1 + 0.3 * s.r(63) ** 2, hue!);
  } else if (wet > 0.35 && dice < 0.06) {
    moss(s, 0.12 + 0.2 * s.r(64));
  } else if (dead > 0.4 && h > 0.8 && h < 2.4 && dice < 0.02) {
    claws(s);
  } else if (dead > 0.3 && room < 1.3 && dice > 0.95) {
    web(s, 0.5 + 0.5 * s.r(65));
  } else if (wet < -0.35 && h > 0.4 && h < 1.8 && dice < 0.02) {
    shelf(s, 0.07 + 0.08 * s.r(66));
  }
};

export function* dress({
  at,
  n,
  light,
  lamps,
  slot,
  tile,
  pools,
}: Site): Generator<undefined, void, undefined> {
  const spot = (p: Vec3, up: Vec3, l: number, seed: number): Spot => ({
    out: tile(p).near,
    big: tile(p).bare,
    p,
    n: up,
    l,
    r: k => hash(seed, k * 17 + 3, 91),
    slot,
  });
  // What each glow comes from, at its foot; the rest of its group is among the points below.
  lamps.forEach((lamp, i) => {
    const { glow, foot, out, great } = lamp;
    const hue = HUE[glow.hue] as Vec3;
    if (great) {
      cluster(spot(foot, out, 1.4, 5000 + i), great, lamp);
    } else if (glow.kind === 'crystal') {
      const s = spot(foot, [out[0] * 0.5, 0.86, out[2] * 0.5], 1.4, 5000 + i);
      const [a, b] = huesAt(glow.at);
      const mix = HUE[a === glow.hue ? b : a] as Vec3;
      burst(s, Math.min(1.5, 0.4 + 0.08 * glow.range * glow.power), hue, mix);
    } else if (glow.kind === 'cap') {
      const s = spot(foot, out, 1.4, 5000 + i);
      // A strong one is a grove (the user, 2026-12-28): domes from the knee to the waist, a dozen and more of them.
      const grove = glow.power > 1.15 && !glow.few;
      mushroom({ ...s, out: s.big }, (grove ? 1.15 : 0.55) + 0.2 * s.r(80), grove ? 3 : i % 3, hue);
      // Its family along the wall's foot, smaller the further.
      for (let k = 0; k < (grove ? 18 : 8); k++) {
        const [a, b] = [(s.r(90 + k) - 0.5) * (grove ? 3.4 : 1.9), 0.42 * s.r(120 + k)];
        const [x, z] = [foot[0] - out[2] * a + out[0] * b, foot[2] + out[0] * a + out[2] * b];
        const s0 = spanAt(x, foot[1] + 0.6, z);
        const at: Vec3 = [x, s0?.[0] ?? 0, z];
        if (s0 && Math.abs(at[1] - foot[1]) < 0.6 && KEEP.every(q => far(q, at) > CLEAR)) {
          const m = spot(at, out, 1.4, 6000 + i * 20 + k);
          if (grove) {
            const h = (0.26 + 0.75 * s.r(150 + k) ** 1.4) * (1.1 - 0.35 * Math.abs(a));
            mushroom({ ...m, out: m.big }, h, k % 5 ? 3 : 0, hue);
          } else {
            const h = (0.12 + 0.36 * s.r(150 + k)) * (1.1 - 0.6 * Math.abs(a));
            mushroom(m, h, (i + (k % 4 ? 0 : 1)) % 3, hue);
          }
        }
      }
    }
  });
  pools.push(...MIRRORS, ...trickle());
  CAVES_PLACES.finds.forEach((f, i) => {
    const s = spot(f.at as Vec3, [0, 1, 0], 1, 7000 + i);
    if (f.kind !== 'health' && f.kind !== 'third') {
      kit(s);
    }
    if (LAIN[i].under) {
      fallen(s, f.yaw);
    }
  });
  yield;
  yield* open(spot, slot);
  setting(spot);
  yield* flowstone(spot, { at, n, light });
  yield;
  // The glows by the 4 m columns their groups reach.
  const great = lamps.filter(l => l.great);
  const near = new Map<number, Lamp[]>();
  const column = (x: number, z: number) => Math.floor(x / 4) * 1000 + Math.floor(z / 4);
  for (const l of lamps) {
    const [x, , z] = l.foot;
    for (const k of new Set(
      [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => column(x + a * GROUP, z + b * GROUP))),
    )) {
      near.set(k, [...(near.get(k) ?? []), l]);
    }
  }
  for (let i = 0; i < light.length; i++) {
    if (i % 3000 === 2999) {
      yield;
    }
    const p: Vec3 = [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]];
    const up: Vec3 = [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]];
    if (great.some(l => far(l.foot, p) < 0.45 * l.great!.h)) {
      continue;
    }
    let [by, close]: [Lamp | undefined, number] = [undefined, 0];
    for (const l of near.get(column(p[0], p[2])) ?? []) {
      const k = 1 - far(l.foot, p) / GROUP;
      if (k > close) {
        [by, close] = [l, k];
      }
    }
    const mood: Mood = {
      by,
      near: close,
      hue: by && (HUE[by.glow.hue] as Vec3),
      wet: noise3(...p, 4.5, 41),
      dead: noise3(...p, 5.5, 42),
    };
    const s = spot(p, up, light[i], i);
    if (drowned(p)) {
      sunken(s, mood.hue ? close : 0, mood.hue);
      continue;
    }
    const day = dayOf(p);
    // The clearing's grass is thinner, there is ten times as much of it, the gorge's a little; and they have nothing of a cave.
    const out = day === 1 && outdoors(p);
    if ((day && grown(s, out ? (outOf(p[0], p[2]) < 1.1 ? 0.55 : 0.75) : day)) || out) {
      continue;
    }
    if (up[1] > 0.6) {
      floor(s, s.r(0), mood, pools);
    } else if (up[1] < -0.55) {
      roof(s, s.r(0), mood);
    } else if (Math.abs(up[1]) < 0.45) {
      wall(s, s.r(0), mood);
    }
  }
}
