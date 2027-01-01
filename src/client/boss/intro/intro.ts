// The Jarl's cinematic on the page (docs/JARL.md): its clock, run on between the snapshots' words; its camera between the
// black bars; his own look held, and any key a skip. In the Jarl's chunk (jarl/jarl.ts). His model and his guards' play it
// by the time now() gives.
import { INTRO, filmed } from '../../../shared/boss/wave';
import { TICK_HZ } from '../../../shared/constants/core';
import type { BossState } from '../../../shared/types';
import { bars } from '../../caves/cast/bars';
import { createHold } from '../../caves/cast/hold';
import { through } from '../../caves/cast/track';
import type { View } from '../../caves/cast/types';
import type { Frame } from '../../play/state';
import { CAMERA } from './data';

/** What it changes of the frame before it is drawn. */
export type Seen = Pick<Frame, 'dt' | 'pov' | 'view' | 'pitch' | 'lens' | 'k' | 'third' | 'spy'>;
type Told = Pick<BossState, 'act' | 't'> | undefined;

export interface Intro {
  /** The keys the next step sends, `look` held (caves/cast/hold.ts). */
  keys(keys: number, look: { yaw: number; pitch: number }, boss: Told): number;
  /** Moves it on to this frame and puts the view at its camera; false when the last snapshot's boss plays none. */
  look(fr: Seen, boss: Told): boolean;
  /** Seconds into it, as look() left it; undefined when it does not play. */
  now(): number | undefined;
  destroy(): void;
}

/** The snapshots' clock is followed so fast (share of the gap a second), and taken at once when further off than this (s). */
const [FOLLOW, OFF] = [4, 0.3];

/** Where it is seen from, `t` seconds into it. */
export const viewAt = (t: number): View => {
  const [x, y, z, tx, ty, tz, fov] = through(CAMERA, t);
  const [dx, dy, dz] = [tx - x, ty - y, tz - z];
  const pitch = Math.atan2(dy, Math.hypot(dx, dz));
  return { at: [x, y, z], yaw: Math.atan2(-dx, -dz), pitch, roll: 0, fov };
};

export const createIntro = (): Intro => {
  const black = bars();
  const hold = createHold();
  let t: number | undefined;
  return {
    keys: (keys, look, boss) => hold.keys(keys, look, filmed(boss)),
    look(fr, boss) {
      const on = !!boss && filmed(boss);
      black.show(on);
      if (!on) {
        t = undefined;
        return false;
      }
      const at = (INTRO - boss.t) / TICK_HZ;
      const run = (t ?? at) + fr.dt;
      const gap = at - run;
      // Not begun, the room waiting for a first person, it stands at its first picture.
      t = at <= 0 || Math.abs(gap) > OFF ? at : run + gap * Math.min(1, fr.dt * FOLLOW);
      const { at: pov, yaw, pitch, roll, fov } = viewAt(t);
      // Seen from outside, himself too, where he stands.
      Object.assign(fr, { pov, view: yaw, pitch, third: true, k: 1, spy: undefined });
      fr.lens = { ...fr.lens, roll, fov };
      return true;
    },
    now: () => t,
    destroy() {
      hold.remove();
      black.remove();
    },
  };
};
