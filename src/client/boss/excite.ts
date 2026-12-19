// The crowd's excitement at the Dictator's fight, 0 to 1, from the snapshots: a calm BASE, a jump
// on each event (JUMP), falling back over TAU seconds; the win holds it at 1. The crowd's
// drawing reads it (no crowd sound: too much parasitic noise, the user, 2026-12-19). No DOM.
import { ATTACKERS, BOSS_DOWNS, PHASE } from '../../shared/boss/data';
import type { BossState, Snapshot } from '../../shared/types';
import { BASE, BIG_HIT, JUMP, TAU } from './data';
import type { Stir } from './data';

/** What a snapshot tells the crowd. */
export interface Seen {
  /** Snapshot.boss; undefined outside the fight, which stirs nothing. */
  boss: BossState | undefined;
  /** The player's side (red) standing: one fewer is one fallen. */
  up: number;
  /** The Dictator is beaten: the match is over with red's score. */
  won: boolean;
}

/** What snapshot `s` tells the crowd, `team` a player's team by id (the roster's). */
export const seenOf = (
  s: Pick<Snapshot, 'boss' | 'players' | 'over' | 'score'>,
  team: (id: number) => number | undefined,
): Seen =>
  s.boss
    ? {
        boss: s.boss,
        up: s.players.filter(p => p.hp > 0 && team(p.id) === ATTACKERS).length,
        won: s.over && s.score[ATTACKERS] >= BOSS_DOWNS,
      }
    : { boss: undefined, up: 0, won: false };

export interface Excitement {
  /** Hears a snapshot at `now` (seconds). */
  see(s: Seen, now: number): void;
  /** The level at `now` (seconds), 0 to 1. */
  level(now: number): number;
  /** Calls `f` on each event, with its kind and time: for the crowd's drawing, its wave on the win. */
  on(f: (stir: Stir, now: number) => void): void;
  /** The fight is won: the level stays at 1. */
  readonly won: boolean;
}

export const createExcitement = (): Excitement => {
  /** The level just after the last event, and when it was. */
  let top = BASE;
  let at = 0;
  let won = false;
  let last: BossState | undefined;
  let up = 0;
  const heard: ((stir: Stir, now: number) => void)[] = [];
  const level = (now: number) =>
    won ? 1 : BASE + (top - BASE) * Math.exp(-Math.max(0, now - at) / TAU);
  const stir = (s: Stir, now: number) => {
    top = Math.min(1, level(now) + JUMP[s]);
    at = now;
    if (s === 'win') {
      won = true;
    }
    for (const f of heard) {
      f(s, now);
    }
  };
  return {
    see({ boss, up: standing, won: beaten }, now) {
      if (!boss || won) {
        last = boss;
        up = standing;
        return;
      }
      if (beaten) {
        stir('win', now);
      } else if (!last) {
        // The fight's first sight: on his throne, the first wave starts.
        if (boss.phase === PHASE.THRONE) {
          stir('laugh', now);
        }
      } else {
        if (boss.phase !== last.phase) {
          stir('phase', now);
        } else if (boss.phase === PHASE.THRONE && boss.wave > last.wave) {
          stir('laugh', now);
        } else if (boss.left < last.left) {
          stir('guard', now);
        }
        if (last.hp - boss.hp >= BIG_HIT) {
          stir('hit', now);
        }
        if (standing < up) {
          stir('laugh', now);
        }
      }
      last = boss;
      up = standing;
    },
    level,
    on: f => void heard.push(f),
    get won() {
      return won;
    },
  };
};
