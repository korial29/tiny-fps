// The VIP's side of an escort match, on the host: who he is, whether a mate escorts him, how far
// along his route he got and how often he was downed.
import type { PlayerState } from '../types';
import { ESCORTS, ESCORT_R, STOPPERS } from './data';
import { alongOf, extracted, spotOf } from './route';
import type { Route } from './route';
import type { Vec3 } from '.';

/** A player as the choice of the VIP sees him: his team, whether a bot plays him, his join order. */
export interface Candidate {
  id: number;
  team: number;
  bot: boolean;
  /** The room's count of joins when he came in (Player.since): the lower, the earlier. */
  since: number;
}

/** The VIP among `players`: red's first bot to have joined; -1 with none (a human is never the VIP). */
export const vipOf = (players: readonly Candidate[]): number =>
  players
    .filter(p => p.team === ESCORTS && p.bot)
    .reduce<Candidate | undefined>((a, p) => (!a || p.since < a.since ? p : a), undefined)?.id ??
  -1;

/** A living player as a tick sees him. */
export interface Walker {
  id: number;
  team: number;
  state: Pick<PlayerState, 'x' | 'y' | 'z'>;
}

/** The VIP of the match, his escort, his progress and his downs. */
export class Convoy {
  /** The VIP's id, or -1 before he is chosen. */
  public vip = -1;
  /** Times he was downed this match: blue's score. */
  public downs = 0;
  /** Metres along the route he got to: kept across a down. */
  public best = 0;
  /** Whether a living mate stood within ESCORT_R of him at the last tick: he walks on only then. */
  public escorted = false;
  /** He reached the extraction: red wins. */
  public out = false;
  public readonly route: Route;

  public constructor(route: Route) {
    this.route = route;
  }

  /**
   * Keeps the VIP while he plays for red, else chooses one among `players` (vipOf()). True when the
   * VIP changed, and the roster must tell it.
   */
  public appoint(players: readonly Candidate[]): boolean {
    if (players.some(p => p.id === this.vip && p.team === ESCORTS && p.bot)) {
      return false;
    }
    const was = this.vip;
    this.vip = vipOf(players);
    return this.vip !== was;
  }

  /** Player `id` went down: one down more when he is the VIP. */
  public down(id: number): void {
    if (id >= 0 && id === this.vip) {
      this.downs++;
    }
  }

  /**
   * One tick over the living players: whether the VIP is escorted (a mate within ESCORT_R, not
   * himself), how far along the route he is (never back), and whether he is out.
   */
  public tick(players: readonly Walker[]): void {
    const v = players.find(p => p.id === this.vip);
    if (!v) {
      this.escorted = false;
      return;
    }
    const { x, y, z } = v.state;
    this.escorted = players.some(
      p =>
        p.id !== v.id &&
        p.team === ESCORTS &&
        Math.hypot(p.state.x - x, p.state.y - y, p.state.z - z) <= ESCORT_R,
    );
    this.best = Math.max(this.best, alongOf(this.route, [x, y, z], this.best));
    this.out ||= extracted(this.route, [x, y, z]);
  }

  /** His progress, in whole percents of the route: 100 once out alone. */
  public percent(): number {
    return this.out
      ? 100
      : Math.min(99, Math.floor((100 * this.best) / (this.route.length || 1)));
  }

  /** Whether the match is over: the VIP out, or downed `limit` times. */
  public done(limit: number): boolean {
    return this.out || this.downs >= limit;
  }

  /** The winner of a match that is over: red with the VIP out, else blue (downs or the clock). */
  public winner(): number {
    return this.out ? ESCORTS : STOPPERS;
  }

  /** Where a downed VIP, or a new one, comes back: the route's last corner he got past. */
  public spot(): Vec3 {
    return spotOf(this.route, this.best);
  }

  /** A new match: no VIP until the next appoint(), no down, back at the start. */
  public reset(): void {
    this.vip = -1;
    this.downs = 0;
    this.best = 0;
    this.escorted = false;
    this.out = false;
  }
}
