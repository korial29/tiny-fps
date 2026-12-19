// The zone's side of a match, on the host: who holds it and the ticks each team has held it.
import { TICK_HZ } from '../constants/core';
import type { PlayerState } from '../types';
import type { World } from '../world';
import { HOLD } from './data';
import { holderOf } from '.';
import type { Vec3 } from '.';
import { zoneOf } from './place';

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
