// The three watchtowers as they are drawn on their boxes (shared/fort/towers.ts): a round shaft drawn in at its
// waist, a corbelled platform behind a rolled parapet, a bell roof on round posts, and a big lamp hung under its
// front. The lamp comes in two pieces of their own, each about the pivot the rules know (Searchlight.at): the
// yoke, that turns about y, and the head, that turns to its pool. The beam is the renderer's.
import { LAMP_AIM, LAMP_HEAD } from './data';
import { TOWERS, WALL } from '../../shared/fort/data';
import { PLACES } from '../../shared/fort/places';
import type { Tower } from '../../shared/fort/towers';
import { towerTo } from '../../shared/fort/towers';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import type { Rim } from '../shape/rounded';
import { arc, dome, lid, ring, swept, tube } from '../shape/rounded';
import type { Ink } from '../yard/kit';
import { lamp } from '../yard/kit';
import { ARC } from './data';
import type { Stuff } from './stuff';

/** An outline in a tower's frame, (a, b), in the world. */
const placed = (t: Tower, plan: readonly Rim[]): Rim[] => {
  const to = towerTo(t);
  const o = to([0, 0, 0]);
  return plan.map(([a, b, n, m]) => {
    const [p, q] = [to([a, 0, b]), to([n, 0, m])];
    return [p[0], p[2], q[0] - o[0], q[2] - o[2]];
  });
};

/** The outline of its yard side: up the stairs' side from `b0`, round the front, back to the wall. */
const front = (t: Tower, b0: number): Rim[] => {
  const { r } = TOWERS;
  const n = ARC * 2;
  const bend = t.corner ? arc(0, 0, r, 0, Math.PI / 2, n) : arc(0, 0, r, 0, Math.PI, 2 * n);
  return placed(t, [
    [r, b0, 1, 0],
    ...bend,
    ...(t.corner ? [[-r, r, 0, 1] as const] : [[-r, -r, -1, 0] as const]),
  ]);
};

const tower = (s: Stuff, t: Tower) => {
  const { r, top, n, tread, w, rail, thick, eaves } = TOWERS;
  const to = towerTo(t);
  const [stone, trim] = [s.of('wall', 0.95), s.of('bunker', 1.05)];
  // The shaft, drawn in at its waist, then the corbel under the platform.
  swept(stone, front(t, -r), [
    [0.14, 0],
    [0.13, 0.5],
    [0.02, 0.9],
    [-0.1, 2.4],
    [-0.12, 3.6],
  ]);
  swept(trim, front(t, -r), [
    [-0.12, 3.6],
    [-0.06, 3.9],
    [0.08, 4.3],
    [0.14, 4.6],
    [0.14, 4.88],
    [0.06, 5],
    [-0.02, 5],
  ]);
  swept(trim, front(t, -r), [
    [-0.12, 1.95],
    [-0.03, 2.05],
    [-0.03, 2.25],
    [-0.12, 2.35],
  ]);
  // The platform, and the parapet from the stairs' head round to the wall.
  const floor = front(t, -r);
  const back = placed(t, [[-r, -r, 0, 0]]);
  lid(s.of('bunker', 0.9), [...floor, ...back], top + 0.002);
  const wall = front(t, w - r);
  swept(stone, wall, [
    [0, top],
    [0, top + rail - 0.16],
  ]);
  swept(trim, wall, [
    [0, top + rail - 0.16],
    [0.07, top + rail - 0.1],
    [0.08, top + rail],
    [0, top + rail + 0.07],
    [-thick / 2, top + rail + 0.09],
    [-thick, top + rail + 0.05],
    [-thick - 0.05, top + rail - 0.06],
    [-thick, top + rail - 0.14],
    [-thick, top],
  ]);
  // The parapet's round end by the stairs' head.
  tube(
    trim,
    [to([r - thick / 2, top, w - r]), to([r - thick / 2, top + rail + 0.05, w - r])],
    thick / 2 + 0.03,
    10,
  );
  // Round posts, and the bell over them.
  const post = r - thick / 2;
  const iron = s.of('iron', 0.85, TEX.STEEL);
  const feet: [number, number][] = [0.2, 0.8].map(k => [
    post * Math.cos(k * Math.PI),
    post * Math.sin(k * Math.PI),
  ]);
  for (const [a, b] of [...feet, [post, -r + 0.2], [-post, -r + 0.2]]) {
    tube(iron, [to([a, top + 0.9, b]), to([a, eaves + 0.05, b])], 0.08, 8);
  }
  const [x, , z] = to([0, 0, 0]);
  const plan = ring(x, z, r + 0.35, ARC * 4);
  lid(s.of('soot', 1.4, TEX.PAINT), plan.slice(0, -1), eaves + 0.06, false);
  swept(s.of('bunker', 0.95), plan, [
    [-0.12, eaves + 0.04],
    [0.02, eaves],
    [0.1, eaves + 0.09],
    [0.05, eaves + 0.2],
    [-0.08, eaves + 0.26],
  ]);
  swept(
    s.of('iron', 0.95, TEX.STEEL),
    plan,
    [
      [-0.08, eaves + 0.24],
      [-0.3, eaves + 0.56],
      [-0.72, eaves + 0.94],
      [-1.25, eaves + 1.28],
      [-1.75, eaves + 1.5],
      [-2.12, eaves + 1.62],
    ],
    true,
  );
  dome(iron, ring(x, z, 0.24, 10), eaves + 1.6, 0.34, 3);
  // A rail up the stairs, along the wall behind them.
  const rise = (k: number) => top - (top / n) * k;
  const rung = (k: number, h: number) => to([r + tread * k, rise(k) + h, 0.1 - r]);
  tube(
    iron,
    [to([r - 0.3, top + 0.95, 0.1 - r]), rung(0.4, 0.95), rung(n - 1, 0.95), rung(n - 0.7, 0.7)],
    0.045,
    6,
  );
  for (const k of [0.5, 4, 7.5, n - 1.2]) {
    tube(iron, [rung(k, 0), rung(k, 0.95)], 0.035, 5);
  }
  // Conduits up the wall behind, to the lamp.
  tube(
    s.of('soot', 1.5, TEX.PAINT),
    [
      to([0.6, WALL.top, -r + 0.1]),
      to([0.6, eaves - 0.2, -r + 0.12]),
      to([0.5, eaves - 0.02, -r + 0.4]),
      to([0.1, eaves - 0.02, TOWERS.lamp.out - 0.1]),
    ],
    0.035,
    5,
  );
};

/** A frame at `at` whose -z looks along `yaw`, then down by `pitch`. */
export const aimed = ([x, y, z]: Vec3, yaw: number, pitch = 0): ((p: Vec3) => Vec3) => {
  const [s, c, u, v] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
  return ([a, b, d]) => {
    const [h, e] = [b * v + d * u, d * v - b * u];
    return [x + a * c + e * s, y + h, z - a * s + e * c];
  };
};

/** The lamp's yoke, its pivot at `to`'s origin: a swivel under the roof, a round fork to the head's trunnions. Turns about y. */
export const lampYoke = (s: Stuff, to: (p: Vec3) => Vec3) => {
  const { r } = LAMP_HEAD;
  const up = TOWERS.eaves - TOWERS.lamp.y;
  const k: Ink = { ...s.of('iron', 1, TEX.STEEL), to };
  const e = r + 0.13;
  swept(k, ring(0, 0, 0.16, 12), [
    [0.02, up - 0.1],
    [0.08, up - 0.04],
    [0.08, up + 0.08],
  ]);
  tube(
    k,
    [
      [-e, -0.02, 0],
      ...arc(0, 0, e, Math.PI, 0, 12).map(([a, b]): Vec3 => [a, b * 0.92, 0]),
      [e, -0.02, 0],
    ],
    0.055,
    7,
  );
  for (const w of [-1, 1]) {
    tube(
      k,
      [
        [w * (r - 0.05), 0, 0],
        [w * (e + 0.09), 0, 0],
      ],
      0.09,
      8,
    );
    lid({ ...k, to: ([a, b, c]) => to([w * b, a, c]) }, ring(0, 0, 0.09, 8).slice(0, -1), e + 0.09);
  }
};

/** The lamp's head, its pivot at `to`'s origin, its glass to -z: a round back, a finned drum, a rolled rim, the glass. */
export const lampHead = (out: number[], s: Stuff, to: (p: Vec3) => Vec3) => {
  const { r, back, front: f, glow } = LAMP_HEAD;
  // Swept about its axis: its outline's (x, z) are the head's (x, y), its height the head's -z.
  const along = (p: Vec3) => to([p[0], p[2], -p[1]]);
  const plan = ring(0, 0, r, 20);
  const shell: Ink = { ...s.of('olive', 1.3, TEX.PAINT), to: along };
  const rim: Ink = { ...s.of('iron', 1.2, TEX.STEEL), to: along };
  swept(shell, plan, [
    [-r, -back - 0.02],
    [-r * 0.72, -back + 0.02],
    [-r * 0.36, -back + 0.12],
    [-r * 0.12, -back + 0.26],
    [-0.02, -0.12],
    [0, 0.05],
    [0, f - 0.12],
  ]);
  // Its fins, its rim, the deep of the rim round the glass.
  for (const y of [-0.12, 0, 0.12]) {
    swept(rim, plan, [
      [0, y - 0.03],
      [0.035, y - 0.012],
      [0.035, y + 0.012],
      [0, y + 0.03],
    ]);
  }
  swept(rim, plan, [
    [0, f - 0.14],
    [0.05, f - 0.08],
    [0.06, f + 0.02],
    [0.01, f + 0.06],
    [-0.05, f + 0.02],
    [-0.06, f - 0.05],
  ]);
  const glass = plan
    .slice(0, -1)
    .map(([x, z, n, m]): Vec3 => [x - 0.05 * n, z - 0.05 * m, -(f - 0.04)]);
  lamp(out, glass, [0, 0, 0], glow, to);
  // The bars that guard it.
  for (const x of [-0.24, 0, 0.24]) {
    const h = Math.sqrt((r - 0.04) ** 2 - x * x);
    tube(
      { ...rim, to },
      [
        [x, -h, -f - 0.01],
        [x, h, -f - 0.01],
      ],
      0.014,
      4,
    );
  }
};

/** The yaw and the pitch from a lamp to a point. */
export const aimAt = (at: Vec3, to: Vec3): [yaw: number, pitch: number] => {
  const [x, y, z] = [0, 1, 2].map(i => to[i] - at[i]);
  return [Math.atan2(-x, -z), Math.atan2(-y, Math.hypot(x, z))];
};

export const towers = (out: number[], s: Stuff) => {
  TOWERS.at.forEach(t => tower(s, t));
  // Turned to the middle of their ways until the renderer turns them.
  for (const { at, sweep } of PLACES.searchlights ?? []) {
    const [a, b] = [sweep[LAMP_AIM], sweep[LAMP_AIM + 1]];
    const [yaw, pitch] = aimAt(at, [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2]);
    lampYoke(s, aimed(at, yaw));
    lampHead(out, s, aimed(at, yaw, pitch));
  }
};
