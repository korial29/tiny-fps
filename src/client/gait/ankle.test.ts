import { describe, expect, it } from 'vitest';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createGait } from './create';
import { JOINT as J, solve, turn } from '../rig';
import { FLEX } from './constants';

const DT = 1 / 120;
/** Frames after a foot leaves the ground: the ankle eases to its limit as the swing begins. */
const LIFT = 20;
const SIDES = [
  [J.SHIN_L, J.FOOT_L],
  [J.SHIN_R, J.FOOT_R],
];

const state = (vz: number): PlayerState =>
  ({
    id: 1,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: -vz,
    yaw: 0,
    pitch: 0,
    ground: true,
    mode: MODE.GROUND,
    hp: 5,
    ammo: -1,
  }) as PlayerState;

/** Runs straight ahead (yaw 0 faces -z) and gives, per frame and foot, the ankle's flex and height. */
const run = (v: number, secs = 4) => {
  const g = createGait();
  const p = state(v);
  const out: { flex: number; y: number; pitch: number; foot: number; air: number }[] = [];
  const up = [0, 0];
  for (let t = 0; t < secs; t += DT) {
    p.z -= v * DT;
    g.update(p, DT);
    const { pos, rot } = solve(g.pose());
    SIDES.forEach(([s, f], foot) => {
      const d = [pos[f][0] - pos[s][0], pos[f][1] - pos[s][1], pos[f][2] - pos[s][2]];
      const fw = turn(rot[f], [0, 0, -1]);
      // In the plane of travel: the angle between the foot's forward axis and the shin, past square.
      const flex =
        Math.acos(
          (fw[1] * d[1] + fw[2] * d[2]) / (Math.hypot(fw[1], fw[2]) * Math.hypot(d[1], d[2])),
        ) -
        Math.PI / 2;
      up[foot] = pos[f][1] > 0.12 ? up[foot] + 1 : 0;
      out.push({ flex, y: pos[f][1], pitch: Math.asin(fw[1]), foot, air: up[foot] });
    });
  }
  return out;
};

describe('ankle', () => {
  for (const v of [6, 9]) {
    it(`does not fold a foot in the air toward the shin at ${v} m/s`, () => {
      // From the second on: the first frames start the gait from standing.
      const frames = run(v).slice((1 / DT) * 2);
      // Whole swing: easing in as the foot leaves; master folds it by 1.27 rad here.
      expect(Math.max(...frames.filter(f => f.air > 0).map(f => f.flex))).toBeLessThan(0.6);
      const air = frames.filter(f => f.air > LIFT);
      expect(air.length).toBeGreaterThan(50);
      expect(Math.max(...air.map(f => f.flex))).toBeLessThanOrEqual(FLEX + 0.05);
    });
  }

  for (const v of [1.6, 6, 9]) {
    it(`keeps the foot's pitch continuous at ${v} m/s`, () => {
      // From the second on, as above.
      const frames = run(v).slice((1 / DT) * 2);
      let worst = 0;
      // The frames of the two feet alternate: a foot's previous frame is two back.
      for (let i = 2; i < frames.length; i++) {
        worst = Math.max(worst, Math.abs(frames[i].pitch - frames[i - 2].pitch));
      }
      // The heel roll at toe-off turns the foot 0.1 to 0.23 rad a frame at speed; a jump is 0.5 or more.
      expect(worst).toBeLessThan(0.25);
    });
  }
});
