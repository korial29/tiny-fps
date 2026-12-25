// The Dictator's fight heard, from the snapshots (docs/BOSS.md): each act he takes once, where he
// stands; the storm's bolts and his shock wave as they are drawn (boss/storm/ear.ts), his shell too
// (shell/hear.ts); the own player becoming his mark. In his chunk (dictator.ts), handed each snapshot by cue.ts.
import { ACT } from '../../../../shared/boss/data';
import type { BossState, Snapshot } from '../../../../shared/types';
import { hearShell } from '../../../boss/shell/ear';
import { hearStorm } from '../../../boss/storm/ear';
import { hunts } from '../../../hud/boss/logic';
import type { Vec3 } from '../../../mesh';
import { bossId } from '../../../survival/look';
import type { Audio } from '../../audio';
import { SOUND } from '../../sounds';
import { BOSS_SOUNDS, bossSamples } from './render';
import { createShellHearing } from './shell/hear';
import { createVolley } from './volley';

/** What the fight's sounds read of a snapshot. */
export interface Told {
  boss?: BossState;
  over: boolean;
  players: readonly Pick<Snapshot['players'][number], 'id' | 'x' | 'y' | 'z' | 'ground'>[];
}

/** Metres over his feet his blows are heard from. */
const CHEST = 1.2;

export interface Fight {
  /** Renders and banks one more of the sounds: false once all are in. */
  bank(): boolean;
  /** Hears a snapshot, for the player `me`. */
  see(s: Told, me: number): void;
}

export const createFight = (
  audio: Pick<Audio, 'play' | 'bank'>,
  random = Math.random,
  clock = () => performance.now() / 1000,
): Fight => {
  let banked = 0;
  /** What he did at the last snapshot, undefined before the first. */
  let last: BossState | undefined;
  /** On his way down to his knee: it is heard as it meets the floor. */
  let falling = false;
  /** This player is his mark, and was told so. */
  let marked = false;
  /** Cuts the wind-up's sound short. */
  let cut: (() => void) | undefined;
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
  return {
    bank() {
      const id = BOSS_SOUNDS[banked++];
      if (id !== undefined) {
        audio.bank(id, bossSamples(id));
      }
      return banked < BOSS_SOUNDS.length;
    },
    see({ boss, over, players }, me) {
      const was = last;
      last = over ? undefined : boss;
      if (!boss || over) {
        falling = marked = false;
        return;
      }
      if (boss.foe !== me) {
        marked = false;
      } else if (!marked && hunts(boss, me)) {
        marked = true;
        audio.play(SOUND.BOSS_MARK);
      }
      const him = players.find(p => p.id === bossId());
      if (!was || !him) {
        return;
      }
      const at: Vec3 = [him.x, him.y + CHEST, him.z];
      const { act } = boss;
      if (act !== was.act) {
        falling = act === ACT.KNEEL;
        // A knee or a stun takes the blow from him: no tell of a blow that does not come.
        if (act === ACT.KNEEL || act === ACT.BROKEN) {
          cut?.();
        }
        cut = undefined;
        if (act === ACT.WINDUP || act === ACT.AIM) {
          const told = act === ACT.AIM ? SOUND.BOSS_RUN : SOUND.BOSS_WIND;
          cut = audio.play(told, at) ?? undefined;
        } else if (act === ACT.BROKEN) {
          audio.play(SOUND.BOSS_TOLL, at);
        }
      }
      if (falling && him.ground) {
        falling = false;
        audio.play(SOUND.BOSS_KNEE, [him.x, him.y, him.z]);
      }
    },
  };
};
