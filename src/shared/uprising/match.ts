// An uprising's state on the host (docs/UPRISING.md): the player's lives, each rebel's quarter and post,
// and what he knows of the player. The relays and the gate are the world's weak spots (weak/), which the
// snapshot carries beside the lives. No alarm: a rebel knows what he saw or heard himself.
import { TICK_HZ } from '../constants/core';
import type { Body } from '../infiltration/match';
import { SHOULDERS } from '../infiltration/data';
import { sees } from '../infiltration/senses';
import type { Scene } from '../infiltration/senses';
import type { Vec3 } from '../infiltration/types';
import { eyeHeight } from '../physics';
import type { PlayerState } from '../types';
import type { WeakWire } from '../weak/state';
import type { Spawn, World } from '../world';
import { hidden } from '../world';
import {
  ALERT_CONE,
  BACK_CLEAR,
  CONE,
  GROUND_R,
  LIVES,
  MEMORY_TICKS,
  REBEL_BACK,
  REBELS_EACH,
  RELAYS,
  SIGHT,
  SQUARE_R,
} from './data';
import type { RevoltDef, RevoltState } from './types';

/** One of the rebels: his quarter (an index of RevoltDef.relays; -1, the leader) and his post there. */
export interface Rebel {
  id: number;
  quarter: number;
  post: number;
  /** He has the player before his eyes this tick. */
  sees: boolean;
  /** Where he last saw or heard him, and the tick of it; absent, he knows nothing. */
  place?: Vec3;
  known: number;
}

/** A body's eyes. */
const eyes = (p: PlayerState): Vec3 => [p.x, p.y + eyeHeight(p), p.z];
/** Where the eyes look for someone: his shoulders. */
const mark = (p: PlayerState): Vec3 => [p.x, p.y + eyeHeight(p) - SHOULDERS, p.z];
/** Heights over a spawn's floor of what the player would see of one who comes back there. */
const SHOWN = [0.3, 1, 1.7];

export class Uprising {
  public readonly def: RevoltDef;
  public lives = LIVES;
  /** The rebels in the order they came in: the leader first. */
  public rebels = new Map<number, Rebel>();
  public ticks = 0;

  public constructor(def: RevoltDef) {
    this.def = def;
  }

  /** The rebels' ids, the first in first. True when one is new: the room puts him at his post. */
  public staff(ids: readonly number[]): boolean {
    if (ids.length === this.rebels.size && ids.every(id => this.rebels.has(id))) {
      return false;
    }
    this.rebels = new Map(
      ids.map((id, k): [number, Rebel] => [
        id,
        this.rebels.get(id) ?? {
          id,
          // One of each quarter in turn, so that each has the classes mixed (Rules.botRoles).
          quarter: k ? Math.floor((k - 1) / REBELS_EACH) % RELAYS : -1,
          post: k ? (k - 1) % REBELS_EACH : 0,
          sees: false,
          known: 0,
        },
      ]),
    );
    return true;
  }

  /** A new match. */
  public reset(): void {
    this.lives = LIVES;
    this.rebels.clear();
    this.ticks = 0;
  }

  /** The player died: true when it was his last life. */
  public die(): boolean {
    this.lives = Math.max(0, this.lives - 1);
    return !this.lives;
  }

  /** Whether the relay of quarter `k` is up in `w`. */
  public up(w: World, k: number): boolean {
    return !w.weak?.[k]?.open;
  }

  /** Whether the gate is open in `w`: the leader comes out. */
  public out(w: World): boolean {
    return !!w.weak?.[RELAYS]?.open;
  }

  /** Where `r` stands while he knows of nobody, and looks along: his post; the leader's place, then the square. */
  public homeOf(r: Rebel, w: World): Spawn {
    if (r.quarter < 0) {
      const { leader, square } = this.def;
      return this.out(w) ? [square[0], square[1], square[2], leader[3]] : leader;
    }
    const { posts } = this.def.relays[r.quarter];
    return posts[r.post % posts.length];
  }

  /** Whether `at` is on the ground `r` holds. */
  public holds(r: Rebel, at: Vec3, w: World): boolean {
    if (r.quarter < 0) {
      const { square } = this.def;
      return this.out(w) && Math.hypot(at[0] - square[0], at[2] - square[2]) <= SQUARE_R;
    }
    const { min, max } = this.def.relays[r.quarter].box;
    return Math.hypot(at[0] - (min[0] + max[0]) / 2, at[2] - (min[2] + max[2]) / 2) <= GROUND_R;
  }

  /** Where `r` looks for the player: nowhere once it is long ago, or off his ground. */
  public lead(r: Rebel, w: World): Vec3 | undefined {
    return r.place && this.ticks - r.known < MEMORY_TICKS && this.holds(r, r.place, w)
      ? r.place
      : undefined;
  }

  /** `r` knows of the player at `place`. */
  public tell(r: Rebel, place: Vec3): void {
    [r.place, r.known] = [place, this.ticks];
  }

  /** A noise of the player's at `place`, heard `reach` metres round by those of `up`. */
  public noise(up: readonly Body[], place: Vec3, reach: number): void {
    for (const { id, state: p } of up) {
      const r = this.rebels.get(id);
      if (r && Math.hypot(p.x - place[0], p.y - place[1], p.z - place[2]) <= reach) {
        this.tell(r, place);
      }
    }
  }

  /** One tick of their eyes: `up` the rebels on their feet, `man` the player while he is up. */
  public tick(s: Scene, up: readonly Body[], man: PlayerState | undefined): void {
    this.ticks++;
    this.rebels.forEach(r => (r.sees = false));
    if (!man) {
      // Dead, he is forgotten: he comes back far from here.
      this.rebels.forEach(r => (r.place = undefined));
      return;
    }
    for (const { id, state } of up) {
      const r = this.rebels.get(id);
      // Held in a glory kill or a lock, he sees to nothing else.
      if (!r || state.lock) {
        continue;
      }
      const cone = r.place && this.ticks - r.known < MEMORY_TICKS ? ALERT_CONE : CONE;
      r.sees = sees(s, state, mark(man), SIGHT, cone) !== undefined;
      if (r.sees) {
        this.tell(r, [man.x, man.y, man.z]);
      }
    }
  }

  /**
   * The spawn the dead `r`, down for `lain` ticks, comes back at: one of his quarter's that the player `man`
   * neither sees nor is near, clear of the `others` on their feet. Undefined while there is none, before his
   * time, and for good once his relay is down, as for the leader.
   */
  public backAt(
    r: Rebel,
    lain: number,
    w: World,
    man: PlayerState | undefined,
    others: readonly PlayerState[],
  ): Spawn | undefined {
    if (r.quarter < 0 || !this.up(w, r.quarter) || lain < REBEL_BACK * TICK_HZ) {
      return undefined;
    }
    const clear = (p: PlayerState, [x, y, z]: Spawn, d: number) =>
      Math.hypot(p.x - x, p.y - y, p.z - z) >= d;
    return this.def.relays[r.quarter].spawns.find(
      s =>
        others.every(o => clear(o, s, 1)) &&
        (!man ||
          (clear(man, s, BACK_CLEAR) &&
            SHOWN.every(h => hidden(w, eyes(man), [s[0], s[1] + h, s[2]], true)))),
    );
  }

  /** `r` is back on his feet: the next post of his quarter that no living mate of `up` holds. */
  public relieve(r: Rebel, up: ReadonlySet<number>): void {
    const n = this.def.relays[r.quarter]?.posts.length ?? 1;
    const held = new Set(
      [...this.rebels.values()]
        .filter(o => o !== r && o.quarter === r.quarter && up.has(o.id))
        .map(o => o.post),
    );
    for (let k = 1; k <= n; k++) {
      const post = (r.post + k) % n;
      if (!held.has(post)) {
        r.post = post;
        break;
      }
    }
    [r.place, r.sees] = [undefined, false];
  }

  /** What the snapshot carries, with the world's `weak` spots: the relays, then the gate. */
  public wire(weak: readonly WeakWire[] = []): RevoltState {
    return { lives: this.lives, weak: weak.map(({ blows, open }) => ({ blows, open })) };
  }
}
