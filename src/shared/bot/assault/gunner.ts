// How a bot lays a mounted gun (bot/assault/goal.ts gunning()): the foe it stays on, his speed as it
// makes it out, the point ahead of him a bolt takes its flight to reach, and its aim's slow wander.
import { GUN_BOLT_SPEED } from '../../constants/guns';
import { TICK_HZ } from '../../constants/core';
import type { Vec3 } from '../../nav';
import type { Seat } from '../../assault/types';
import type { World } from '../../world';
import type { Persona, Seen } from '../types';
import { aimAt, chestOf, gunTarget } from '.';
import {
  GUN_CARRY,
  GUN_COLD,
  GUN_HOME,
  GUN_KEEP,
  GUN_LEAD,
  GUN_SHAKE,
  GUN_TRACK,
  GUN_WANDER,
} from './data';

const dist = (seat: Seat, { state: q }: Seen): number =>
  Math.hypot(q.x - seat[0], q.y - seat[1], q.z - seat[2]);

export class Lay {
  /** Its foe's id, -1 for none, and the tick he came in sight. */
  foe = -1;

  since = 0;

  /** The tick it began to find its range (GUN_HOME). */
  private homed = 0;

  /** Where he was at the last tick and his speed, m/s, as it makes it out. */
  private last: Vec3 = [0, 0, 0];

  private v: Vec3 = [0, 0, 0];

  private err: [yaw: number, pitch: number] = [0, 0];

  /**
   * The foe in the arc and in sight it shoots at: the one it is on, while no other is GUN_KEEP
   * metres nearer the gun; else the nearest.
   */
  pick(
    w: World,
    seat: Seat,
    team: number,
    others: readonly Seen[],
    ticks: number,
  ): Seen | undefined {
    const near = gunTarget(w, seat, team, others);
    const was =
      near && near.id !== this.foe
        ? gunTarget(
            w,
            seat,
            team,
            others.filter(o => o.id === this.foe),
          )
        : undefined;
    const foe = near && was && dist(seat, was) - dist(seat, near) < GUN_KEEP ? was : near;
    if (foe && foe.id !== this.foe) {
      const { x, y, z } = foe.state;
      // From one man to the next he keeps part of the range he had found; with no one in sight, none.
      const had = this.foe < 0 ? 0 : Math.min(ticks - this.homed, GUN_HOME * TICK_HZ);
      [this.since, this.homed] = [ticks, ticks - had * GUN_CARRY];
      [this.last, this.v] = [
        [x, y, z],
        [0, 0, 0],
      ];
    }
    this.foe = foe ? foe.id : -1;
    return foe;
  }

  /** The yaw and pitch it wants the gun on `seat` at, for `foe`: once a tick. */
  want(
    seat: Seat,
    foe: Seen,
    persona: Persona,
    ticks: number,
    rnd: () => number,
  ): [yaw: number, pitch: number] {
    const { x, y, z } = foe.state;
    const { last, v } = this;
    const at: Vec3 = [x, y, z];
    // By the ground he covers: his own speed says nothing of the slope he climbs.
    for (let i = 0; i < 3; i++) {
      v[i] += ((at[i] - last[i]) * TICK_HZ - v[i]) * GUN_TRACK;
      last[i] = at[i];
    }
    const flight = (dist(seat, foe) / GUN_BOLT_SPEED) * (1 - (1 - persona.lead) * GUN_LEAD);
    const [yaw, pitch] = aimAt(seat, [
      x + v[0] * flight,
      y + chestOf(foe.state) + v[1] * flight,
      z + v[2] * flight,
    ]);
    // He finds his range by his bolts: wide on a man just come out, on him after GUN_HOME seconds.
    const cold = Math.max(0, 1 - (ticks - this.homed) / (GUN_HOME * TICK_HZ));
    const shake = persona.shake * GUN_SHAKE * (1 + GUN_COLD * cold);
    this.err = [
      this.err[0] * GUN_WANDER + shake * (2 * rnd() - 1),
      this.err[1] * GUN_WANDER + (shake / 2) * (2 * rnd() - 1),
    ];
    return [yaw + this.err[0], pitch + this.err[1]];
  }
}
