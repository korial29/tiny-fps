// The page's runner as the Dreadnought (Fly.dread, src/client/dread/), in one of its looks, as it stands.
// A tree from before it draws the page's runner.
import type { dreadKit, loadDread } from '../src/client/dread/kit';
import type { LOOKS, setDread } from '../src/client/dread/state';
import type { DreadPose } from '../src/client/dread/pose';
import type { JOINT } from '../src/client/dread/data/joints';
import { axis } from '../src/client/rig';
import type { Config } from './shots-types';

const kit = Object.values(
  import.meta.glob<{ dreadKit: typeof dreadKit; loadDread: typeof loadDread }>(
    '../src/client/dread/kit.ts',
    { eager: true },
  ),
)[0];
const state = Object.values(
  import.meta.glob<{ LOOKS: typeof LOOKS; setDread: typeof setDread }>(
    '../src/client/dread/state.ts',
    { eager: true },
  ),
)[0];

const J = Object.values(
  import.meta.glob<{ JOINT: typeof JOINT }>('../src/client/dread/data/joints.ts', { eager: true }),
)[0]?.JOINT;

/** Loads its model and builds it, before the page is ready. */
export const dreadReady = async (cfg: Config) => {
  if ((cfg.dread || cfg.glory?.boss === 'dread') && kit) {
    await kit.loadDread();
    kit.dreadKit.steps?.().forEach(step => step());
  }
};

const turned = (degrees: number, way: [number, number, number] = [1, 0, 0]) =>
  axis(way, (degrees * Math.PI) / 180);
/** Its joints tried far from its stand: squat for the turning laser, its hull turned, racks open, fist shut, gun raised. */
const tried = (): DreadPose => {
  const rot: DreadPose['rot'][number][] = [];
  const hinge = kit.dreadKit.hinged!;
  rot[J.HULL] = turned(35, [0, 1, 0]);
  [rot[J.HIP_R], rot[J.HIP_L]] = [turned(-50), turned(-50)];
  [rot[J.KNEE_R], rot[J.KNEE_L]] = [turned(71.7), turned(71.7)];
  [rot[J.ANKLE_R], rot[J.ANKLE_L]] = [turned(-21.7), turned(-21.7)];
  [rot[J.RACK_R], rot[J.RACK_L]] = [turned(30), turned(30)];
  [rot[J.DOOR_R], rot[J.DOOR_L]] = [hinge(J.DOOR_R, 105), hinge(J.DOOR_L, 105)];
  [rot[J.SHOULDER_L], rot[J.ELBOW_L]] = [turned(40), turned(50)];
  [rot[J.SHOULDER_R], rot[J.ELBOW_R]] = [turned(30, [0, 0, 1]), turned(20)];
  for (const j of [J.FINGER_A, J.FINGER_B, J.FINGER_C]) {
    [rot[j], rot[j + 1]] = [hinge(j, 28), hinge(j + 1, 30)];
  }
  return { rot, lift: [0, -0.7, 0] };
};

/** Its front plates off it: one in the air, two on the floor before it. */
const shedding = (at: readonly [number, number, number]): DreadPose => ({
  rot: [],
  shed: [
    { plate: 0, at: [at[0] + 1.5, at[1] + 1.1, at[2] - 2], rot: turned(50, [0.6, 0.8, 0]) },
    { plate: 1, at: [at[0] - 1.6, at[1] + 0.2, at[2] - 2], rot: turned(80) },
    { plate: 2, at: [at[0], at[1] + 0.35, at[2] - 2.3], rot: turned(-150, [0, 1, 0]) },
  ],
});

/** Makes the runner `id` the Dreadnought in the look `n` of LOOKS, or nobody without; past them, its joints tried(), then its plates off it. */
export const dreadSeen = (
  id: number,
  n?: number,
  at: readonly [number, number, number] = [0, 0, 0],
) => {
  if (n === undefined || !state) {
    state?.setDread(undefined);
  } else if (n < state.LOOKS.length) {
    state.setDread(id, state.LOOKS[n]);
  } else {
    const off = n > state.LOOKS.length;
    state.setDread(id, state.LOOKS[off ? 2 : 1], off ? shedding(at) : tried());
  }
};
