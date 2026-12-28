// What the flak shotgun's shots look and sound like (the user, 2026-12-01): the flash of the
// barrel that fired (both for a double), its blast, and its shards and pellets landing. No DOM.
import { FLAK_PELLET, FLAK_SHARD, FLAK_SHARDS } from '../../shared/flak/constants';
import { RECOIL } from '../../shared/constants/guns';
import type { Audio } from '../sfx/audio';
import type { Burst } from './balls';
import type { Tracer } from '../beams';
import type { Vec3 } from '../mesh';
import type { World } from '../../shared/world';
import { surface } from '../melt';
import { STRUCK } from '../marks/types';
import { SOUND } from '../sfx/sounds';
import { IMPACT, SURFACE } from '../sfx/surface/data';
import { impact } from './impact';
import type { Struck } from './impact';
import { arms } from '../weapons/kit';

/** Whether a shot of the flak shotgun that put `n` balls in the air was both barrels' pellets (STRIKE.BUCK), not one barrel's shards. */
export const bucked = (n: number): boolean => n !== FLAK_SHARDS;

/** How far a shot of it throws the look up, in RECOIL's: one barrel, both. */
export const FLAK_KICK = [4, 8];
/** The own view's shake of a shot (Effects.fire()): its strength, as a hand cannon's. */
export const FLAK_SHAKE = [3.5, 6];
/** The pitch a shot of it throws the look up by, radians. */
export const kickOf = (buck: boolean): number => RECOIL * FLAK_KICK[+buck];

/**
 * The barrels that fired, as offsets along the gun's right (metres): both for a double; for one,
 * the right barrel first (front trigger), then the left, so the one that fired is told by the
 * shells left in the barrels after it.
 */
export const barrelsOf = (buck: boolean, shells: number): number[] => {
  /** The right barrel's offset along the gun's right, as it is drawn (metres): read here, as the gun's numbers come in `arms`. */
  const BARREL_X = arms.FLAK_MUZZLES[1][0];
  return buck ? [-BARREL_X, BARREL_X] : [shells ? BARREL_X : -BARREL_X];
};

/**
 * A shot of the flak shotgun: a hot flash at the muzzle of each barrel that fired, `at` the middle
 * of the muzzles, `right` the gun's right and `ahead` the way it points; its blast, heard at `where`
 * (the own one at the ear).
 */
export const blast = (
  tracer: Pick<Tracer, 'flak'>,
  audio: Pick<Audio, 'play'>,
  at: Vec3,
  [right, , ahead]: Vec3[],
  buck: boolean,
  shells: number,
  own: boolean,
  where?: Vec3,
) => {
  const off = barrelsOf(buck, shells).map(x => right.map(c => c * x) as Vec3);
  tracer.flak.fire(at, off, ahead, own);
  audio.play(buck ? SOUND.FLAK_BUCK : SOUND.FLAK_SHOT, where);
};

/** Metres of a pellet's line left behind where it burst. */
const STREAK_LEN = 3;

/** Seconds between two pings heard: eight shards bounce at once, one is enough. */
const PING_GAP = 0.04;

/**
 * The flak shotgun's shards and pellets where they bounced (`bounces`) and burst (`bursts`): steel
 * sparks and a pinpoint of light (Tracer.ricochet()), a metallic ping now and then; a burst on a
 * face of `world` heard by its material too (`struck` keeps them apart), under the ping, which it
 * replaces on metal (both ring). Returns the bursts that are not the flak shotgun's, for the
 * others' effects.
 */
export const landed = (
  world: World,
  tracer: Partial<Pick<Tracer, 'ricochet' | 'streak' | 'marks'>>,
  audio: Pick<Audio, 'play'>,
  bounces: Vec3[],
  bursts: Burst[],
  now: number,
  last: { ping: number; n: number },
  struck: Struck,
): Burst[] => {
  // Each ping a little off the last one's pitch, so that they do not drone.
  const ping = (at: Vec3, db: number) => {
    if (now - last.ping >= PING_GAP * 1000) {
      last.ping = now;
      audio.play(SOUND.FLAK_PING, at, db, 0.85 + 0.3 * ((last.n++ * 0.618) % 1));
    }
  };
  for (const at of bounces) {
    tracer.ricochet?.(at);
    ping(at, -4);
  }
  const rest: Burst[] = [];
  for (const b of bursts) {
    if (b[1] === FLAK_SHARD || b[1] === FLAK_PELLET) {
      tracer.ricochet?.(b[0], true);
      // A pellet leaves its line a moment from the muzzle it left (else back along its way):
      // the blast's cone is seen, not end on from the eye.
      const [at, , , d, , , from] = b;
      if (b[1] === FLAK_PELLET && (from || d)) {
        tracer.streak?.(from ?? ([0, 1, 2].map(i => at[i] - d![i] * STREAK_LEN) as Vec3), at);
      }
      const shard = b[1] === FLAK_SHARD;
      const face = d && surface(world, at, d);
      if (face) {
        tracer.marks?.hit(shard ? STRUCK.SHARD : STRUCK.PELLET, face.p, d);
      }
      const m = face
        ? impact(world, audio, face, now, struck, shard ? IMPACT.SHARD : IMPACT.PELLET)
        : -1;
      if (m !== SURFACE.METAL) {
        ping(at, shard ? -8 : -12);
      }
    } else {
      rest.push(b);
    }
  }
  return rest;
};
