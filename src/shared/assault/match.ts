// The landing's rules on the host (assault/): the round and its clock, the bunkers taken by holding
// their zones, the summit locked until one falls, the round's end and the match's winner. No room
// here: room/assault.ts moves the bodies (barges, the rear) by this state.
import { TICK_HZ } from '../constants/core';
import type { AssaultState, PlayerState } from '../types';
import { LEAD_TICKS, inHold, roundTicks, roundsOf } from '.';
import { FIRST_ATTACK, FIRST_WAIT, HOLD, NONE, ROUNDS, TAKE } from './data';
import { coldGun, gunsOf } from './gun';
import { freshLane } from './lanes';
import type { LaneState } from './lanes';
import { WARN_TICKS } from './shells';
import type { GunHeat } from './gun';
import type { Draws } from './rear';
import type { Shell } from './shells';
import type { AssaultDef, HoldZone } from './types';

/** A living player as the rules see him: his team and where he stands. */
export interface Lander {
  team: number;
  state: Pick<PlayerState, 'x' | 'y' | 'z'>;
}

/** What a tick ended: a round (the next starts at once, the sides swapped), or the match. */
export type Landing = 'round' | 'done';

/** The landing, one match of ROUNDS rounds, or of one (Rules.landOnce). */
export class Assault {
  public readonly def: AssaultDef;
  /** The match has one round (Rules.landOnce). */
  public readonly only: boolean;
  /** The round, 1 to ROUNDS. */
  public round = 1;
  /** The team that lands this round. */
  public attack: number;
  /** The team that lands the first round (Rules.landFirst; FIRST_ATTACK by default). */
  private readonly first: number;
  /** Ticks into the round: 0 at its first tick, -1 before the match's first. */
  public t = -1;
  /** Ticks left at most the match's first barges wait at sea for a first person in play (room/assault.ts waits()): 0 once somebody was. */
  public wait = FIRST_WAIT * TICK_HZ;
  /** Each bunker's ticks held by the attackers alone this round: kept while contested or empty. */
  public held: number[];
  /** Each bunker fell this round: it stays fallen to the round's end. */
  public fallen: boolean[];
  /** Each gun of gunsOf(), the bunkers' then the nests': its gunner and heat (assault/gun.ts, room/gun.ts). */
  public guns: GunHeat[];
  /** Each lane's times (assault/lanes.ts, room/barges.ts), on the wire. */
  public lanes: LaneState[];
  /** The riders each lane's barge waits for, by id; and whether a wave is owed the next lane freed. */
  public crews: Set<number>[];
  public owed = false;
  /** The summit's ticks held by the attackers alone this round, once unlocked. */
  public summit = 0;
  /** Each round's ticks to the summit taken, NONE when it was not. */
  public took: number[] = Array<number>(ROUNDS).fill(NONE);
  /** Each round's bunkers taken. */
  public fell: number[] = Array<number>(ROUNDS).fill(0);
  /** The last round is over: the match ends. */
  public done = false;
  /** The room's bodies (room/assault.ts): who rides which barge and slot, by id. */
  public aboard = new Map<number, [lane: number, slot: number]>();
  /** The room's bodies: the defenders down, by id, and the ticks before their count may run out. */
  public rest = new Map<number, number>();
  /** The room's bodies: the ids placed this round (boarded or sent to the rear); the others just came in. */
  public seen = new Set<number>();
  /** The room's bodies: each defender's draws of a seat of the rear, by id (rear.ts), kept from match to match. */
  public readonly seats = new Map<number, Draws>();
  /** The match's seed, which draws the shells and the rear's seats (Rules.seed, 0 without one). */
  public readonly seed: number;
  /** The matches played since the room began: each match's shells are its own. */
  public game = 0;
  /** The shells coming, in the order of their hits (room/shells.ts): on the wire once announced. */
  public shells: Shell[] = [];
  /** The shells drawn this round, and the round's tick the last one drawn hits (0 before the first). */
  public shots = 0;
  public last = 0;

  public constructor(def: AssaultDef, seed = 0, first = FIRST_ATTACK, only = false) {
    this.def = def;
    this.first = first;
    this.only = only;
    this.attack = first;
    this.seed = seed;
    this.held = def.bunkers.map(() => 0);
    this.fallen = def.bunkers.map(() => false);
    this.guns = gunsOf(def).map(coldGun);
    this.lanes = def.barges.map(freshLane);
    this.crews = def.barges.map(() => new Set());
  }

  /** The summit is locked: every bunker holds. */
  public locked(): boolean {
    return !this.fallen.some(Boolean);
  }

  /** The team that holds this round's ground. */
  public defend(): number {
    return 1 - this.attack;
  }

  /** The attackers alone in zone `z`: someone of theirs in it, nobody of the defenders'. */
  private alone(z: HoldZone, players: readonly Lander[]): boolean {
    let [att, def] = [false, false];
    for (const p of players) {
      if (inHold(z, p.state)) {
        [att, def] = p.team === this.attack ? [true, def] : [att, true];
      }
    }
    return att && !def;
  }

  /**
   * One host tick over the living players: the clock, the bunkers' zones, then the summit's. A round
   * ends at the summit held HOLD seconds or at roundTicks(); the next one starts at once (its tick
   * 0, the sides swapped), or the match ends after the last.
   */
  public tick(players: readonly Lander[]): Landing | undefined {
    if (this.done) {
      return undefined;
    }
    if (++this.t === 0) {
      // The round's first tick: the room boards the attackers and sends the defenders to the rear.
      return undefined;
    }
    this.def.bunkers.forEach((b, k) => {
      if (!this.fallen[k] && this.alone(b.zone, players) && ++this.held[k] >= TAKE * TICK_HZ) {
        this.fallen[k] = true;
      }
    });
    this.fell[this.round - 1] = this.fallen.filter(Boolean).length;
    if (!this.locked() && this.alone(this.def.summit, players)) {
      this.summit++;
    }
    const taken = this.summit >= HOLD * TICK_HZ;
    if (!taken && this.t < roundTicks(this.only)) {
      return undefined;
    }
    this.took[this.round - 1] = taken ? this.t : NONE;
    if (this.round >= roundsOf(this.only)) {
      this.done = true;
      return 'done';
    }
    this.round++;
    this.attack = 1 - this.attack;
    this.clear();
    this.t = 0;
    return 'round';
  }

  /** The zones and the bodies as at a round's start. */
  private clear(): void {
    this.held.fill(0);
    this.fallen.fill(false);
    this.guns = gunsOf(this.def).map(coldGun);
    this.lanes = this.def.barges.map(freshLane);
    this.crews = this.def.barges.map(() => new Set());
    this.owed = false;
    this.summit = 0;
    this.aboard.clear();
    this.rest.clear();
    this.seen.clear();
    [this.shells, this.shots, this.last] = [[], 0, 0];
  }

  /** The team that attacked round `k` (0 the first). */
  private attackerOf(k: number): number {
    return (this.first + k) % 2;
  }

  /** Each team's objectives taken in its attack, red then blue: its bunkers, and 1 for the summit. */
  public score(): [number, number] {
    const out: [number, number] = [0, 0];
    for (let k = 0; k < this.round; k++) {
      out[this.attackerOf(k)] += this.fell[k] + (this.took[k] === NONE ? 0 : 1);
    }
    return out;
  }

  /**
   * The winner of a match that is over, or -1 for a draw: the team that took the summit faster; if
   * only one did, it; if neither, the one that took more bunkers; else a draw. In a match of one
   * round, the attackers with the summit taken, else the defenders: no draw.
   */
  public winner(): number {
    if (this.only) {
      return this.took[0] === NONE ? 1 - this.first : this.first;
    }
    const time = [NONE, NONE];
    const fell = [0, 0];
    for (let k = 0; k < ROUNDS; k++) {
      time[this.attackerOf(k)] = this.took[k];
      fell[this.attackerOf(k)] = this.fell[k];
    }
    const [r, b] = time;
    if (r !== NONE && b !== NONE) {
      return r < b ? 0 : b < r ? 1 : -1;
    }
    if (r !== NONE || b !== NONE) {
      return r !== NONE ? 0 : 1;
    }
    return fell[0] > fell[1] ? 0 : fell[1] > fell[0] ? 1 : -1;
  }

  /** Whole seconds left in the round, for the score bar's clock: it stands until the first barges' run (LEAD). */
  public left(): number {
    return Math.ceil((roundTicks(this.only) - Math.max(LEAD_TICKS, this.t)) / TICK_HZ);
  }

  /** The shells announced: their hit WARN_TICKS away or less. */
  public announced(): Shell[] {
    return this.shells.filter(s => this.t >= s.hit - WARN_TICKS);
  }

  /** The landing as Snapshot.assault tells it: the shells only once announced. */
  public wire(): AssaultState {
    return {
      round: this.round,
      ...(this.only ? { only: true as const } : {}),
      attack: this.attack,
      t: Math.max(0, this.t),
      bunkers: this.held.map((held, k) => ({ held, fallen: this.fallen[k] })),
      guns: this.guns.map(({ by, heat, hot }) => ({ gunner: by, heat, hot })),
      lanes: this.lanes.map(l => ({ ...l })),
      owed: this.owed,
      locked: this.locked(),
      summit: this.summit,
      first: this.round > 1 ? this.took[0] : NONE,
      firstFell: this.fell[0],
      shells: this.announced().map(s => ({ ...s })),
    };
  }

  /** A new match: round 1, red landing, before its first tick. */
  public reset(): void {
    [this.round, this.attack, this.t, this.done] = [1, this.first, -1, false];
    this.game++;
    this.took.fill(NONE);
    this.fell.fill(0);
    this.clear();
  }
}
