// A boss's fight heard from the snapshots, whoever he is: each act once as it comes, where he stands,
// his knee as it meets the floor, his empty bar's toll, the own player becoming his mark; a tell cut
// short when his knee or his stun takes the blow from him. What his acts sound like is his own's to
// say (fight.ts the Dictator's, ../jarl/fight.ts the Jarl's).
import { RISE_SHOCK } from '../../../../shared/boss/acts';
import { ACT } from '../../../../shared/boss/data';
import type { BossState, Snapshot } from '../../../../shared/types';
import { hunts } from '../../../hud/boss/logic';
import type { Vec3 } from '../../../mesh';
import type { Audio } from '../../audio';
import { SOUND } from '../../sounds';
import type { Bank } from './common';

type Player = Snapshot['players'][number];

/** A player as the fight's sounds read him. */
export type Body = Pick<Player, 'id' | 'x' | 'y' | 'z' | 'ground'> &
  Partial<Pick<Player, 'hp' | 'armor' | 'yaw' | 'vx' | 'vz' | 'stun' | 'down' | 'exec' | 'lock'>>;

/** What the fight's sounds read of a snapshot. */
export interface Told {
  boss?: BossState;
  over: boolean;
  players: readonly Body[];
}

/** Metres over his feet his blows are heard from. */
const CHEST = 1.2;

/** The wire rounds an act's ticks up to this many less one more (protocol/boss.ts T_STEP). */
export const SLACK = 3;

export interface Fight {
  /** Renders and banks one more of the sounds: false once all are in. */
  bank(): boolean;
  /** Hears a snapshot, for the player `me`. */
  see(s: Told, me: number): void;
}

/** What a snapshot brought, for the boss's own sounds. */
export interface Scene {
  boss: BossState;
  /** The snapshot before it; undefined for the first with him. */
  was: BossState | undefined;
  him: Body;
  /** His chest. */
  at: Vec3;
  players: readonly Body[];
  me: number;
}

/** A boss's own part. */
export interface Part {
  /** An act that starts: what cuts its sound short, when it tells a blow. */
  tell(s: Scene): (() => void) | undefined;
  /** The acts the fight may start on (his order, his opening), their ticks, and their sounds: each heard once it runs, though the page may still be loading then. */
  starts?: readonly (readonly [act: number, ticks: number, id: number])[];
  /** The shock wave of his rise is heard from its ticks: the Dictator's comes with his drawn storm. */
  shock?: boolean;
  /** What his knee sounds like as it meets the floor, for this one; BOSS_KNEE without. */
  knee?(s: Scene): number;
  /** Metres over his feet his sounds come from; CHEST without. */
  chest?: number;
  /** Each snapshot with him standing, after tell(). */
  each?(s: Scene): void;
  /** He is gone, or the match is over. */
  end?(): void;
}

export const createHearing = (
  audio: Pick<Audio, 'play' | 'bank'>,
  { ids, samples }: Bank,
  /** His player id. */
  who: () => number | undefined,
  { tell, starts = [], shock, knee, chest = CHEST, each, end }: Part,
): Fight => {
  let banked = 0;
  /** What he did at the last snapshot, undefined before the first. */
  let last: BossState | undefined;
  /** On his way down to his knee: it is heard as it meets the floor. */
  let falling = false;
  /** This player is his mark, and was told so. */
  let marked = false;
  /** Those of his first acts that were heard. */
  const started = new Set<number>();
  /** Cuts the wind-up's sound short. */
  let cut: (() => void) | undefined;
  return {
    bank() {
      const id = ids[banked++];
      if (id !== undefined) {
        audio.bank(id, samples(id));
      }
      return banked < ids.length;
    },
    see({ boss, over, players }, me) {
      const was = last;
      last = over ? undefined : boss;
      if (!boss || over) {
        falling = marked = false;
        started.clear();
        if (was) {
          end?.();
        }
        return;
      }
      if (boss.foe !== me) {
        marked = false;
      } else if (!marked && hunts(boss, me)) {
        marked = true;
        audio.play(SOUND.BOSS_MARK);
      }
      const him = players.find(p => p.id === who());
      if (!him) {
        return;
      }
      const at: Vec3 = [him.x, him.y + chest, him.z];
      const scene = { boss, was, him, at, players, me };
      const { act } = boss;
      if (was && act !== was.act) {
        falling = act === ACT.KNEEL;
        // A knee or a stun takes the blow from him: no tell of a blow that does not come.
        if (act === ACT.KNEEL || act === ACT.BROKEN) {
          cut?.();
        }
        cut = tell(scene);
        if (act === ACT.BROKEN) {
          audio.play(SOUND.BOSS_TOLL, at);
        }
      }
      if (was && falling && him.ground) {
        falling = false;
        audio.play(knee?.(scene) ?? SOUND.BOSS_KNEE, [him.x, him.y, him.z]);
      }
      for (const [first, ticks, id] of starts) {
        // Not before it runs: the room stands still till a first person plays. Its first half is waited for, no more.
        const runs = act === first && boss.t < ticks && boss.t > ticks / 2;
        if (runs && !started.has(first) && audio.play(id, at)) {
          started.add(first);
        }
      }
      const gate = RISE_SHOCK + SLACK;
      if (shock && act === ACT.RISE && was?.act === act && was.t > gate && boss.t <= gate) {
        audio.play(SOUND.BOSS_SHOCK, [him.x, him.y, him.z]);
      }
      each?.(scene);
    },
  };
};
