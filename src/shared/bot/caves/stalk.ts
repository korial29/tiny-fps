// The caves' brood over the ceiling (docs/CAVES.md "Walls and ceiling"; Sight.brood). It goes up a wall near by
// and on under the rock, crosses it toward him, waits over him, warns for ALOFT.WARN ticks, still, and drops,
// claws first; then it fights on the floor a while. It comes off the rock by no other way than that warned
// drop, but for a stumble or its death. How many are up at once and the time between two drops are the room's
// (room/caves/aloft.ts). One that waited on a wall for its ambush leaps off it as the lurker does (lurk.ts).
import { PLAYER_H } from '../../constants/core';
import { BLOW, TAILS } from '../../constants/health';
import { ALOFT } from '../../caves/data';
import { DT } from '../../physics/maths';
import { eyeHeight, gravity, norm } from '../../physics';
import { overhead } from '../../physics/state';
import { KEY, MODE } from '../../types';
import type { PlayerState } from '../../types';
import { hidden } from '../../world';
import { flat, toward } from '../geometry';
import type { Lurk } from '../lurk';
import type { Intent, Sight } from '../types';
import { CLIMB, CROSS, FLOOR_TICKS, LEAD, OVER, WAIT, WALL } from './data';
import { diveAt } from './dive';
import type { BroodSight } from './types';
import { UP, goOn, stays, trialOf, turnOver } from './ways';
import type { Trial } from './ways';

const { FORWARD, SPRINT, JUMP, FIRE } = KEY;
const { reach: CLAWS, strike: STRIKE } = TAILS[BLOW.CLAW_L];

type Phase = 'floor' | 'climb' | 'cross' | 'warn' | 'drop';

export class Stalk {
  private phase: Phase = 'floor';
  /** The tick the phase began, and from which it may look for a wall. */
  private since = 0;
  private next = 0;
  /** The wall it goes up, a yaw; the sides it has looked at. */
  private wall = 0;
  private looked = 0;
  /** The way up it plays ahead, and the foot of the wall it found. */
  private trial: Trial | undefined;
  private foot: Trial['foot'];
  /** Under the ceiling: the side it last turned to off its way. */
  private side = 1;
  /** The nearest it has been to him, and when; the ticks it still waits over him. */
  private best = Infinity;
  private bestAt = 0;
  private wait = 0;
  private struck = false;
  /** Whether it is still on the wall of its lair: any other it holds is a climb of its way's (movement.ts). */
  private lair = true;
  /** How high it is on a wall its way took it up, and since when it has got no further. */
  private high = 0;
  private highAt = 0;

  /** Whether it is on its way up, there or coming down: the goal and the way wait. */
  get busy(): boolean {
    return this.phase !== 'floor';
  }

  /** The ticks before it drops, 0 the tick it does; -1 when it does not warn (Bot.dive). */
  dive(t: number): number {
    return this.phase === 'warn'
      ? this.since + ALOFT.WARN - t
      : this.phase === 'drop' && this.since === t
        ? 0
        : -1;
  }

  /** Its input this tick, or undefined when it goes about its goal on the floor. */
  think(
    s: Sight,
    { climbs: may, dives }: BroodSight,
    t: number,
    lurk: Lurk,
    rnd: () => number,
  ): Intent | undefined {
    const p = s.me.state;
    let prey: PlayerState | undefined;
    for (const { team, state } of s.others) {
      const near = prey ? flat(p.x, p.z, prey.x, prey.z) : Infinity;
      if (team !== s.me.team && !state.down && flat(p.x, p.z, state.x, state.z) < near) {
        prey = state;
      }
    }
    if (overhead(p)) {
      if (this.phase !== 'cross' && this.phase !== 'warn') {
        this.start('cross', t);
        [this.best, this.wait] = [Infinity, WAIT[0] + rnd() * (WAIT[1] - WAIT[0])];
      }
    } else if (this.phase === 'cross' || this.phase === 'warn') {
      // Thrown off the rock.
      this.land(t);
    }
    if (!prey) {
      return overhead(p) ? { keys: 0, yaw: p.yaw, pitch: 0 } : undefined;
    }
    switch (this.phase) {
      case 'floor':
        return this.look(s, prey, may, t, lurk);
      case 'climb':
        return this.climb(p, t);
      case 'cross':
        return this.cross(s, prey, dives, t);
      case 'warn':
        return this.warn(s, prey, t);
      case 'drop':
        return this.drop(p, prey, t);
    }
  }

  private start(phase: Phase, t: number): void {
    [this.phase, this.since] = [phase, t];
  }

  private land(t: number): void {
    this.start('floor', t);
    this.next = t + FLOOR_TICKS;
  }

  /** On the floor: a wall to go up, one side looked at each time. On a wall already, its lair's: it waits on it for him near by, else goes on up. */
  private look(s: Sight, q: PlayerState, may: boolean, t: number, lurk: Lurk): Intent | undefined {
    const p = s.me.state;
    const d = flat(p.x, p.z, q.x, q.z);
    this.lair &&= p.mode === MODE.CLING;
    if (lurk.busy) {
      this.trial = undefined;
      return undefined;
    }
    if (this.lair) {
      if (d < 2 * WALL.REACH) {
        lurk.watch(p, q.id, t);
        return undefined;
      }
      [this.wall, this.foot] = [[0, 3, 1, 2, 0][p.wall] * (Math.PI / 2), undefined];
      this.start('climb', t);
      return this.climb(p, t);
    }
    if (p.mode === MODE.CLING) {
      return this.held(p, t);
    }
    this.highAt = t;
    if (!may || !p.ground || p.stun || t < this.next || d < WALL.NEAR || d > WALL.FAR || !s.kit) {
      return undefined;
    }
    this.trial ??= trialOf(s.world, p, (this.looked++ % 4) * (Math.PI / 2));
    const up = this.trial ? goOn(s.world, this.trial, s.kit) : false;
    if (up === undefined) {
      return undefined;
    }
    const { yaw, foot } = this.trial ?? {};
    this.trial = undefined;
    this.next = t + (this.looked % 4 ? CLIMB.LOOK : CLIMB.AGAIN);
    if (!up || yaw === undefined) {
      return undefined;
    }
    [this.wall, this.foot] = [yaw, foot];
    this.start('climb', t);
    return this.climb(p, t);
  }

  /** Up a wall on its way to him: once it gets no further, under the rock or a lip, it lets go, or it would hang there for good. */
  private held(p: PlayerState, t: number): Intent | undefined {
    if (Math.abs(p.y - this.high) > CLIMB.GAIN) {
      [this.high, this.highAt] = [p.y, t];
    }
    return t - this.highAt > CLIMB.HELD ? { keys: KEY.CROUCH, yaw: p.yaw, pitch: 0 } : undefined;
  }

  private climb(p: PlayerState, t: number): Intent | undefined {
    if (t - this.since > CLIMB.TICKS) {
      this.land(t);
      return p.mode === MODE.CLING ? { keys: KEY.CROUCH, yaw: p.yaw, pitch: 0 } : undefined;
    }
    // To the wall's foot first: it went on about its goal while the way up was played ahead.
    const [x, z] = this.foot ?? [p.x, p.z];
    const yaw = p.ground && flat(p.x, p.z, x, z) > CLIMB.FOOT ? toward(p.x, p.z, x, z) : this.wall;
    return { keys: UP, yaw, pitch: 0 };
  }

  /** Its look at him from the rock. */
  private at(p: PlayerState, q: PlayerState, d: number): { yaw: number; pitch: number } {
    return {
      yaw: d > 0.2 ? toward(p.x, p.z, q.x, q.z) : p.yaw,
      pitch: Math.atan2(q.y + 1.1 - p.y - eyeHeight(p), Math.max(d, 0.1)),
    };
  }

  /**
   * Over the ceiling to him, then over him as he goes; once it has waited, or has no way nearer, it warns
   * when it is its turn. With no way on it hangs where it is: farther than it can drop from, it lets itself
   * down on the floor there, warned too.
   */
  private cross(s: Sight, q: PlayerState, dives: boolean, t: number): Intent {
    const p = s.me.state;
    const look = this.at(p, q, flat(p.x, p.z, q.x, q.z));
    // Over where he will be once it has warned and fallen.
    const [x, z] = [q.x + q.vx * LEAD, q.z + q.vz * LEAD];
    const d = flat(p.x, p.z, x, z);
    if (d < this.best - 0.3) {
      [this.best, this.bestAt] = [d, t];
    }
    const near = d < OVER.DROP;
    this.wait -= +near;
    const seen = near && !hidden(s.world, [p.x, p.y, p.z], [q.x, q.y + PLAYER_H / 2, q.z]);
    const lost = t - this.since > CROSS.TICKS || (!near && t - this.bestAt > CROSS.STUCK);
    if (dives && ((this.wait <= 0 && seen) || lost)) {
      this.start('warn', t);
      return { keys: 0, ...look };
    }
    if (d < OVER.NEAR) {
      return { keys: 0, ...look };
    }
    const way = toward(p.x, p.z, x, z);
    const turned = turnOver(s.world, p, way, this.side);
    if (turned === undefined) {
      return { keys: 0, ...look };
    }
    this.side = Math.sign(turned) || this.side;
    const run = d > OVER.RUN ? SPRINT : 0;
    const go = { keys: FORWARD | run, yaw: norm(way + turned), pitch: look.pitch };
    return stays(s.world, p, go, s.kit) ? go : { keys: 0, ...look };
  }

  private warn(s: Sight, q: PlayerState, t: number): Intent {
    const p = s.me.state;
    if (t - this.since < ALOFT.WARN) {
      return { keys: 0, ...this.at(p, q, flat(p.x, p.z, q.x, q.z)) };
    }
    this.start('drop', t);
    this.struck = false;
    return { keys: JUMP, ...diveAt(p, q, gravity(s.world)) };
  }

  /** In the air, its way set: the claws out as he comes in their reach. */
  private drop(p: PlayerState, q: PlayerState, t: number): Intent | undefined {
    if (p.ground || p.mode === MODE.SWIM || t - this.since > CLIMB.TICKS) {
      this.land(t);
      return undefined;
    }
    const soon = p.y + p.vy * STRIKE * DT;
    const d = flat(p.x, p.z, q.x, q.z);
    const claws = !this.struck && d < CLAWS && soon < q.y + PLAYER_H && p.y > q.y - 1;
    this.struck ||= claws;
    return { keys: claws ? FIRE : 0, ...this.at(p, q, d) };
  }
}
