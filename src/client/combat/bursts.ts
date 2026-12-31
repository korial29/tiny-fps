// The balls that burst this frame (Balls.frame()), seen and heard: a grenade's fireball, a harpoon
// bolt's impact, a plasma or laser ball's splash. No DOM.
import {
  CHARGE_MAX,
  DISK,
  DISK_RETURN,
  HARPOON,
  NADE,
  NADE_R,
  boltKind,
} from '../../shared/constants/guns';
import { QUARREL } from '../../shared/crossbow/constants';
import { ninjaKind } from '../../shared/ninja/constants';
import { rocketOf } from '../../shared/rocket/shells';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import type { Audio } from '../sfx/audio';
import type { Burst } from './balls';
import type { Tracer } from '../beams';
import type { Effects } from '../play/effects';
import { quarrelled } from './crossbow';
import { exploded } from './rocket';
import { surface } from '../melt';
import { STRUCK } from '../marks/types';
import { SOUND } from '../sfx/sounds';
import { IMPACT } from '../sfx/surface/data';
import { impact } from './impact';
import type { Struck } from './impact';
import { ROUND, bodyAt, joltOf, plasma } from './pistol';

/** The marks left on the world, times a plain one's (marks/data.ts): the harpoon's and the disc's cuts, a vehicle's or a bunker gun's burn, and what each step of a charge adds. */
const [HARPOON_MARK, DISK_MARK, BOLT_MARK, CHARGED_MARK] = [1.3, 1.6, 1.5, 0.3];

/**
 * Each of `bursts` where it burst, the own player `me` shaken by a grenade near him; a plasma ball
 * on a face heard by its material too, at `now` (ms), as `struck` keeps them apart.
 */
export const burstAll = (
  world: World,
  audio: Pick<Audio, 'play'>,
  tracer: Pick<
    Tracer,
    'blast' | 'impact' | 'burst' | 'jolt' | 'smoke' | 'rockets' | 'marks' | 'stir'
  >,
  fx: Pick<Effects, 'quake'>,
  me: PlayerState | undefined,
  bursts: Burst[],
  rate: () => number,
  now: number,
  struck: Struck,
  others: PlayerState[] = [],
) => {
  let rockets = 0;
  // The laser rifle's (power 0) burst red, with a deeper, louder thud.
  for (const b of bursts) {
    const [at, k, size = 1, d, gold, smoke] = b;
    if (rocketOf({ power: k })) {
      exploded(world, tracer, audio, fx, at, me, rockets++, rate());
      continue;
    }
    if (k === NADE && smoke) {
      // A ninja's smoke bomb: no fire, a cloud.
      tracer.smoke(at);
      audio.play(SOUND.NINJA_SMOKE, at, 1.5, rate());
      continue;
    }
    if (k === QUARREL) {
      quarrelled(world, tracer, audio, at, d, others, rate(), now, struck);
      continue;
    }
    if (ninjaKind(k)) {
      // Steel biting where it struck: a spark, a dry tock.
      tracer.impact(at);
      if (d && !bodyAt(at, others)) {
        tracer.marks?.hit(STRUCK.STEEL, at, d);
      }
      audio.play(SOUND.NINJA_HIT, at, -1, rate());
      continue;
    }
    if (k === NADE) {
      // A grenade: a fireball, a deep blast, and the view shaken within three radii of it; a
      // missile's `size` times as big.
      tracer.blast(at, size);
      audio.play(SOUND.BLAST, at, -0.9, 0.45);
      audio.play(SOUND.TACKLE, at, -2.1, 0.4);
      audio.play(SOUND.SPLASH, at, -3.4, 0.35);
      const d = me ? Math.hypot(at[0] - me.x, at[1] - me.y - 1, at[2] - me.z) : Infinity;
      fx.quake(Math.max(0, 1 - d / (3 * NADE_R * size)));
      continue;
    }
    if (k === HARPOON) {
      tracer.impact(at);
      if (d && !bodyAt(at, others)) {
        tracer.marks?.hit(STRUCK.STEEL, at, d, HARPOON_MARK);
      }
      audio.play(SOUND.HARPOON_HIT, at, 0.5, rate());
      continue;
    }
    // The pistol's on a body (the user, 2026-12-12): its splash and a spray of sparks, a thud under the
    // pop, and the body jolted the way the ball flew.
    const on = d && (!k || plasma(b) || boltKind(k)) ? bodyAt(at, others) : undefined;
    if (on && d && !k) {
      // The laser rifle's: the same, lighter, its thuds kept apart.
      tracer.burst(at, true);
      tracer.jolt(on.id, joltOf(on, at, d, ROUND.jolt), at, true);
      audio.play(SOUND.SPLASH, at, 2.3, 0.6);
      if (now - struck.body >= ROUND.gap) {
        struck.body = now;
        audio.play(SOUND.IMPACT_SOFT, at, ROUND.db, ROUND.rate * rate());
      }
      continue;
    }
    if (on && d) {
      tracer.burst(at, false, false, undefined, gold);
      tracer.jolt(on.id, joltOf(on, at, d), at);
      audio.play(SOUND.SPLASH, at, 1.5, 0.85 * rate());
      audio.play(SOUND.IMPACT_SOFT, at, 4, rate());
      continue;
    }
    // On a face, the plasma's pop a little lower, under the material's impact (none on a body or in
    // the air).
    const face = d && surface(world, at, d);
    tracer.burst(at, !k, false, face, gold);
    audio.play(SOUND.SPLASH, at, (k ? 0 : 2.3) + (face ? IMPACT.SPLASH_ON_FACE : 0), k ? 1 : 0.6);
    if (face) {
      const disk = k === DISK || k === DISK_RETURN;
      tracer.marks?.hit(
        disk ? STRUCK.STEEL : k && !boltKind(k) ? STRUCK.PLASMA : STRUCK.LASER,
        face.p,
        d,
        disk
          ? DISK_MARK
          : boltKind(k)
            ? BOLT_MARK
            : k <= CHARGE_MAX
              ? 1 + CHARGED_MARK * Math.max(0, k - 1)
              : 1,
      );
      impact(world, audio, face, now, struck);
    }
  }
};
