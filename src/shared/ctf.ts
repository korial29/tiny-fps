// Capture the flag, the host's side: the two flags, the score, the match clock and the end of a
// match. Rules over the players the room hands in, ticked at TICK_HZ; no timer, no DOM, no sockets.
// Nothing here changes a PlayerState: the room tells who carries one (`laden`), which the ninja's
// grapple alone reads.
import {
  END_SCREEN,
  FLAG_H,
  FLAG_LOCK,
  FLAG_REACH,
  FLAG_RETURN,
  PLAYER_H,
  TICK_HZ,
} from './constants/core';
import { EV, FLAG } from './types';
import { isDeathmatch } from './deathmatch';
import { isSurvival } from './survival';
import { isZone } from './zone';
import { Zone } from './zone/match';
import { isAssassination } from './assassination';
import { Hit } from './assassination/match';
import { isEscortMode } from './vip';
import { Convoy } from './vip/match';
import { routeOf } from './vip/route';
import { isBoss } from './boss';
import { bossOf } from './boss/kinds';
import { Throne } from './boss/match';
import { isAssault } from './assault';
import { isInfiltration } from './infiltration';
import { Sneak } from './infiltration/match';
import { isUprising } from './uprising';
import { Uprising } from './uprising/match';
import { isCaves } from './caves';
import type { Caves } from './caves/match';
import { cavesHost } from './caves/registry';
import { Assault } from './assault/match';
import type { FlagState, PlayerState, Rules, Snapshot } from './types';
import { ray } from './world';
import type { World } from './world';

type Vec3 = [number, number, number];

/** A player as the rules see him. */
export interface Runner {
  id: number;
  team: number;
  state: PlayerState;
}

/** What a tick of the match ended or began. */
export type Turn = 'end' | 'start';

/** The captures, returns and frags of one player this match. */
export interface Tally {
  id: number;
  caps: number;
  returns: number;
  frags: number;
}

interface Mate {
  team: number;
  caps: number;
  returns: number;
  frags: number;
  /** The last point he stood on: where a flag falls when he falls off the map or leaves. */
  ground: Vec3;
}

const home = (): FlagState => ({ state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 });

/** How far under a carrier a flag that he drops in the air is looked for a floor, metres. */
const FALL = 60;

export class Ctf {
  /** Captures per team, red then blue. */
  public score: [number, number] = [0, 0];
  /** The match is over and the end screen shows. */
  public over = false;

  /** Survival's end, every human down at once, and the infiltration's, its last life lost (lose()). */
  public lost = false;
  /** Survival's other end: the humans held out Rules.waves waves (survive()). */
  public survived = false;
  /** Frags this match, by everyone: the first is first blood. */
  public frags = 0;
  /** The flag of each team, red then blue. */
  public flags: [FlagState, FlagState] = [home(), home()];
  private world: World;
  private rules: Rules;
  private mates = new Map<number, Mate>();
  /** Ticks to the end of the match, or to the next one while it is over. */
  private clock: number;
  /** Ticks before each dropped flag goes home. */
  private back = [0, 0];
  /** Who may not take each flag, and for how many more ticks: the carrier that was made to drop it. */
  private lock = [
    { id: -1, left: 0 },
    { id: -1, left: 0 },
  ];
  /** Ticks before a tackled flag can be sent home: it lies there, and the carrier's mates may take it. */
  private hold = [0, 0];
  /** King of the hill's zone (zone/): its held seconds are the score; absent in the other modes. */
  public zone?: Zone;
  /** Assassination's officer and his downs (assassination/): the downs are red's score; absent in the other modes. */
  public hit?: Hit;
  /** Escort's VIP, his route and progress (vip/): the progress is red's score, the downs blue's; absent in the other modes. */
  public vip?: Convoy;
  /** The Dictator's fight (boss/): red's score is 1 once he is beaten; absent in the other modes. */
  public boss?: Throne;
  /**
   * The landing (assault/): its rounds, bunkers and summit; the score is each team's objectives
   * taken. Absent in the other modes, and on a map with no landing's places (WorldDef.assault).
   */
  public assault?: Assault;
  /**
   * The infiltration (infiltration/): the player's lives and what the guards know, beside `hit`, the
   * officer's downs. Absent in the other modes, and on a map with no fort (WorldDef.fort).
   */
  public sneak?: Sneak;
  /** The uprising (uprising/): the player's lives and what the rebels know, beside `hit`. Absent in the other modes, and on a map without its places (WorldDef.revolt). */
  public revolt?: Uprising;
  /** The caves (caves/): the ambushes and the scenes on the host. Absent in every other game. */
  public caves?: Caves;

  public constructor(world: World, rules: Rules) {
    this.world = world;
    this.rules = rules;
    this.clock = rules.timeLimit * TICK_HZ;
    if (isZone(rules)) {
      this.zone = new Zone(world);
    }
    if (isAssassination(rules)) {
      this.hit = new Hit();
    }
    if (isEscortMode(rules)) {
      this.vip = new Convoy(routeOf(world));
    }
    if (isBoss(rules)) {
      this.boss = new Throne(rules.seed, bossOf(rules.boss));
    }
    if (isInfiltration(rules) && world.def.fort) {
      this.sneak = new Sneak(world.def.fort, rules.seed);
    }
    if (isUprising(rules) && world.def.revolt) {
      this.revolt = new Uprising(world.def.revolt);
    }
    if (isCaves(rules) && world.caves) {
      const host = cavesHost();
      if (!host) {
        throw new Error('the caves are played once their host is loaded: loadCavesHost()');
      }
      this.caves = new host.Caves(world, rules.escapeStep);
    }
    if (isAssault(rules) && world.def.assault) {
      this.assault = new Assault(world.def.assault, rules.seed, rules.landFirst, rules.landOnce);
    }
  }

  /** A player joined, standing at `at`. */
  public join(id: number, team: number, at: PlayerState): void {
    this.mates.set(id, { team, caps: 0, returns: 0, frags: 0, ground: [at.x, at.y, at.z] });
  }

  /** A player left: a flag he carried is dropped where he last stood. */
  public leave(id: number): void {
    this.spill(id);
    this.mates.delete(id);
  }

  /** A player was put at `at` (a new match): his last ground is there. */
  public place(id: number, at: PlayerState): void {
    const m = this.mates.get(id);
    if (m) {
      m.ground = [at.x, at.y, at.z];
    }
  }

  /**
   * The player's state after one move. Under the kill floor and put back at a spawn (EV.RESPAWN),
   * a carrier drops the flag where he last stood; then a floor under him is his last ground.
   */
  public moved(p: PlayerState): void {
    const m = this.mates.get(p.id);
    if (!m) {
      return;
    }
    const k = this.carrying(p.id);
    if (p.ev & EV.RESPAWN && k >= 0) {
      this.dropAt(k, m.ground);
    }
    if (p.ground) {
      m.ground = [p.x, p.y, p.z];
    }
  }

  /**
   * Makes the player drop the flag he carries (the tackle of step 7). It lies under him: where he
   * stands, or on the first floor below him, or at his last ground when there is none (over the
   * void). False when he carried nothing.
   */
  public drop(p: PlayerState): boolean {
    const k = this.carrying(p.id);
    const m = this.mates.get(p.id);
    if (k < 0 || !m || this.over) {
      return false;
    }
    let at: Vec3 = m.ground;
    if (p.ground) {
      at = [p.x, p.y, p.z];
    } else {
      const d = ray(this.world, [p.x, p.y + 0.05, p.z], [0, -1, 0], FALL);
      if (d < FALL) {
        at = [p.x, p.y + 0.05 - d, p.z];
      }
    }
    this.dropAt(k, at);
    this.lock[k] = { id: p.id, left: FLAG_LOCK * TICK_HZ };
    this.hold[k] = FLAG_LOCK * TICK_HZ;
    return true;
  }

  /** A fall under the kill floor puts the player down (Room.plunge()): his flag lies where he last stood. */
  public spill(id: number): void {
    const k = this.carrying(id);
    const m = this.mates.get(id);
    if (k >= 0 && m) {
      this.dropAt(k, m.ground);
    }
  }

  /** The team whose flag the player carries, or -1. */
  public carrying(id: number): number {
    return this.flags.findIndex(f => f.state === FLAG.CARRIED && f.by === id);
  }

  /** Survival: every human is down at once, and the match ends at the next tick (room/waves.ts); so it does on an infiltration's last death. */
  public lose(): void {
    this.lost = true;
  }

  /** Survival: the humans held out every wave of Rules.waves, and the match ends at the next tick, won. */
  public survive(): void {
    this.survived = true;
  }

  /** The ids of the players with the most frags: one leads, several are level. */
  public top(): number[] {
    const most = Math.max(...[...this.mates.values()].map(m => m.frags));
    return [...this.mates].filter(([, m]) => m.frags === most).map(([id]) => id);
  }

  /**
   * The winning team of a match that is over, or -1 for a draw: in deathmatch, the leader's own; in
   * king of the hill, the longer holder in whole seconds; in assassination, red with the officer
   * downed Rules.scoreLimit times, else blue (no draw); in escort, red with the VIP out, else blue
   * (no draw); against the Dictator, red with him beaten, else blue (no draw); in the landing, the
   * faster to the summit, else the more bunkers, or in one round the attackers with the summit, else
   * the defenders (Assault.winner()).
   */
  public winner(): number {
    if (this.assault) {
      return this.assault.winner();
    }
    if (this.boss) {
      return this.boss.winner();
    }
    if (this.vip) {
      return this.vip.winner();
    }
    if (this.zone) {
      return this.zone.winner();
    }
    if (this.hit) {
      return this.hit.winner(this.rules.scoreLimit);
    }
    if (isDeathmatch(this.rules)) {
      const [id, ...level] = this.top();
      return level.length ? -1 : (this.mates.get(id)?.team ?? -1);
    }
    const [r, b] = this.score;
    return r > b ? 0 : b > r ? 1 : -1;
  }

  /** What every player has done this match. */
  public tally(): Tally[] {
    return [...this.mates].map(([id, m]) => ({
      id,
      caps: m.caps,
      returns: m.returns,
      frags: m.frags,
    }));
  }

  /**
   * Player `id` put an enemy down: his frags this match, or 0 when he is not in it or the match is
   * over.
   */
  public frag(id: number): number {
    const m = this.mates.get(id);
    if (!m || this.over) {
      return 0;
    }
    this.frags++;
    return ++m.frags;
  }

  /** The room is empty: the next match starts from scratch. */
  public reset(): void {
    this.over = false;
    this.lost = false;
    this.survived = false;
    this.score = [0, 0];
    this.frags = 0;
    this.flags = [home(), home()];
    this.back = [0, 0];
    this.lock.forEach(l => (l.left = 0));
    this.hold = [0, 0];
    this.zone?.reset();
    this.hit?.reset();
    this.vip?.reset();
    this.boss?.reset();
    this.assault?.reset();
    this.sneak?.reset();
    this.revolt?.reset();
    this.caves?.reset();
    this.clock = this.rules.timeLimit * TICK_HZ;
    for (const m of this.mates.values()) {
      m.caps = m.returns = m.frags = 0;
    }
  }

  /**
   * Player `id` went down, while the round runs: in assassination one down more for red when he is
   * the officer, in escort one more for blue when he is the VIP, in an infiltration one life less when
   * he is the player.
   */
  public downed(id: number): void {
    if (!this.over) {
      this.hit?.down(id);
      this.vip?.down(id);
      // The infiltration's player: a life less, and the last one loses.
      if (this.sneak && !this.sneak.guards.has(id) && this.sneak.die()) {
        this.lose();
      }
      // The uprising's, as well.
      if (this.revolt && !this.revolt.rebels.has(id) && this.revolt.die()) {
        this.lose();
      }
    }
  }

  /** Ticks the match has run (it counts down from the time limit). */
  public elapsed(): number {
    return this.rules.timeLimit * TICK_HZ - this.clock;
  }

  /** The part of a snapshot that is the match's. */
  public wire(): Pick<
    Snapshot,
    | 'score'
    | 'clock'
    | 'over'
    | 'flags'
    | 'zone'
    | 'boss'
    | 'assault'
    | 'sneak'
    | 'revolt'
    | 'caves'
  > {
    return {
      score: [...this.score],
      // The landing's clock is its round's (the match's runs over both rounds).
      clock: this.assault && !this.over ? this.assault.left() : Math.ceil(this.clock / TICK_HZ),
      over: this.over,
      flags: this.flags.map(f => ({ ...f })) as [FlagState, FlagState],
      ...(this.zone ? { zone: this.zone.holder } : {}),
      ...(this.boss ? { boss: this.boss.wire() } : {}),
      ...(this.assault ? { assault: this.assault.wire() } : {}),
      ...(this.sneak ? { sneak: this.sneak.wire(this.world.weak) } : {}),
      ...(this.revolt ? { revolt: this.revolt.wire(this.world.weak) } : {}),
      ...(this.caves ? { caves: this.caves.wire() } : {}),
    };
  }

  /**
   * One host tick over the players: the dropped flags run down, flags are taken, returned and
   * captured, the clock runs. 'end' when the match has just ended, 'start' when the end screen is
   * done and a new match begins (the room puts everyone back at a spawn).
   */
  public tick(players: Runner[]): Turn | undefined {
    if (this.over) {
      if (--this.clock <= 0) {
        this.reset();
        return 'start';
      }
      return;
    }
    // Survival, deathmatch, king of the hill, assassination and escort have no flag: they stay home,
    // untouched. The zone's held seconds are its score, so that a hold of Rules.scoreLimit seconds
    // ends the match; the officer's downs are red's, and Rules.scoreLimit of them end the round.
    const deathmatch = isDeathmatch(this.rules);
    if (this.zone) {
      this.zone.tick(players);
      this.score = this.zone.seconds();
    } else if (this.hit) {
      this.score = [this.hit.downs, 0];
    } else if (this.vip) {
      // Escort: red's score is the VIP's progress in percents, blue's his downs; the match ends on
      // the VIP out or downed Rules.scoreLimit times, not on a score (vip/match.ts).
      this.vip.tick(players);
      this.score = [this.vip.percent(), this.vip.downs];
    } else if (this.boss) {
      // A boss's fight: red scores its one point when he is beaten (boss/), and his death was seen: the
      // clock stands meanwhile.
      if (this.boss.slain() && !this.boss.buried()) {
        return;
      }
      this.score = [this.boss.slain() ? 1 : 0, 0];
    } else if (this.assault) {
      // The landing: its rounds tick in the room (room/assault.ts), before this; the score is each
      // team's objectives taken, and the last round's end ends the match, not a score.
      this.score = this.assault.score();
    } else if (!deathmatch && !isSurvival(this.rules)) {
      this.flagsTick(players);
    }
    const scores = deathmatch
      ? [...this.mates.values()].map(m => m.frags)
      : this.vip || this.assault
        ? []
        : this.score;
    if (
      this.lost ||
      this.survived ||
      !!this.vip?.done(this.rules.scoreLimit) ||
      !!this.assault?.done ||
      scores.some(s => s >= this.rules.scoreLimit) ||
      // The caves have no clock; a boss's stands while his guards fight (boss/wave.ts).
      (!this.caves && !this.boss?.holds() && --this.clock <= 0)
    ) {
      this.over = true;
      this.clock = END_SCREEN * TICK_HZ;
      return 'end';
    }
  }

  /** The flags' part of a tick: drops run down, flags are taken, returned and captured. */
  private flagsTick(players: Runner[]): void {
    for (const k of [0, 1]) {
      const f = this.flags[k];
      this.lock[k].left--;
      this.hold[k]--;
      if (f.state === FLAG.DROPPED) {
        f.left = Math.ceil(--this.back[k] / TICK_HZ);
        if (this.back[k] <= 0) {
          this.flags[k] = home();
        }
      }
    }
    for (const k of [0, 1]) {
      const f = this.flags[k];
      if (f.state === FLAG.CARRIED) {
        continue;
      }
      const at = f.state === FLAG.HOME ? this.world.def.teams[k].base : ([f.x, f.y, f.z] as Vec3);
      // A teammate sends a lying flag home, before an enemy gets to take it, once a tackled flag has
      // lain its FLAG_LOCK (the tackler stands on it); an enemy takes it at its base.
      const near = players.filter(q => touches(q.state, at));
      const mate =
        f.state === FLAG.DROPPED && this.hold[k] <= 0 ? near.find(q => q.team === k) : undefined;
      const foe = near.find(
        q => q.team !== k && (q.id !== this.lock[k].id || this.lock[k].left <= 0),
      );
      if (mate) {
        const m = this.mates.get(mate.id);
        if (m) {
          m.returns++;
        }
        this.flags[k] = home();
      } else if (foe) {
        this.flags[k] = { ...home(), state: FLAG.CARRIED, by: foe.id };
      }
    }
    for (const p of players) {
      const k = this.carrying(p.id);
      // Home with the enemy flag, and one's own flag at its base.
      if (
        k >= 0 &&
        this.flags[p.team].state === FLAG.HOME &&
        touches(p.state, this.world.def.teams[p.team].base)
      ) {
        this.score[p.team]++;
        const m = this.mates.get(p.id);
        if (m) {
          m.caps++;
        }
        this.flags[k] = home();
      }
    }
  }

  private dropAt(k: number, [x, y, z]: Vec3): void {
    this.flags[k] = { state: FLAG.DROPPED, by: 0, x, y, z, left: FLAG_RETURN };
    this.back[k] = FLAG_RETURN * TICK_HZ;
  }
}

/** Whether the player's body reaches the flag foot at `at`: close enough, and overlapping its height. */
export const touches = (p: PlayerState, at: Vec3): boolean =>
  Math.hypot(p.x - at[0], p.z - at[2]) < FLAG_REACH &&
  p.y < at[1] + FLAG_H &&
  p.y + PLAYER_H > at[1];
