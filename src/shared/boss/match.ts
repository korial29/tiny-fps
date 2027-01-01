// A boss's fight on the host (boss/): who he is (kinds.ts), his phase, the Dictator's guards' waves, his
// bars, and what he does (ACT): his posture and his knee, the stun of an empty bar, the execution and the
// rise into the next phase. No room here: room/boss.ts moves the bots and the bodies as this state
// says, room/boss/ plays each phase's own acts.
import type { BossState, Strike } from '../types';
import { barOf } from '.';
import {
  BROKEN,
  BROKEN_FIRST,
  BROKEN_LAST,
  EXECUTED,
  HOVER,
  KNEEL,
  KNEEL_GAP,
  KNEEL_HURT,
  ORBS_HURT,
  POSTURE,
  POSTURE_BOT,
  POSTURE_CALM,
  POSTURE_DRAIN,
  RISE,
  SPARE,
  WAIT_MOST,
  STONE_BURST,
} from './acts';
import { captaincy } from '../caves/chief/state';
import type { Captaincy } from '../caves/chief/state';
import { ROLE } from '../kit';
import { ACT, ATTACKERS, DICTATOR, PHASE } from './data';
import { WAKE } from './dread/data';
import { dread, dreadWire, halt } from './dread/state';
import type { Dread } from './dread/state';
import { hunt } from './hunt';
import type { Hunt } from './hunt';
import { BARE_HURT, ROAR } from './jarl/data';
import { FALLEN, KNEEL_KAZE, ROUNDS, SHRINE, SUMMON, AIR } from './kaze/data';
import { kaze, kazeWire, lull } from './kaze/state';
import type { Kaze } from './kaze/state';
import { drop, jarlWire, raid } from './jarl/state';
import type { Raid } from './jarl/state';
import { BOSSES } from './kinds';
import type { BossKind } from './kinds';
import { bursts, chip, hush, shell } from './shell';
import type { Shell } from './shell';
import { spell } from './storm';
import type { Spell } from './storm';
import { HELD_MOST, ORDER, waving } from './wave';

/** A player as the choice of the Dictator sees him: his team, whether a bot plays him, his join order. */
export interface Candidate {
  id: number;
  team: number;
  bot: boolean;
  /** The room's count of joins when he came in (Player.since): the lower, the earlier. */
  since: number;
}

/** A boss's fight, one match long: the Dictator's, the Jarl's, the Dreadnought's or Kazehime's (`kind`). */
export class Throne {
  /** The match's seed, which draws his patterns (Rules.seed, 0 without one). */
  public readonly seed: number;
  /** Who is fought (Rules.boss). */
  public readonly kind: BossKind;
  /** The Dictator's id: blue's first bot in; -1 before he is chosen. */
  public boss = -1;
  /** PHASE: the throne, the saber, the storm, the shell; the Jarl's hunt and rage; the Dreadnought's fortress and core; Kazehime's summoning and eye. */
  public phase: number;
  /** His guards' wave, from 1 to his Boss.waves' count; 0 before the first. */
  public wave = 0;
  /** The health left of his phase's bar (barOf()). */
  public hp: number;
  /** The ids of this wave's guards in the room; a guard down stays down. Kazehime's: her three priests, then their shrines' bodies. */
  public guards: number[] = [];
  /** This wave's guards still to come in (room/boss.ts levy()). */
  public owed = 0;
  /** The guards' chief, who leads the last wave (room/boss/captain.ts; the user, 2026-12-31). */
  public captain: Captaincy = captaincy();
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
  /** His look, fixed as a WINDUP or an AIM starts until the blow is over, radians. */
  public aim = 0;
  /** He is off the floor, moved by room/boss/flight.ts, not by the physics. */
  public air = false;
  /** Red killed him: the fight is won. */
  public fallen = false;
  /** His posture (POSTURE breaks it), the ticks since the last hit, and those it does not fill for. */
  public posture = 0;
  public calm = 0;
  public steady = 0;
  /** What each phase's own acts keep (room/boss/): his hunt, his lightning, his shell. */
  public hunt: Hunt = hunt();
  public spell: Spell = spell();
  public shell: Shell = shell(barOf(PHASE.SHELL));
  public jarl: Raid = raid();
  public dread: Dread = dread();
  public kaze: Kaze = kaze();
  /** The phase whose weapon he holds. */
  public armed = 0;
  /** Where his way to his next place starts (room/boss/flight.ts). */
  public leapt: [x: number, y: number, z: number] | undefined;
  /** Ticks of the fight, never put back. */
  public now = 0;
  /** The tick his last blow landed on each red, by id (spares()). */
  public landed = new Map<number, number>();
  /** Counts for the bench (botmatch.test.ts). */
  /**
   * Ticks left at most before his first act, while nobody is in play (room/boss.ts awaits()): 0 once
   * somebody was, and for a boss who starts on his throne.
   */
  public wait = 0;
  /** Ticks since he died. */
  private gone = 0;
  /** His cinematic (room/boss/intro.ts): the keys of each person's last input, by id, and whether one of them skipped it. */
  public presses = new Map<number, number>();
  public skip = false;
  public kneels = 0;
  public executions = 0;

  /** The half points of a knee's damage kept toward the next. */
  private bank = 0;

  public constructor(seed = 0, kind: BossKind = 'dictator') {
    [this.seed, this.kind] = [seed, kind];
    [this.phase] = BOSSES[kind].phases;
    this.hp = barOf(this.phase);
    this.open();
  }

  /** The fight's first act: the Dictator sits on his throne, the others send their guards (wave.ts), the Jarl after his cinematic. */
  private open(): void {
    const { intro } = BOSSES[this.kind];
    this.wait = this.phase === PHASE.THRONE ? 0 : WAIT_MOST;
    this.presses.clear();
    this.skip = false;
    if (this.phase === PHASE.THRONE) {
      this.go(ACT.FIGHT);
    } else if (intro) {
      this.go(ACT.INTRO, intro);
    } else {
      this.go(ACT.ORDER, ORDER);
    }
    this.air ||= this.kind === 'kazehime';
  }

  /** His guards are beaten, he fights: the Jarl roars, the Dreadnought wakes, Kazehime takes shape and raises her shrines. */
  public begin(): void {
    if (this.kind === 'jarl') {
      this.go(ACT.ROAR, ROAR);
    } else if (this.kind === 'dreadnought') {
      this.go(ACT.WAKE, WAKE);
    } else {
      this.go(ACT.SUMMON, SUMMON);
      this.kaze.turn = 'raise';
    }
  }

  /** He does not fight yet: his cinematic, his order, his guards at red while he watches (wave.ts). */
  public waving(): boolean {
    return waving(this.act);
  }

  /** The match's clock stands meanwhile: the fight's time, and half of it for the star, are his fight's alone. */
  public holds(): boolean {
    return this.waving() && this.now < HELD_MOST;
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

  /** The class of the `k`-th of this wave (ROLE): those sent before the fight his faction's, the Dictator's guards the marine's, Kazehime's priests the ninja's; a shrine's body wears none, the plain one's. */
  public guardRole(k: number): number {
    if (this.waving()) {
      return BOSSES[this.kind].role;
    }
    return this.kind === 'kazehime' && k < SHRINE.n ? ROLE.NINJA : ROLE.MARINE;
  }

  /**
   * One tick of his guards' waves, with `up` telling whether a guard stands: the first wave at the start, the
   * next one once this one is all in and all down; once the last is, the Dictator rises and comes down, another
   * begins his fight. The guards who must leave the room then (the wave beaten), else none.
   */
  public march(up: (id: number) => boolean): number[] {
    if (this.phase !== PHASE.THRONE && !this.waving()) {
      return this.kind === 'kazehime' ? this.vigil() : [];
    }
    if (this.wave && (this.owed || this.guards.some(up))) {
      return [];
    }
    const { waves } = BOSSES[this.kind];
    const out = this.guards;
    this.guards = [];
    if (this.wave >= waves.length && this.waving()) {
      this.begin();
      if (this.kind === 'kazehime') {
        // In the same tick: no priest takes the id of a guard who has just left.
        this.vigil();
      }
    } else if (this.wave >= waves.length) {
      this.rise(1);
    } else {
      this.owed = waves[this.wave++];
      if (this.kind === 'dictator' && this.wave === waves.length) {
        // Their chief with the last (the user, 2026-12-31).
        this.owed++;
        this.captain = captaincy();
      }
    }
    return out;
  }

  /** Whether the next guard in is their chief: the last of the last wave, so that a full room, whose men come in as others fall, has him at the end. */
  public leads(): boolean {
    return (
      this.kind === 'dictator' && this.wave === BOSSES.dictator.waves.length && this.owed === 1
    );
  }

  /** Kazehime's: this round's priests and shrines out when it is over, the next one's called when she raises them. */
  private vigil(): number[] {
    const { turn } = this.kaze;
    if (!turn) {
      return [];
    }
    const out = this.guards;
    [this.guards, this.kaze.shrines, this.kaze.turn] = [[], [], undefined];
    this.kaze.posted.clear();
    this.owed = turn === 'raise' ? 2 * SHRINE.n : 0;
    this.kaze.round += turn === 'raise' ? 1 : 0;
    return out;
  }

  /** A guard of this wave came in. */
  public enlisted(id: number): void {
    this.guards.push(id);
    this.owed = Math.max(0, this.owed - 1);
    if (this.kind === 'kazehime' && !this.waving() && !this.owed) {
      const [priests, bodies] = [this.guards.slice(0, SHRINE.n), this.guards.slice(SHRINE.n)];
      this.kaze.shrines = bodies.map((b, k) => ({ id: b, priest: priests[k], hp: SHRINE.hp }));
    }
  }

  /** The body of a fallen guard was taken out for one still owed. */
  public buriedGuard(id: number): void {
    this.guards = this.guards.filter(g => g !== id);
  }

  /** Kazehime behind her shrines, half there: nothing touches her till the last is broken. Past her last ones she stays touchable. */
  public sealed(): boolean {
    return (
      this.phase === PHASE.SUMMONING &&
      this.act !== ACT.FALLEN &&
      this.act !== ACT.BROKEN &&
      (this.kaze.round < ROUNDS || this.owed > 0 || this.kaze.shrines.some(s => s.id >= 0))
    );
  }

  /** Her last shrine is broken: she falls. */
  public topple(): void {
    this.go(ACT.FALLEN, FALLEN);
    this.quiet();
  }

  /** Does `act` for `t` ticks (0: no end). */
  public go(act: number, t = 0): void {
    [this.act, this.t] = [act, t];
  }

  /** Back to his phase's plain play. */
  public resume(): void {
    if (this.phase === PHASE.STORM) {
      this.go(ACT.HOVER, HOVER);
      this.air = true;
    } else if (this.phase === PHASE.SHELL) {
      // How long his attack lasts is drawn as it starts (room/boss/shell.ts).
      this.go(ACT.ORBS);
      this.air = true;
    } else {
      this.go(ACT.FIGHT);
      this.air ||= this.kind === 'kazehime';
    }
  }

  /** Nothing hurts him: on his throne, behind the guards he sends, roaring, waking, stunned, rising, beaten. */
  public untouchable(): boolean {
    return (
      this.phase === PHASE.THRONE ||
      this.waving() ||
      this.act === ACT.ROAR ||
      this.act === ACT.WAKE ||
      this.act === ACT.SUMMON ||
      this.sealed() ||
      this.act === ACT.BROKEN ||
      this.act === ACT.RISE ||
      this.fallen
    );
  }

  /** Under half his bar: his strings and his patterns are longer. */
  public enraged(): boolean {
    return this.hp <= barOf(this.phase) / 2;
  }

  /**
   * `n` points of damage to the Dictator, after his armour, from a person or a bot: his bar (KNEEL_HURT
   * times on his knee, BARE_HURT with his axe out, ORBS_HURT while his shell guards his attack) and his posture, which breaks him at 0, or puts him on his knee. In his
   * shell, no posture: the stones by the shooter's bearing from him, `yaw`, break at the snapshots' `tick`.
   */
  public hurt(n: number, person = false, yaw = 0, tick = 0): void {
    if (this.untouchable() || n <= 0) {
      return;
    }
    // Fallen from her shrines, Kazehime is as open as on a knee.
    const knee = this.act === ACT.KNEEL || this.act === ACT.FALLEN;
    const rate = knee
      ? KNEEL_HURT
      : this.act === ACT.ORBS
        ? ORBS_HURT
        : this.act === ACT.BARE
          ? BARE_HURT
          : 1;
    const points = n * rate + this.bank;
    this.bank = points % 1;
    const whole = Math.floor(points);
    const broken = this.phase === PHASE.SHELL ? chip(this.shell, whole, yaw, tick) : 0;
    this.hp = Math.max(0, this.hp - whole - broken * STONE_BURST);
    this.calm = 0;
    if (!this.hp) {
      this.go(ACT.BROKEN, this.last() ? BROKEN_LAST : BROKEN);
      this.quiet();
      if (this.last()) {
        this.shell.stones = 0;
      }
    } else if (!knee) {
      this.strain(n * (person ? 1 : POSTURE_BOT));
    }
  }

  /** `n` points of posture; full, he kneels. None while he is steady after his knee, nor in his shell: GATHER is his pause there, as VENT is the Dreadnought's. */
  public strain(n: number): void {
    const { act } = this;
    const still = this.phase === PHASE.SHELL || act === ACT.KNEEL || act === ACT.VENT;
    if (still || this.steady || this.untouchable()) {
      return;
    }
    if (this.kind === 'kazehime') {
      // On the floor she has no knee to put down; in the eye the hits from the air alone bring her down.
      const { aired } = this.kaze;
      if (act === ACT.FALLEN || act === ACT.SPENT || (this.phase === PHASE.EYE && !aired)) {
        return;
      }
      n *= aired ? AIR.posture : 1;
    }
    this.posture += n;
    if (this.posture >= POSTURE) {
      this.kneel();
    }
  }

  /** One knee down, his string and his cast cut short. */
  public kneel(): void {
    this.kneels++;
    const down = this.kind === 'kazehime' ? KNEEL_KAZE : KNEEL;
    this.steady = down + KNEEL_GAP;
    this.go(ACT.KNEEL, down);
    this.quiet();
  }

  /** His last bar: the execution is his death. */
  public last(): boolean {
    return this.phase === BOSSES[this.kind].phases.at(-1);
  }

  /**
   * Whether he may be executed now, by a person or a bot, `person` telling whether one is up: only
   * stunned; before the last bar a bot waits BROKEN_FIRST while a person could; on it, never.
   */
  public takeable(bot: boolean, person: boolean): boolean {
    return (
      this.act === ACT.BROKEN &&
      !this.fallen &&
      (!bot || (!this.last() && (!person || this.t <= BROKEN - BROKEN_FIRST)))
    );
  }

  /**
   * The execution's end: true when it kills him, else he is thrown into his next phase, its bar cut.
   * Nothing once he is up again: a glory kill that outlasted his stun must not skip a phase.
   */
  public execute(): boolean {
    if (this.act !== ACT.BROKEN) {
      return false;
    }
    this.executions++;
    if (this.last()) {
      this.fallen = true;
      return true;
    }
    this.rise(EXECUTED);
    return false;
  }

  /** Up into the next phase, untouchable, `share` of its bar left. */
  private rise(share: number): void {
    const { phases } = BOSSES[this.kind];
    this.phase = phases[phases.indexOf(this.phase) + 1];
    this.hp = Math.round(barOf(this.phase) * share);
    [this.steady, this.foe] = [0, -1];
    this.hunt = hunt();
    this.shell = shell(this.phase === PHASE.SHELL ? this.hp : barOf(PHASE.SHELL));
    [this.jarl, this.dread, this.kaze] = [raid(), dread(), kaze()];
    if (this.kind === 'kazehime') {
      this.kaze.turn = 'clear';
    }
    this.go(ACT.RISE, RISE);
    this.quiet();
  }

  /** His posture whole, his string and his spell not yet told dropped, his balls of energy gone. */
  private quiet(): void {
    [this.posture, this.bank, this.hunt.cuts] = [0, 0, 0];
    this.spell.bolts = [];
    hush(this.shell);
    drop(this.jarl);
    halt(this.dread);
    // Her storm waits for her knee, not for her stun.
    lull(this.kaze, this.act !== ACT.KNEEL);
  }

  /**
   * One tick of his act and his posture, `held` while an execution runs, which stops his clock. The
   * act that ran out (room/boss/ says what follows its phase's own), after the common ones: up from
   * his knee and his rise into his phase's play, up from his stun into the next phase, dead by
   * himself at the end of the last. His cinematic's time is the room's (room/boss/intro.ts).
   */
  public tick(held = false): number | undefined {
    this.now++;
    if (this.fallen) {
      this.gone++;
      return undefined;
    }
    this.steady = Math.max(0, this.steady - 1);
    if (++this.calm > POSTURE_CALM) {
      this.posture = Math.max(0, this.posture - POSTURE_DRAIN);
    }
    if (held || this.act === ACT.INTRO || !this.t || --this.t) {
      return undefined;
    }
    const was = this.act;
    if ([ACT.KNEEL, ACT.RISE, ACT.ROAR, ACT.WAKE, ACT.SUMMON].some(a => a === was)) {
      this.resume();
    } else if (was === ACT.ORDER) {
      this.go(ACT.WATCH);
    } else if (was === ACT.BROKEN) {
      if (this.last()) {
        this.fallen = true;
      } else {
        this.rise(1);
      }
    }
    return was;
  }

  /** Whether his blow on red `id` lands, noted then: no two within SPARE. */
  public lands(id: number): boolean {
    const since = this.now - (this.landed.get(id) ?? -Infinity);
    if (since < SPARE) {
      return false;
    }
    this.landed.set(id, this.now);
    return true;
  }

  /** He is beaten: executed on his last bar, or dead of it. */
  public slain(): boolean {
    return this.fallen;
  }

  /** The match may end on his death: it was watched long enough (Boss.farewell). */
  public buried(): boolean {
    return this.fallen && this.gone >= BOSSES[this.kind].farewell;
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
      strikes: this.strikes.map(s => ({ ...s })),
      stones: this.kind === 'dictator' ? this.shell.stones : 0,
      bursts: bursts(this.shell),
      ...(this.captain.duel ? { chief: this.captain.duel } : {}),
      ...(this.kind === 'jarl' ? { jarl: jarlWire(this.jarl) } : {}),
      ...(this.kind === 'dreadnought' ? { dread: dreadWire(this.dread) } : {}),
      ...(this.kind === 'kazehime' ? { kaze: kazeWire(this.kaze) } : {}),
    };
  }

  /**
   * A new match: his first phase again, no wave yet, his first bar whole. The last match's guards stay
   * listed, for the first wave's march() to send them out.
   */
  public reset(): void {
    [this.phase] = BOSSES[this.kind].phases;
    [this.wave, this.owed, this.left] = [0, 0, 0];
    this.captain = captaincy();
    this.hp = barOf(this.phase);
    [this.jarl, this.dread, this.kaze] = [raid(), dread(), kaze()];
    [this.foe, this.strikes, this.fallen, this.air] = [-1, [], false, false];
    this.open();
    [this.steady, this.calm, this.gone] = [0, 0, 0];
    [this.kneels, this.executions, this.armed] = [0, 0, 0];
    this.leapt = undefined;
    this.hunt = hunt();
    this.spell = spell();
    this.shell = shell(barOf(PHASE.SHELL));
    this.landed.clear();
    this.quiet();
    this.seated = false;
  }
}
