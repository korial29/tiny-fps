// The page's runner as Kazehime (Fly.kaze, src/client/kaze/), in one of her looks, or as one of her shrines
// (Fly.shrine). A tree from before them draws the page's runner.
import type { kazeKit, loadKaze } from '../src/client/kaze/kit';
import type { LOOKS, setKaze, setShrine } from '../src/client/kaze/state';
import type { KazePose } from '../src/client/kaze/pose';
import type { CHAINS, JOINT } from '../src/client/kaze/data/joints';
import { axis } from '../src/client/rig';
import type { Config } from './shots-types';

const kit = Object.values(
  import.meta.glob<{ kazeKit: typeof kazeKit; loadKaze: typeof loadKaze }>(
    '../src/client/kaze/kit.ts',
    { eager: true },
  ),
)[0];
const state = Object.values(
  import.meta.glob<{
    LOOKS: typeof LOOKS;
    setKaze: typeof setKaze;
    setShrine: typeof setShrine;
  }>('../src/client/kaze/state.ts', { eager: true }),
)[0];
const joints = Object.values(
  import.meta.glob<{ JOINT: typeof JOINT; CHAINS: typeof CHAINS }>(
    '../src/client/kaze/data/joints.ts',
    { eager: true },
  ),
)[0];

/** Loads her model and builds it, before the page is ready. */
export const kazeReady = async (cfg: Config) => {
  if ((cfg.kaze || cfg.glory?.boss === 'kaze') && kit) {
    await kit.loadKaze();
    kit.kazeKit.steps?.().forEach(step => step());
  }
};

const turned = (degrees: number, way: [number, number, number] = [1, 0, 0]) =>
  axis(way, (degrees * Math.PI) / 180);
/** Her joints tried far from her rest: an arm up, one across, a fan shut, the cloth and the hair all blown to one side, a hand open. */
const tried = (): KazePose => {
  const { JOINT: J, CHAINS: C } = joints;
  const rot: KazePose['rot'][number][] = [];
  const Z: [number, number, number] = [0, 0, 1];
  rot[J.PELVIS] = turned(-14);
  rot[J.CHEST] = turned(25, [0, 1, 0]);
  rot[J.HEAD] = turned(-25, [0, 1, 0]);
  rot[J.SHOULDER_R] = turned(80, Z);
  rot[J.ELBOW_R] = turned(-30);
  rot[J.SHOULDER_L] = turned(55);
  rot[J.ELBOW_L] = turned(45, [0, 1, 0]);
  rot[J.FINGERS_L] = kit.kazeKit.hinged!(J.FINGERS_L, 45);
  rot[J.TIPS_L] = kit.kazeKit.hinged!(J.TIPS_L, 60);
  const blown = (list: readonly { j: readonly number[] }[], k: readonly number[]) =>
    list.forEach(({ j }) => j.forEach((n, i) => (rot[n] = turned(k[i], Z))));
  blown([C.under], [18, 16, 14]);
  blown(C.panels, [26, 22, 20]);
  blown(C.sleeves, [28, 22, 18]);
  blown(C.hair, [24, 20, 18, 16]);
  blown(C.locks, [20, 18, 14]);
  blown(C.ribbons, [16, -12, 18, 14]);
  rot[J.CIRCLE] = turned(20, Z);
  return { rot, fan: [1, 0] };
};

/** Makes the runner `id` Kazehime in the look `n` of LOOKS, or one of her shrines in its look `shrine`; past her looks, fallen, then her joints tried(). */
export const kazeSeen = (id: number, n?: number, shrine?: number) => {
  if (!state) {
    return;
  }
  state.setShrine(id, shrine);
  if (n === undefined) {
    state.setKaze(undefined);
  } else if (n < state.LOOKS.length) {
    state.setKaze(id, state.LOOKS[n]);
  } else {
    const down = n === state.LOOKS.length;
    state.setKaze(id, state.LOOKS[1], down ? kit.kazeKit.fallen!() : tried());
  }
};
