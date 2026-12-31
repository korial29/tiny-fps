// The ninja's repeating crossbow in combat (the user, 2026-12-31): its bolt loosed, burst, its reload
// heard, and the look it kicks. It sits in the rocket launcher's fields (shared/crossbow/): each
// place that reads those asks for the ninja first. No DOM.
import { RECOIL } from '../../shared/constants/guns';
import { CROSSBOW_RELOAD } from '../../shared/crossbow/constants';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import type { Tracer } from '../beams';
import { STRUCK } from '../marks/types';
import { surface } from '../melt';
import type { Vec3 } from '../mesh';
import { DRAWN, HIT, RELOAD, SHOT_STRAY, THUD, nextShot } from '../ninja/crossbow/sounds';
import type { Cue } from '../ninja/crossbow/sounds';
import type { Audio } from '../sfx/audio';
import { impact } from './impact';
import type { Struck } from './impact';
import { bodyAt, joltOf } from './pistol';
import type { Blade } from './types';

/** How far a bolt kicks the look up, five a second, and how hard it shakes the view (Effects.fire()): the laser rifle's, a little firmer. */
export const [CROSSBOW_KICK, CROSSBOW_SHAKE] = [0.5 * RECOIL, 1];

type Heard = Pick<Audio, 'play'>;

/** A cue at `at` (the own when not given), its pitch times `rate`. */
const cue = (audio: Heard, [sound, db, own, pitch]: Cue, at?: Vec3, rate = 1) =>
  audio.play(sound, at, at ? db : own, pitch * rate);

/** A bolt leaves the bow at `from`, heard at `at` (the own when not given): a small amber flash. */
export const loosed = (
  tracer: Pick<Tracer, 'flash'>,
  audio: Heard,
  from: Vec3,
  rate: number,
  at?: Vec3,
  /** False through its own scope: no weapon is drawn for the flash to sit on. */
  lit = true,
) => {
  if (lit) {
    tracer.flash(from, !at, 0, true);
  }
  cue(audio, nextShot(), at, 1 + SHOT_STRAY * (rate - 1));
};

/** A bolt burst at `at`, flying along `d`: a small amber burst, on one of `others` a jolt, on a face its mark. */
export const quarrelled = (
  world: World,
  tracer: Pick<Tracer, 'burst' | 'jolt' | 'marks'>,
  audio: Heard,
  at: Vec3,
  d: Vec3 | undefined,
  others: PlayerState[],
  rate: number,
  now: number,
  struck: Struck,
) => {
  const on = d && bodyAt(at, others);
  const face = d && !on ? surface(world, at, d) : undefined;
  tracer.burst(at, false, false, face, true);
  cue(audio, HIT, at, rate);
  if (on && d) {
    tracer.jolt(on.id, joltOf(on, at, d), at);
    cue(audio, THUD, at, rate);
  } else if (face && d) {
    tracer.marks?.hit(STRUCK.PLASMA, face.p, d);
    impact(world, audio, face, now, struck);
  }
};

type Reload = Pick<Blade, 'rocketed' | 'reload'>;
/** How far through its magazine's swap `p` is, 0 to 1; -1 out of one. */
const swapOf = (p: Reload) => (p.rocketed && p.reload ? 1 - p.reload / CROSSBOW_RELOAD : -1);

/** What the crossbow is heard doing between two frames of a ninja with it in hand, at `at` (the own when not given). */
export const handled = (audio: Heard, was: Reload, now: Reload, at?: Vec3) => {
  if (!was.rocketed) {
    cue(audio, DRAWN, at);
  }
  const [a, b] = [swapOf(was), swapOf(now)];
  RELOAD.forEach(([when, part]) => a < when && b >= when && cue(audio, part, at));
};
