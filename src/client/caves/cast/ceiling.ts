// `ceiling` (docs/CAVES.md "Scenes"): the brood crossing the roof of the crystals' hall over him, from a camera of its own.
// They hang and crawl as the players' own xenomorphs do under a ceiling (xeno/hang/), on ways laid out beforehand.
import { CEILING } from '../../../shared/constants/health';
import { ROLE } from '../../../shared/kit';
import { underside } from '../../../shared/physics/mount';
import { MODE, SIDE } from '../../../shared/types';
import type { Choice, PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';
import { CLOSE, NEAR } from '../../render/constants';
import type { Vec3 } from '../../mesh';
import type { Runner } from '../../soldier/types';
import { arms } from '../../weapons/kit';
import { BREATH, BROOD, CAMERA, EVEN, HEADING, PASS, SAMPLES, SWAY } from './ceiling.data';
import type { Crosser } from './ceiling.data';
import { HOST_LOOK, UP } from './host';
import { through } from './track';
import type { Act, View } from './types';

const LOOK: Choice = { ...HOST_LOOK, role: ROLE.XENO };
const RGB = [1, 1, 1];

/** The roof's height over the way of `c`, by the sample: the lowest rock near, then evened, so that it is never over the rock's own. */
export const roofOf = (world: World, { way }: Crosser): number[] => {
  const [from, to] = [way[0][0], way.at(-1)![0]];
  const mid = CAMERA[0][2];
  const own = Array.from({ length: Math.ceil((to - from) * SAMPLES) + 1 }, (_, i) => {
    const [x, z] = through(way, from + i / SAMPLES);
    return underside(world, x, z, mid) ?? mid;
  });
  const near = (list: number[], i: number) => list.slice(Math.max(0, i - EVEN), i + EVEN + 1);
  const low = own.map((_, i) => Math.min(...near(own, i)));
  return low.map((_, i) => {
    const some = near(low, i);
    return some.reduce((a, b) => a + b) / some.length;
  });
};

/** One of the brood at `t`, or nothing before it comes and once it is gone. */
export const crosserAt = (c: Crosser, roof: number[], t: number): PlayerState | undefined => {
  const { way, stops, look } = c;
  const from = way[0][0];
  if (t < from || t > way.at(-1)![0]) {
    return undefined;
  }
  const [x, z] = through(way, t);
  const speed = (h: number) => {
    const [a, b] = [through(way, t - h), through(way, t + h)];
    return [(b[0] - a[0]) / (2 * h), (b[1] - a[1]) / (2 * h)];
  };
  const [vx, vz] = speed(0.5 / 60);
  const [hx, hz] = speed(HEADING);
  const still = !!stops && t >= stops[0] && t <= stops[1];
  const [yaw, pitch] = still ? through(look!, t) : [Math.atan2(-hx, -hz), 0];
  const i = Math.min((t - from) * SAMPLES, roof.length - 1);
  const [a, b] = [roof[Math.floor(i)], roof[Math.ceil(i)]];
  return {
    ...UP,
    ...{ id: c.id, x, z, yaw, pitch, fists: true, ground: false, mode: MODE.CLING },
    ...{ wall: SIDE.CEILING, y: a + (b - a) * (i % 1) - CEILING.H },
    ...(still ? { vx: 0, vz: 0 } : { vx, vz }),
  };
};

/** The camera at `t`: its slow push, its breath, and the start it takes as the body goes over it. */
export const cameraAt = (t: number): View => {
  const [x, y, z, yaw, pitch, fov] = through(CAMERA, t);
  /** The `k`th of its own drifts, about -1 to 1: no two start together. */
  const breath = (k: number) =>
    BREATH.reduce(
      (sum, [period, share], i) =>
        sum + share * Math.sin((2 * Math.PI * t) / (period * (1 + 0.07 * k)) + 1.7 * k + 2.9 * i),
      0,
    ) / 1.6;
  const u = (t - PASS.at) / PASS.for;
  const start = u > 0 && u < 1 ? PASS.turn * Math.sin(Math.PI * u) * Math.sin(17 * u) : 0;
  return {
    at: [x + SWAY.at * breath(0), y + SWAY.at * 0.8 * breath(1), z + SWAY.at * 1.3 * breath(2)],
    yaw: yaw + SWAY.turn * breath(3) + start,
    pitch: pitch + SWAY.turn * 0.8 * breath(4) - 0.7 * start,
    roll: SWAY.roll * breath(5) + 0.6 * start,
    fov: fov + 0.4 * breath(6),
  };
};

export const createCeiling = (world: World): Act => {
  const roofs = BROOD.map(c => roofOf(world, c));
  const looks = new Map(BROOD.map(c => [c.id, LOOK]));
  const book = new Map<number, Runner>();
  return {
    view: cameraAt,
    draw({ v, pieces, eye, t, dt }) {
      const crowd = BROOD.flatMap((c, i) => crosserAt(c, roofs[i], t) ?? []);
      arms.animate(book, crowd, dt, world, undefined, [], undefined, looks);
      for (const p of crowd) {
        const d = Math.hypot(...([p.x - eye[0], p.y - eye[1], p.z - eye[2]] as Vec3));
        arms.soldier(v, book.get(p.id)!, RGB, d < CLOSE ? 3 : +(d < NEAR), false, false, pieces);
      }
    },
  };
};
