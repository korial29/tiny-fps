// The Dictator's fight on the host (boss/): who he is, his phase, his guards' waves and his health.
// No room here: room/boss.ts moves the bots and the bodies as this state says.
import { hash } from '../maths/hash';
import type { BossState, Strike } from '../types';
import { BUNKER_HP } from '.';
import { ACT, ATTACKERS, BOSS_HP, DICTATOR, GUARD_ROLES, PHASE, WAVES } from './data';

/** A player as the choice of the Dictator sees him: his team, whether a bot plays him, his join order. */
export interface Candidate {
  id: number;
  team: number;
  bot: boolean;
  /** The room's count of joins when he came in (Player.since): the lower, the earlier. */
  since: number;
}

/** The Dictator's fight, one match long. */
export class Throne {
  /** The match's seed, which draws the guards' classes (Rules.seed, 0 without one). */
  public readonly seed: number;
  /** The Dictator's id: blue's first bot in; -1 before he is chosen. */
  public boss = -1;
  /** PHASE: the throne, the saber, the bunker. */
  public phase: number = PHASE.THRONE;
  /** Phase 1's wave, from 1 to WAVES.length; 0 before the first. */
  public wave = 0;
  /** His health, BOSS_HP to 0: the fight is won at 0. Nothing gives it back. */
  public hp = BOSS_HP;
  /** The ids of this wave's guards in the room; a guard down stays down. */
  public guards: number[] = [];
  /** This wave's guards still to come in (room/boss.ts levy()). */
  public owed = 0;
  /** This wave's guards standing, counted by the room each tick (room/boss.ts reign()). */
  public left = 0;
  /** ACT, its ticks left (0: no end), and the id of the red he hunts, -1 for none. */
  public act: number = ACT.FIGHT;
  public t = 0;
  public foe = -1;
  /** His lightning about to fall. */
  public strikes: Strike[] = [];
  /** He stands where his phase puts him: false sends him there at the next tick. */
  public seated = false;

  public constructor(seed = 0) {
    this.seed = seed;
  }

  /** Keeps the Dictator while he plays on blue, else chooses its first bot in. True when he changed. */
  public appoint(players: readonly Candidate[]): boolean {
    if (players.some(p => p.id === this.boss && p.team === DICTATOR && p.bot)) {
      return false;
    }
    const was = this.boss;
    const first = players
      .filter(p => p.team === DICTATOR && p.bot && !this.guards.includes(p.id))
      .reduce<Candidate | undefined>((a, p) => (!a || p.since < a.since ? p : a), undefined);
    this.boss = first?.id ?? -1;
    this.seated &&= this.boss === was;
    return this.boss !== was;
  }

  /** The class of the `k`-th guard of this wave (ROLE), drawn from the match's seed. */
  public guardRole(k: number): number {
    return GUARD_ROLES[Math.floor(hash(this.seed, this.wave, k) * GUARD_ROLES.length)];
  }

  /**
   * One tick of phase 1, with `up` telling whether a guard stands: the first wave at the start, the
   * next one once this one is all in and all down, the saber once the last is. The guards who must
   * leave the room then (the wave beaten), else none.
   */
  public march(up: (id: number) => boolean): number[] {
    if (this.phase !== PHASE.THRONE || (this.wave && (this.owed || this.guards.some(up)))) {
      return [];
    }
    const out = this.guards;
    this.guards = [];
    if (this.wave >= WAVES.length) {
      [this.phase, this.seated] = [PHASE.SABER, false];
    } else {
      this.owed = WAVES[this.wave++];
    }
    return out;
  }

  /** A guard of this wave came in. */
  public enlisted(id: number): void {
    this.guards.push(id);
    this.owed = Math.max(0, this.owed - 1);
  }

  /**
   * `n` points of damage to the Dictator, after his armour: none on his throne. Under BUNKER_HP he
   * falls back to his bunker. True when his health has run out.
   */
  public hurt(n: number): boolean {
    if (this.phase === PHASE.THRONE || this.hp <= 0) {
      return false;
    }
    this.hp = Math.max(0, this.hp - n);
    if (this.phase === PHASE.SABER && this.hp <= BUNKER_HP) {
      [this.phase, this.seated] = [PHASE.BUNKER, false];
    }
    return this.hp === 0;
  }

  /** He is beaten: his health ran out. */
  public slain(): boolean {
    return this.hp <= 0;
  }

  /** The winner of a fight that is over: red with the Dictator beaten, else blue. */
  public winner(): number {
    return this.slain() ? ATTACKERS : DICTATOR;
  }

  /** The fight as Snapshot.boss tells it. */
  public wire(): BossState {
    return {
      phase: this.phase,
      wave: this.wave,
      left: this.left,
      hp: this.hp,
      act: this.act,
      t: this.t,
      foe: this.foe,
      strikes: this.strikes,
    };
  }

  /**
   * A new match: the throne again, no wave yet, his health whole. The last match's guards stay
   * listed, for the first wave's march() to send them out.
   */
  public reset(): void {
    [this.phase, this.wave, this.hp, this.owed, this.left] = [PHASE.THRONE, 0, BOSS_HP, 0, 0];
    this.seated = false;
  }
}
