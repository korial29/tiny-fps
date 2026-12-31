// The sounds of the chief's specials rendered into samples (slam.ts, crescent.ts, whirl.ts), for the caves' chunk to bank (Audio.bank()). No DOM, no Web Audio.
import { SOUND } from '../../sounds';
import { RATE } from '../../synth';
import { seam } from '../../voices';
import { current } from '../current';
import type { Current } from '../current';
import { BLADE_FLIES, BURST, CUT, CUT_WIND, RETURN } from './crescent';
import { LOOP, LOOPS, PEAK } from './curves';
import { COMES, RING_RUNS, SLAM_BLOW, SLAM_LEAP, SLAM_WIND } from './slam';
import { fold } from './fold';
import { VANISH } from './vanish';
import { PASS, WHIRL_HIT, WHIRL_OFF, WHIRL_RUNS, WHIRL_WIND, WINDED } from './whirl';

const ONCE: Record<number, Current> = {
  [SOUND.CHIEF_SLAM_WIND]: SLAM_WIND,
  [SOUND.CHIEF_SLAM_LEAP]: SLAM_LEAP,
  [SOUND.CHIEF_SLAM]: SLAM_BLOW,
  [SOUND.CHIEF_CUT_WIND]: CUT_WIND,
  [SOUND.CHIEF_CUT]: CUT,
  [SOUND.CHIEF_RETURN]: RETURN,
  [SOUND.CHIEF_BURST]: BURST,
  [SOUND.CHIEF_WHIRL_WIND]: WHIRL_WIND,
  [SOUND.CHIEF_WHIRL_PASS]: PASS,
  [SOUND.CHIEF_WHIRL_HIT]: WHIRL_HIT,
  [SOUND.CHIEF_WHIRL_OFF]: WHIRL_OFF,
  [SOUND.CHIEF_WINDED]: WINDED,
  [SOUND.CHIEF_COMES]: COMES,
};
const HELD: Record<number, Current> = {
  [SOUND.CHIEF_RING]: RING_RUNS,
  [SOUND.CHIEF_BLADE]: BLADE_FLIES,
  [SOUND.CHIEF_WHIRL]: WHIRL_RUNS,
};

export const CHIEF_SOUNDS = [
  ...[ONCE, HELD].flatMap(o => Object.keys(o).map(Number)),
  SOUND.CHIEF_VANISH,
];
export const chiefSamples = (id: number): Float32Array =>
  id === SOUND.CHIEF_VANISH
    ? fold(VANISH, id * 9, PEAK)
    : HELD[id]
      ? seam(current(HELD[id], id * 9, LOOP), Math.round(LOOPS.seam * RATE))
      : current(ONCE[id], id * 9, PEAK);
