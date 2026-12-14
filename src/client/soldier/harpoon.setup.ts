// The Hunter with the harpoon in both hands, played as a match draws him: the real physics at its
// tick, the state drawn between two of them, at any time step. His left arm is read frame by frame,
// as another player is drawn (seen()) and in his own view (own()).
import { SNAP_EVERY, TICK_HZ } from '../../shared/constants/core';
import { KITS, ROLE } from '../../shared/kit';
import { eyeHeight, move, spawn } from '../../shared/physics';
import { onWire } from '../../shared/protocol/input';
import type { PlayerState } from '../../shared/types';
import { createBody } from '../body/create';
import { kit } from '../classes/kit';
import { axes, grip } from '../gun/reload';
import { add, basis, dot, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { yard } from '../pose/report/yard';
import { JOINT as J, turn } from '../rig';
import type { Quat } from '../rig';
import { animate } from './animate';
import { stance } from './stance';
import type { Runner } from './types';

/** A move: its length in seconds, its speed along the yaw at the start, and at each tick the keys and the look. */
export interface Play {
  secs: number;
  speed?: number;
  keys: (k: number) => number;
  yaw?: (k: number) => number;
  pitch?: (k: number) => number;
  /** The ticks at which a bolt leaves. */
  shots?: number[];
}

/** The left palm's middle from its wrist (metres). */
const PALM = 0.12;

/** A frame drawn: its time step, his left elbow and wrist (metres, from his chest or his eye along his look), his forearm's turn, and where his left hand is in the harpoon's axes, from its grip (right, up, ahead): the palm's middle as the others see it, the wrist in his own view. */
export interface Frame {
  dt: number;
  elbow: Vec3;
  wrist: Vec3;
  fore: Quat;
  on: Vec3;
  /** How open his elbow is (degrees, 180 straight). */
  open: number;
  /** How far his hand is twisted about his forearm (degrees). */
  wrung: number;
}

/** A varying time step: 144 Hz to 30 Hz. */
export const UNEVEN = (i: number): number =>
  [1 / 60, 1 / 120, 1 / 30, 1 / 75, 1 / 144, 1 / 45][(i * 7) % 6];
export const STEADY = (): number => 1 / 60;

/** Plays the move, handing `draw` the state of each frame: between the last two states kept, one every `every` ticks. */
const through = (
  { secs, speed = 0, keys, yaw = () => 0, pitch = () => 0, shots = [] }: Play,
  step: (i: number) => number,
  every: number,
  draw: (p: PlayerState, dt: number) => void,
) => {
  const p = spawn(1, yard, 0, 0, KITS[ROLE.HUNTER]);
  Object.assign(p, { x: 0, y: 0, z: 80, yaw: yaw(0), blade: false, wield: false });
  Object.assign(p, { ammo: 12, mag: 1 });
  p.vx = Math.fround(-Math.sin(yaw(0)) * speed);
  p.vz = Math.fround(-Math.cos(yaw(0)) * speed);
  let [a, b] = [{ ...p }, { ...p }];
  let [tick, t] = [0, 0];
  for (let i = 0; t < secs; i++) {
    const dt = step(i);
    t += dt;
    while (tick < t * TICK_HZ) {
      a = b;
      for (let k = 0; k < every; k++, tick++) {
        const input = { keys: keys(tick), yaw: yaw(tick), pitch: pitch(tick), seq: 0 };
        move(p, onWire(input), yard, 0, [], KITS[ROLE.HUNTER]);
        p.shots += +shots.includes(tick);
      }
      b = { ...p };
    }
    const u = 1 - (tick - t * TICK_HZ) / every;
    const now = { ...b };
    for (const k of ['x', 'y', 'z', 'yaw', 'pitch'] as const) {
      const d = b[k] - a[k];
      now[k] = a[k] + (k == 'yaw' ? Math.atan2(Math.sin(d), Math.cos(d)) : d) * u;
    }
    draw(now, dt);
  }
};

/** `v` along the axes `to`. */
const along = (to: Vec3[], v: Vec3): Vec3 => [dot(v, to[0]), dot(v, to[1]), dot(v, to[2])];

const DEG = 180 / Math.PI;

/** How open the left elbow is, and how far the hand is twisted about the forearm. */
const bends = (pos: Vec3[], rot: Quat[]) => {
  const [up, down] = [J.ARM_L, J.HAND_L].map(j => sub(pos[j], pos[J.FOREARM_L]));
  const hand = turn(rot[J.HAND_L], [0, 0, 1]);
  const [x, , z] = (
    [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ] as Vec3[]
  ).map(a => dot(hand, turn(rot[J.FOREARM_L], a)));
  return {
    open: DEG * Math.acos(dot(up, down) / (Math.hypot(...up) * Math.hypot(...down))),
    wrung: DEG * Math.atan2(x, z),
  };
};

/** The move as another player sees it. The classes' chunk must be in. */
export const seen = (play: Play, step: (i: number) => number): Frame[] => {
  const book = new Map<number, Runner>();
  const looks = new Map([[1, { role: ROLE.HUNTER, body: 0, tone: 0, hair: 0 }]]);
  const out: Frame[] = [];
  through(play, step, SNAP_EVERY, (p, dt) => {
    animate(book, [p], dt, yard, undefined, undefined, new Map([[1, 0]]), looks);
    const { s, yaw } = stance(book.get(1)!);
    const pos = kit.hunter.hunterPose(s.pos, s.rot, [p.x, p.y, p.z], yaw);
    const from = (j: number) => along(basis(p.yaw, 0), sub(pos[j], pos[J.CHEST]));
    // The palm's middle in the harpoon's own axes, from the grip of the hand that holds it.
    const q = s.rot[J.HAND_R];
    const palm = add(pos[J.HAND_L], turn(s.rot[J.HAND_L], [0, -PALM, 0]));
    const on = along(axes(q), sub(palm, grip(pos[J.HAND_R], q)));
    out.push({
      dt,
      elbow: from(J.FOREARM_L),
      wrist: from(J.HAND_L),
      fore: [...s.rot[J.FOREARM_L]],
      on,
      ...bends(pos, s.rot),
    });
  });
  return out;
};

/** The move in his own view, the harpoon drawn before it is read (its first `from` seconds left out). */
export const own = (play: Play, step: (i: number) => number, from = 1.5): Frame[] => {
  const body = createBody(yard);
  body.wear(0, undefined, false, false, true);
  const out: Frame[] = [];
  let t = 0;
  through({ ...play, secs: play.secs + from }, step, 1, (p, dt) => {
    body.update(p, dt);
    body.aim([0, 0, 40]);
    const eye: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
    const s = body.pose(eye, p.yaw, p.pitch)!;
    t += dt;
    if (t < from) {
      return;
    }
    const see = (j: number) => along(basis(p.yaw, p.pitch), sub(s.pos[j], eye));
    const q = s.rot[J.HAND_R];
    const on = along(axes(q), sub(s.pos[J.HAND_L], grip(s.pos[J.HAND_R], q)));
    out.push({
      dt,
      elbow: see(J.FOREARM_L),
      wrist: see(J.HAND_L),
      fore: [...s.rot[J.FOREARM_L]],
      on,
      ...bends(s.pos, s.rot),
    });
  });
  return out;
};

/** The fastest a joint goes (m/s), the most its speed changes from one frame to the next (m/s), and the fastest the forearm turns (rad/s). */
export const worst = (f: Frame[], joint: 'elbow' | 'wrist') => {
  let [speed, jolt, turns] = [0, 0, 0];
  let last: Vec3 | undefined;
  for (let i = 1; i < f.length; i++) {
    const { dt } = f[i];
    const v = sub(f[i][joint], f[i - 1][joint]).map(d => d / dt) as Vec3;
    const [a, b] = [f[i - 1].fore, f[i].fore];
    const same = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]);
    speed = Math.max(speed, Math.hypot(...v));
    jolt = Math.max(jolt, last ? Math.hypot(...sub(v, last)) : 0);
    turns = Math.max(turns, (2 * Math.acos(Math.min(1, same))) / dt);
    last = v;
  }
  return { speed, jolt, turns };
};

/** The farthest the left hand goes on the harpoon from where it is at first (metres). */
export const slid = (f: Frame[]): number =>
  Math.max(...f.map(x => Math.hypot(...sub(x.on, f[0].on))));

/** How far a figure of the arm ranges over the move. */
export const range = (f: Frame[], of: (x: Frame) => number): number => {
  const all = f.map(of);
  return Math.max(...all) - Math.min(...all);
};
