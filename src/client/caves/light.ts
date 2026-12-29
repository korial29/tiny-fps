// The light in the caves: what each point of the rock gets from the glows and the sky, worked out once at load with
// the rock between them, and the glows themselves as lights of the frame, for their colours and for who walks by.
import { spanAt } from '../../shared/caves/layout';
import { ROCK } from '../../shared/caves/map.data';
import { ray } from '../../shared/world';
import type { World } from '../../shared/world';
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { meet } from './crystals/build';
import { BAKE, CLUSTERS, REACH } from './crystals/data';
import type { Cluster } from './crystals/data';
import { CLEARS, DAYBREAK, DAYLIGHTS, SHAFTS, dayOf, outOf } from './day/data';
import { add } from './dress/shapes';
import { DEEP, SUNK } from './dive/data';
import { drowned } from './flow/stretch';
import type { Light } from '../render/lights';
import { LIGHT } from '../render/lights';
import { BAKED, DARK, DAY, EYES, FADE, GLOWS, HUE, LAMP, LIT, LIVE } from './data';
import type { Glow } from './data';

/** A glow at its place: the foot of its wall, the way out of the wall, and where its light hangs. */
export interface Lamp {
  glow: Glow;
  foot: Vec3;
  out: Vec3;
  at: Vec3;
  /** The great crystals it is in (crystals/), which grow the way `out`. */
  great?: Cluster;
}

/** The foot of the wall nearest to (x, z) on the floor there, and the way out of it. */
export const footOf = ([x, y, z]: Vec3): { foot: Vec3; out: Vec3 } => {
  const open = (a: number, b: number) => {
    const s = spanAt(a, y + 1.2, b);
    return s && s[0] <= y + 1 ? s : undefined;
  };
  let [cx, cz] = [x, z];
  // A place given inside the rock: back to the nearest air.
  for (let r = 0.25; !open(cx, cz) && r < 4; r += 0.25) {
    for (let a = 0; a < 16 && !open(cx, cz); a++) {
      [cx, cz] = [x + r * Math.cos((a * Math.PI) / 8), z + r * Math.sin((a * Math.PI) / 8)];
    }
  }
  for (let r = 0.25; r < 5; r += 0.25) {
    for (let a = 0; a < 16; a++) {
      const [dx, dz] = [Math.cos((a * Math.PI) / 8), Math.sin((a * Math.PI) / 8)];
      if (!open(cx + dx * r, cz + dz * r)) {
        const [fx, fz] = [cx + dx * (r - 0.3), cz + dz * (r - 0.3)];
        return { foot: [fx, open(fx, fz)?.[0] ?? y, fz], out: [-dx, 0, -dz] };
      }
    }
  }
  return { foot: [cx, open(cx, cz)?.[0] ?? y, cz], out: [1, 0, 0] };
};

/** A great crystals' cluster's lamp, a third of the way up them. */
const greatOf = (c: Cluster): Lamp => {
  const glow: Glow = { at: c.at, kind: 'crystal', hue: c.hue, range: REACH, power: c.bake ?? BAKE };
  let [foot, out] = [c.at, [0, 1, 0] as Vec3];
  if (c.on === 'foot') {
    const f = footOf(c.at);
    // Up along the wall, a little off it.
    [foot, out] = [f.foot, unit([f.out[0] * 0.3, 1, f.out[2] * 0.3])];
  } else {
    const m = meet(c.at, c.to!);
    if (m) {
      // Off a wall, up it or down it in turn: none points at him as a star does.
      const up = m.n[1] < -0.6 ? 0 : Math.floor(c.h * 5) % 2 ? 0.9 : -0.6;
      [foot, out] = [m.p, unit([m.n[0], m.n[1] + up, m.n[2]])];
    }
  }
  return { glow, foot, out, at: add(foot, out, 0.35 * c.h + 0.3), great: c };
};

export const lampsOf = (): Lamp[] => [
  ...GLOWS.map((glow): Lamp => {
    const { foot, out } = footOf(glow.at);
    const at: Vec3 = [foot[0] + out[0] * LAMP.off, foot[1] + LAMP.up, foot[2] + out[2] * LAMP.off];
    return { glow, foot, out, at };
  }),
  ...CLUSTERS.map(greatOf),
  ...DEEP.map(greatOf),
];

/** The ways up to look for the sky, and round a point for the rock that shades it. */
const UPS: Vec3[] = [
  [0, 1, 0],
  [0.45, 0.89, 0],
  [-0.45, 0.89, 0],
  [0, 0.89, 0.45],
  [0, 0.89, -0.45],
];

/** Metres up each of UPS looked at before a ray is cast. */
const STEPS = [2, 5, 1, 9, 14, 20];

/** Whether nothing but air is between two points, looked at every 0.4 m: rock is never thinner. */
const sees = (a: Vec3, b: Vec3) => {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.4);
  for (let i = 0; i < n; i++) {
    const t = i / n;
    if (!spanAt(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)) {
      return false;
    }
  }
  return true;
};

/** The pools of sun under the shafts, as lamps: the light they give back round them. */
const POOLS = SHAFTS.map(({ mouth: [x, y, z], foot, lean, back }) => ({
  at: [x + lean[0] * (foot - y), foot + 1.4, z + lean[1] * (foot - y)] as Vec3,
  ...back,
}));

/** The light, 0 to 2, of a point `p` of the rock facing `n`. */
export const litOf = (w: World, lamps: readonly Lamp[]) => {
  // The lamps by the squares they reach, 8 m a side.
  const near = new Map<string, Lamp[]>();
  const key = (x: number, z: number) => `${Math.floor(x / 8)},${Math.floor(z / 8)}`;
  for (const l of lamps) {
    const r = l.glow.range;
    for (let x = Math.floor((l.at[0] - r) / 8); x <= (l.at[0] + r) / 8; x++) {
      for (let z = Math.floor((l.at[2] - r) / 8); z <= (l.at[2] + r) / 8; z++) {
        near.set(`${x},${z}`, [...(near.get(`${x},${z}`) ?? []), l]);
      }
    }
  }
  return (p: Vec3, n: Vec3): number => {
    const o: Vec3 = [p[0] + n[0] * 0.3, p[1] + n[1] * 0.3, p[2] + n[2] * 0.3];
    // How closed in it is: a corner is darker.
    let free = 0;
    for (const [a, b, c] of [
      [0.6, 0, 0],
      [-0.6, 0, 0],
      [0, 0.6, 0],
      [0, -0.6, 0],
      [0, 0, 0.6],
      [0, 0, -0.6],
    ]) {
      free += spanAt(o[0] + a, o[1] + b, o[2] + c) ? 1 : 0;
    }
    const shade = 0.55 + 0.5 * Math.min(1, free / 5);
    // Under the water the crystals are the light.
    let l = DARK * (1 + 0.35 * n[1]) * (drowned(p) ? SUNK : 1);
    for (const { at, glow } of near.get(key(p[0], p[2])) ?? []) {
      const d = [0, 1, 2].map(k => at[k] - p[k]);
      const len = Math.hypot(...d);
      if (len >= glow.range) {
        continue;
      }
      const cos = (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / (len || 1);
      const k = (1 - len / glow.range) ** 1.2 * (0.35 + 0.65 * Math.max(0, cos));
      if (k > 0.02 && sees(o, at)) {
        l += BAKED * glow.power * k;
      }
    }
    for (const { at, range } of POOLS) {
      const len = Math.hypot(at[0] - p[0], at[1] - p[1], at[2] - p[2]);
      if (len < range && sees(o, at)) {
        l += 0.6 * (1 - len / range) ** 1.5;
      }
    }
    // The sky it sees; nothing high up for most of the caves.
    let sky = 0;
    for (const u of UPS) {
      // Rock on the way, most often: no ray to cast.
      if (
        STEPS.some(d => {
          const y = o[1] + d * u[1];
          return y < ROCK.y[1] - 0.1 && !spanAt(o[0] + d * u[0], y, o[2] + d * u[2]);
        })
      ) {
        continue;
      }
      sky +=
        u[1] * n[1] + u[0] * n[0] + u[2] * n[2] > -0.2 && ray(w, o, u, 60) >= ROCK.y[1] - o[1]
          ? 0.2
          : 0;
    }
    return Math.min(1.9, (l + DAY * sky) * shade);
  };
};

/** The glows' lights near the eye, refilled each frame: the list and its lights are the same from one to the next. */
export const createLights = (lamps: readonly Lamp[]): ((eye: Vec3) => readonly Light[]) => {
  const live = lamps.filter(l => !l.great || l.great.power);
  const all = live.map(({ glow, at, great }) => {
    const full = HUE[glow.hue].map(c => c * (great ?? glow).power * LIVE) as Vec3;
    const light: Light = {
      kind: LIGHT.POINT,
      p: at,
      d: [0, -1, 0],
      cone: 0,
      range: glow.range,
      color: [...full],
      shadow: false,
    };
    return { light, full, d: 0 };
  });
  for (const { at, range, color } of POOLS) {
    const light: Light = {
      ...{ kind: LIGHT.POINT, p: at, d: [0, -1, 0], cone: 0, range },
      ...{ color: [...color], shadow: false },
    };
    all.push({ light, full: color, d: 0 });
  }
  const eyes: Light = {
    kind: LIGHT.POINT,
    p: [0, 0, 0],
    d: [0, -1, 0],
    cone: 0,
    range: EYES.range,
    color: [...EYES.color],
    shadow: false,
  };
  const days = DAYLIGHTS.map(({ p, range, over, then, color }) => ({
    light: {
      kind: LIGHT.POINT,
      p: [...p],
      d: [0, -1, 0],
      cone: 0,
      range,
      color: [0, 0, 0],
      shadow: false,
    } as Light,
    full: color,
    from: { p, range },
    over,
    then,
  }));
  const out: Light[] = [];
  return eye => {
    for (const l of all) {
      const [x, y, z] = l.light.p;
      // A floor over or under him counts twice, the rock is between; one that carries far counts from afar.
      l.d = Math.hypot(x - eye[0], 2 * (y - eye[1]), z - eye[2]) - 1.3 * l.light.range;
    }
    all.sort((a, b) => a.d - b.d);
    out.length = 0;
    eyes.p = [eye[0], eye[1] + 0.2, eye[2]];
    out.push(eyes);
    // The day's first, in the place of the farthest glows.
    const day = eye[1] > 33.5 ? Math.max(0, dayOf(eye) - 0.4) / 0.6 : 0;
    const lit = day ? LIT - days.length : LIT;
    if (day) {
      const [a, b] = DAYBREAK;
      const past = Math.max(0, Math.min(1, (eye[0] - a) / (b - a)));
      const u = Math.max(
        0,
        Math.min(1, (outOf(eye[0], eye[2]) - CLEARS[0]) / (CLEARS[1] - CLEARS[0])),
      );
      const there = u * u * (3 - 2 * u);
      for (const { light, full, from, over, then } of days) {
        for (let c = 0; c < 3; c++) {
          light.color[c] = full[c] * day;
          const high = eye[c] + over.p[c];
          light.p[c] = from.p[c] + (high + (then.p[c] - high) * there - from.p[c]) * past;
        }
        const range = over.range + (then.range - over.range) * there;
        light.range = from.range + (range - from.range) * past;
        out.push(light);
      }
    }
    const end = all[lit]?.d ?? Infinity;
    for (let i = 0; i < lit && i < all.length; i++) {
      const { light, full, d } = all[i];
      const k = Math.min(1, (end - d) / FADE);
      if (k > 0) {
        for (let c = 0; c < 3; c++) {
          light.color[c] = full[c] * k;
        }
        out.push(light);
      }
    }
    return out;
  };
};
