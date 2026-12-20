// The landing's shell fire on the client (issue #964, docs/ASSAULT.md "Shell fire"), a chunk loaded
// with the landing's places (play/match.ts): the red mark on the sand and the rising whistle while
// a shell comes, its burst (the rocket's fireball and a spray of sand), the view shaken by the
// distance and the ears ringing near it, and the craters left for the round. The host deals the
// damage and the throw (room/shells.ts); this only shows them.
import { SHELL_R } from '../../../shared/assault/data';
import type { AssaultState, PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';
import type { Tracer } from '../../beams';
import { clear } from '../../combat/rocket';
import { glow } from '../../flag/flag';
import { place } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Effects } from '../../play/effects';
import { KIND } from '../../rocket/constants';
import type { Audio } from '../../sfx/audio';
import { SOUND } from '../../sfx/sounds';
import { SHELL_SOUNDS, shellSamples } from '../../sfx/shell/render';
import type { Out } from '../../verts';
import {
  FAR,
  LIFT,
  MARK_GLOW,
  MARK_PULSE,
  MARK_REACH,
  MARK_RED,
  RING_DB,
  SAND,
  SHAKE_R,
} from './data';
import { groundAxes, shellModel } from './model';
import { createShellWatch } from './watch';
import type { Spot } from './watch';

export interface Shells {
  /** The landing of the last snapshot, the own player and the time (ms): heard and felt. */
  frame(a: AssaultState | undefined, me: PlayerState | undefined, now: number): void;
  /** The mark of the shell coming and the round's craters near `eye`. */
  draw(o: Out, eye: Vec3, now: number): void;
}

/** The shake (Effects.quake()) a burst gives at `d` metres: 1 at it, none from SHAKE_R. */
export const shakeAt = (d: number): number => Math.max(0, 1 - d / SHAKE_R);

/** The ringing's level at `d` metres from a burst, dB; undefined from SHELL_R on (not heard). */
export const ringAt = (d: number): number | undefined =>
  d < SHELL_R ? RING_DB[0] + ((RING_DB[1] - RING_DB[0]) * d) / SHELL_R : undefined;

/** How bright the mark glows `k` into its warning at `t` seconds: brighter and pulsing faster to the hit. */
export const markGlow = (k: number, t: number): number => {
  const pulse = MARK_PULSE[0] + (MARK_PULSE[1] - MARK_PULSE[0]) * k;
  const base = MARK_GLOW[0] + (MARK_GLOW[1] - MARK_GLOW[0]) * k;
  return base * (0.75 + 0.25 * Math.sin(2 * Math.PI * pulse * t));
};

export const createShells = (
  world: World,
  audio: Pick<Audio, 'play' | 'bank'>,
  tracer: Pick<Tracer, 'rockets'>,
  fx: Pick<Effects, 'quake'>,
  random = Math.random,
): Shells => {
  for (const id of SHELL_SOUNDS) {
    audio.bank(id, shellSamples(id));
  }
  const model = shellModel();
  const watch = createShellWatch();
  const at = (s: Spot): Vec3 => [s.x, s.y, s.z];

  /** The sand thrown up round `p`: smoke puffs flung up and out, falling apart. */
  const spray = (p: Vec3) => {
    const { puffs } = tracer.rockets;
    const born = tracer.rockets.time();
    for (let i = 0; i < SAND.puffs; i++) {
      const a = 2 * Math.PI * random();
      const out = SAND.aside * random();
      const v: Vec3 = [
        Math.cos(a) * out,
        SAND.up[0] + (SAND.up[1] - SAND.up[0]) * random(),
        Math.sin(a) * out,
      ];
      const life = SAND.life[0] + (SAND.life[1] - SAND.life[0]) * random();
      const from: Vec3 = [p[0], p[1] + 0.2, p[2]];
      puffs.add(KIND.SMOKE, from, born, v, life, SAND.size[0], SAND.size[1], SAND.thick, random());
    }
  };

  return {
    frame(a, me, now) {
      const { come, burst } = watch.see(a, now);
      if (come) {
        audio.play(SOUND.SHELL_WHISTLE, at(come));
      }
      if (!burst) {
        return;
      }
      const p = at(burst);
      tracer.rockets.explode(clear(world, [p[0], p[1] + 0.6, p[2]]));
      spray(p);
      audio.play(SOUND.SHELL_BLAST, p, 0, 0.92 + 0.16 * random());
      if (!me || me.down) {
        return;
      }
      const d = Math.hypot(p[0] - me.x, p[1] - me.y - 1, p[2] - me.z);
      fx.quake(shakeAt(d));
      const ring = ringAt(d);
      if (ring !== undefined) {
        audio.play(SOUND.SHELL_RING, undefined, ring);
      }
    },
    draw(o, eye, now) {
      const near = (s: Spot) => Math.hypot(s.x - eye[0], s.y - eye[1], s.z - eye[2]) < FAR;
      for (const s of watch.craters()) {
        if (near(s)) {
          place(o, model.crater, [s.x, s.y + LIFT, s.z], groundAxes(world, s.x, s.z), [0, 0, 0], 1);
        }
      }
      const c = watch.coming(now);
      if (!c || !near(c[0])) {
        return;
      }
      const [s, k] = c;
      const axes = groundAxes(world, s.x, s.z);
      const g = markGlow(k, now / 1000);
      const p: Vec3 = [s.x, s.y + LIFT, s.z];
      let from = o.length;
      place(o, model.core, p, axes, [0, 0, 0], 1, MARK_RED);
      glow(o, from, g);
      from = o.length;
      place(o, model.reach, p, axes, [0, 0, 0], 1, MARK_RED);
      glow(o, from, g * MARK_REACH);
    },
  };
};
