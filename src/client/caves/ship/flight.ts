// The ship leaving with him, at any moment of the scene `leave` (flight.data.ts): where it is, how it is turned, its
// ramp and its engines; and the camera that watches it go. Its way is drawn; how it leans comes of it, as a ship that
// hangs on its engines: they tilt first, its hull follows late, by as much as it is pushed.
import type { CavesDef } from '../../../shared/caves/types';
import { ROLE } from '../../../shared/kit';
import type { Vec3 } from '../../mesh';
import type { Off } from '../../dropship/legs';
import { ease, span } from '../../shape/ease';
import { through } from '../cast/track';
import type { View } from '../cast/types';
import type { Berth, Motion } from './index';
import {
  BUFFET,
  CUES,
  FAR,
  HAND,
  HYOKO_FLIES,
  KRIGARE_FLIES,
  LEGS_TUCK,
  RAMP_SHUTS,
  SLAM,
  SPIN,
  TERRAN_FLIES,
  WATCH,
} from './flight.data';
import type { Manner } from './flight.data';

type Stand = CavesDef['ship'];

/** How the ship of `role` flies. */
export const mannerOf = (role: number): Manner =>
  role === ROLE.HUNTER ? KRIGARE_FLIES : role === ROLE.NINJA ? HYOKO_FLIES : TERRAN_FLIES;

/** The rotors' turns by `t`: at the pace they had, then faster and faster to full power. */
const turnsAt = ({ full, up }: Manner['spin'], t: number): number => {
  const u = Math.min(t, up);
  return SPIN.idle * t + (full - SPIN.idle) * ((u * u) / (2 * up) + (t - u));
};
/** Its power, 0 as it waits to 1. */
export const powerAt = ({ spin }: Manner, t: number) => Math.min(1, Math.max(0, t / spin.up));

/** An unrest of three beats that never meet, within about [-1, 1]. */
export const unrest = (t: number, seed: number) =>
  0.5 * Math.sin(6.283 * t + seed) +
  0.32 * Math.sin(6.283 * 1.71 * t + 2.3 * seed) +
  0.18 * Math.sin(6.283 * 2.93 * t + 5.1 * seed);

/** Half the time a push is felt over, seconds. */
const FELT = 0.26;
/** What pushes it at `t`: ahead and to its right (m/s2), its speed (m/s), how fast it turns (rad/s). */
export const pushAt = (m: Pick<Manner, 'way' | 'heading'>, yaw0: number, t: number) => {
  const [a, b, c] = [t - FELT, t, t + FELT].map(s => through(m.way, s));
  const [x, z] = [0, 2].map(i => (a[i] - 2 * b[i] + c[i]) / FELT ** 2);
  const yaw = yaw0 + through(m.heading, t)[0];
  const [s, k] = [Math.sin(yaw), Math.cos(yaw)];
  return {
    ahead: -s * x - k * z,
    right: k * x - s * z,
    speed: Math.hypot(c[0] - a[0], c[2] - a[2]) / (2 * FELT),
    turn: (through(m.heading, t + FELT)[0] - through(m.heading, t - FELT)[0]) / (2 * FELT),
  };
};

/** |v|, round at zero. */
export const off = (v: number) => Math.sqrt(v * v + 1e-5) - Math.sqrt(1e-5);

/** Where the hull of `berth` is off where it stands, as its legs need it (dropship/legs.ts). */
export const offStand = (stand: Stand, { at, yaw, pitch = 0, roll = 0 }: Berth): Off => {
  const [x, y, z] = at.map((v, i) => v - stand.at[i]);
  const [s, c] = [Math.sin(stand.yaw), Math.cos(stand.yaw)];
  return { at: [c * x - s * z, y, s * x + c * z], yaw: yaw - stand.yaw, pitch, roll };
};

export const flightAt = (
  stand: Stand,
  t: number,
  role: number = ROLE.MARINE,
): { berth: Berth; motion: Motion & { tilt: readonly [number, number] } } => {
  const m = mannerOf(role);
  const { hull, pods, hunt } = m;
  const [x, y, z] = through(m.way, t);
  // The hover: it comes as the ground lets go of it, and speed steadies it.
  const free = ease(span(t, CUES.light, CUES.off + 0.25));
  const loose = free * (1 - 0.75 * ease(span(t, CUES.away - 0.2, CUES.over)));
  const n = (k: number, at = t) => unrest(at * hunt.rate, hunt.seed + 1.9 * k);
  const was = pushAt(m, stand.yaw, t - hull.lag);
  const next = pushAt(m, stand.yaw, t + pods.lead);
  const [lr, lp] = through(m.lets, t);
  const shake = m.rumble * powerAt(m, t) ** 2 * (1 - 0.6 * free);
  const since = t - CUES.shut;
  const slam = since > 0 ? SLAM.by * Math.exp(-SLAM.dies * since) * Math.sin(SLAM.rate * since) : 0;
  const pitch =
    lp +
    slam +
    shake * unrest(8.3 * t, 0.7) -
    hull.nose * Math.tanh(was.ahead / 20) -
    hull.speed * Math.tanh(was.speed / 25) +
    loose * hunt.lean * n(0);
  const roll =
    lr +
    shake * unrest(7.1 * t, 2.9) +
    hull.bank * Math.tanh(was.right / 20) +
    loose * hunt.lean * 1.25 * n(1);
  // On the ground still, it tips over the side that has not let go.
  const tipped = (m.stands.x * off(roll) + m.stands.z * off(pitch)) * (1 - ease(span(y, 0, 1.2)));
  const push =
    through(m.check, t)[0] +
    pods.push * Math.tanh(next.ahead / 16) +
    0.35 * pods.push * Math.tanh(next.speed / 25) +
    // They work against its unrest, a moment before it shows.
    loose * 2.6 * hunt.lean * n(0, t + 0.14);
  const twist = pods.twist * Math.tanh(next.turn / 1.6) + loose * 1.3 * hunt.lean * n(2);
  const berth: Berth = {
    at: [
      stand.at[0] + x + loose * hunt.drift * n(3),
      stand.at[1] + y + tipped + 0.6 * loose * hunt.drift * n(4) * ease(span(y, 0.3, 1.5)),
      stand.at[2] + z + loose * hunt.drift * n(5),
    ],
    yaw: stand.yaw + through(m.heading, t)[0] + 0.7 * loose * hunt.lean * n(6),
    pitch,
    roll,
  };
  return {
    berth,
    motion: {
      ramp: through(RAMP_SHUTS, t)[0],
      legs: { out: 1, fold: span(t, ...LEGS_TUCK), bears: 1, hull: offStand(stand, berth) },
      turns: turnsAt(m.spin, t),
      // To turn to its left the right engines push ahead, the left ones back.
      tilt: [push - twist, push + twist],
    },
  };
};

/** The ship as it is drawn from `eye`: no farther than the sky, smaller instead. */
export const seenFrom = (eye: Vec3, berth: Berth): Berth => {
  const to = berth.at.map((v, i) => v - eye[i]);
  const d = Math.hypot(...to);
  if (d <= FAR.from) {
    return berth;
  }
  const more = FAR.most - FAR.from;
  const near = FAR.from + more * (1 - Math.exp(-(d - FAR.from) / more));
  const k = near / d;
  return { ...berth, at: to.map((v, i) => eye[i] + k * v) as Vec3, k };
};

export const watchAt = (stand: Stand, t: number, role: number = ROLE.MARINE): View => {
  const [x, y, z, over] = through(WATCH, t);
  const seen = HAND.late.map(late => flightAt(stand, t - late, role).berth);
  const at = [0, 1, 2].map(i => seen.reduce((s, b) => s + b.at[i], 0) / seen.length);
  const { wash } = mannerOf(role);
  const high = flightAt(stand, t, role).berth.at[1] - stand.at[1];
  const blown =
    BUFFET.by * wash.much * powerAt(mannerOf(role), t) ** 2 * Math.exp(-high / BUFFET.high);
  const sway = (k: number) =>
    Math.sin(1.9 * t + 1.7 * k) +
    0.5 * Math.sin(4.3 * t + 2.9 * k) +
    (blown / HAND.turn) * unrest(4.7 * t, 1.1 + k);
  const eye = [x, y, z].map((v, i) => stand.at[i] + v + HAND.at * sway(i)) as Vec3;
  const to = [at[0] - eye[0], at[1] + over - eye[1], at[2] - eye[2]];
  return {
    at: eye,
    yaw: Math.atan2(-to[0], -to[2]) + HAND.turn * sway(3),
    pitch: Math.atan2(to[1], Math.hypot(to[0], to[2])) + HAND.turn * sway(4),
    roll: HAND.bank * (seen[1].roll ?? 0) + 0.6 * HAND.turn * sway(5),
    fov: HAND.fov,
  };
};
