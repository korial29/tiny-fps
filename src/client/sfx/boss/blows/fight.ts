// The Dictator's fight heard, from the snapshots (docs/BOSS.md; hearing.ts): his blows told, each
// apart; the storm's bolts and his shock wave as they are drawn (boss/storm/ear.ts), his shell too
// (shell/hear.ts). In his chunk (dictator.ts), handed each snapshot by cue.ts.
import { ACT } from '../../../../shared/boss/data';
import { hearShell } from '../../../boss/shell/ear';
import { hearStorm } from '../../../boss/storm/ear';
import type { Vec3 } from '../../../mesh';
import { bossId } from '../../../survival/look';
import type { Audio } from '../../audio';
import { SOUND } from '../../sounds';
import { createHearing } from './hearing';
import type { Fight } from './hearing';
import { BOSS_SOUNDS, bossSamples } from './render';
import { createShellHearing } from './shell/hear';
import { createVolley } from './volley';

export const createFight = (
  audio: Pick<Audio, 'play' | 'bank'>,
  random = Math.random,
  clock = () => performance.now() / 1000,
): Fight => {
  const warn = createVolley(audio, () => SOUND.BOSS_WARN, random);
  const fall = createVolley(audio, () => SOUND.BOSS_BOLT, random);
  hearShell(createShellHearing(audio, random, clock));
  hearStorm(({ told, fell, wave }, eye) => {
    const now = clock();
    const at = (b: { x: number; y: number; z: number }): Vec3 => [b.x, b.y, b.z];
    if (told.length) {
      warn(told.map(at), eye, now);
    }
    if (fell.length) {
      fall(fell.map(at), eye, now);
    }
    if (wave) {
      audio.play(SOUND.BOSS_SHOCK, at(wave));
    }
  });
  return createHearing(audio, { ids: BOSS_SOUNDS, samples: bossSamples }, bossId, {
    tell({ boss: { act }, at }) {
      if (act !== ACT.WINDUP && act !== ACT.AIM) {
        return undefined;
      }
      return audio.play(act === ACT.AIM ? SOUND.BOSS_RUN : SOUND.BOSS_WIND, at) ?? undefined;
    },
  });
};
