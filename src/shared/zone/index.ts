// King of the hill (mode 'zone', the user, 2026-12-18): two teams, as in capture the flag, but no
// flag. One zone stands at the map's middle; a team alone in it holds it and its time runs, the
// first to Rules.scoreLimit seconds held wins, and at Rules.timeLimit the longer holder does. Host
// only: nothing here changes a PlayerState, so the client's prediction is the same in every mode.
import { TICK_HZ } from '../constants/core';
import { modeOf } from '../mode';
import { floorAt } from '../physics/collision';
import type { PlayerState, Rules } from '../types';
import type { World } from '../world';
import { HOLD, ZONE_BELOW, ZONE_H, ZONE_LOOK, ZONE_R, ZONE_REACH } from './data';

export const isZone = (rules: Pick<Rules, 'mode'>): boolean => modeOf(rules.mode) === 'zone';

type Vec3 = [number, number, number];

const zones = new WeakMap<World, Vec3>();

/**
 * The foot of the map's zone: the middle of its two flag stands, on the highest floor under it no
 * more than ZONE_LOOK over the higher stand (a roof or the relief's ground); over a gap, the
 * nearest floor within ZONE_REACH. On every map of MAPS
 * that floor is one a player gets to from both spawns (zone.test.ts).
 */
export const zoneOf = (w: World): Vec3 => {
  let at = zones.get(w);
  if (!at) {
    const [a, b] = [w.def.teams[0].base, w.def.teams[1].base];
    const [x, z] = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2];
    const top = Math.max(a[1], b[1]) + ZONE_LOOK;
    at = [x, floorAt(w, x, z, top), z];
    // Over a gap: the nearest floor, on rings a metre apart round the middle.
    for (let r = 1; r <= ZONE_REACH && !(at[1] > w.def.floor); r++) {
      const n = Math.ceil(2 * Math.PI * r);
      for (let k = 0; k < n && !(at[1] > w.def.floor); k++) {
        const [px, pz] = [
          x + r * Math.sin((2 * Math.PI * k) / n),
          z - r * Math.cos((2 * Math.PI * k) / n),
        ];
        at = [px, floorAt(w, px, pz, top), pz];
      }
    }
    zones.set(w, at);
  }
  return at;
};

/**
 * Whether a body's feet are inside the zone whose foot is `at`: within ZONE_R sideways, at most
 * ZONE_H over its floor and ZONE_BELOW under it.
 */
export const inZone = (at: Vec3, p: Pick<PlayerState, 'x' | 'y' | 'z'>): boolean =>
  Math.hypot(p.x - at[0], p.z - at[2]) <= ZONE_R &&
  p.y >= at[1] - ZONE_BELOW &&
  p.y <= at[1] + ZONE_H;

/**
 * Who holds the zone at `at` among `players` (the living ones, those the match counts): the one team
 * inside, both (contested) or nobody.
 */
export const holderOf = (
  at: Vec3,
  players: readonly { team: number; state: Pick<PlayerState, 'x' | 'y' | 'z'> }[],
): number => {
  let inside = 0;
  for (const p of players) {
    if (inZone(at, p.state)) {
      inside |= 1 << (p.team & 1);
    }
  }
  return inside === 3 ? HOLD.CONTESTED : inside ? inside - 1 : HOLD.EMPTY;
};

/** The zone's side of a match: who holds it and the ticks each team has held it. */
export class Zone {
  /** Who held it at the last tick (HOLD). */
  public holder: number = HOLD.EMPTY;
  /** Ticks held by red, then blue. */
  public held: [number, number] = [0, 0];
  private at: Vec3;

  public constructor(world: World) {
    this.at = zoneOf(world);
  }

  /** One host tick over the living players: the team alone inside gets a tick more. */
  public tick(
    players: readonly { team: number; state: Pick<PlayerState, 'x' | 'y' | 'z'> }[],
  ): void {
    this.holder = holderOf(this.at, players);
    if (this.holder === HOLD.RED || this.holder === HOLD.BLUE) {
      this.held[this.holder]++;
    }
  }

  /** Whole seconds held by each team: the match's score in this mode. */
  public seconds(): [number, number] {
    return [Math.floor(this.held[0] / TICK_HZ), Math.floor(this.held[1] / TICK_HZ)];
  }

  /**
   * The team that held it longer, or -1 for a level time: in whole seconds, as the score and the
   * end screen tell it, so that a draw on the screen is one in the rules.
   */
  public winner(): number {
    const [r, b] = this.seconds();
    return r > b ? 0 : b > r ? 1 : -1;
  }

  public reset(): void {
    this.holder = HOLD.EMPTY;
    this.held = [0, 0];
  }
}
