// The balls that burst this frame (Balls.frame()), seen and heard: a grenade's fireball, a harpoon
// bolt's impact, a plasma or laser ball's splash. No DOM.
import { HARPOON, NADE, NADE_R } from '../../shared/constants/guns';
import { ninjaKind } from '../../shared/ninja/constants';
import { rocketOf } from '../../shared/rocket/shells';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import type { Audio } from '../sfx/audio';
import type { Burst } from './balls';
import type { Tracer } from '../beams';
import type { Effects } from '../play/effects';
import { exploded } from './rocket';
import { surface } from '../melt';
import { SOUND } from '../sfx/sounds';
import { IMPACT } from '../sfx/surface/data';
import { impact } from './impact';
import type { Struck } from './impact';

/**
 * Each of `bursts` where it burst, the own player `me` shaken by a grenade near him; a plasma ball
 * on a face heard by its material too, at `now` (ms), as `struck` keeps them apart.
 */
export const burstAll = (
  world: World,
  audio: Pick<Audio, 'play'>,
  tracer: Pick<Tracer, 'blast' | 'impact' | 'burst' | 'smoke' | 'rockets'>,
  fx: Pick<Effects, 'quake'>,
  me: PlayerState | undefined,
  bursts: Burst[],
  rate: () => number,
  now: number,
  struck: Struck,
) => {
  let rockets = 0;
  // The laser rifle's (power 0) burst red, with a deeper, louder thud.
  for (const [at, k, size = 1, d, gold, smoke] of bursts) {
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
    if (ninjaKind(k)) {
      // Steel biting where it struck: a spark, a dry tock.
      tracer.impact(at);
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
      audio.play(SOUND.HARPOON_HIT, at, 0.5, rate());
      continue;
    }
    // On a face, the plasma's pop a little lower, under the material's impact (none on a body or in
    // the air).
    const face = d && surface(world, at, d);
    tracer.burst(at, !k, false, face, gold);
    audio.play(SOUND.SPLASH, at, (k ? 0 : 2.3) + (face ? IMPACT.SPLASH_ON_FACE : 0), k ? 1 : 0.6);
    if (face) {
      impact(world, audio, face, now, struck);
    }
  }
};
