// A bot's way planning (nav.ts), under its goals (goal.ts): the way to a goal, and whether its duty
// is urgent enough to take the quickest one.
import { GRAB_MAX } from '../constants/movement';
import { ashore, locate, navOf, path } from '../nav';
import type { Vec3 } from '../nav';
import { surface } from '../physics/control';
import { MODE } from '../types';
import type { PlayerState } from '../types';
import type { World } from '../world';
import { BotCombat } from './combat';
import { GIVE_UP } from './constants';
import { FOLLOW, WARD } from './follow';
import { at, flat } from './geometry';
import { ordered } from './order';

export class BotPlan extends BotCombat {
  /** Where the enemy was that its way ended in the water under (plan()), and the tick it may go for him again. */
  protected beyond: { at: Vec3; till: number } | undefined;

  /** Whether its goal moves with someone it keeps by, beside an escort's owner (Bot.decide()). */
  protected trails(): boolean {
    return false;
  }

  protected urgent(why = this.why): boolean {
    return (
      why === 'flag home' || why === 'chase carrier' || why === 'return flag' || why === 'contest'
    );
  }

  protected plan(w: World, p: PlayerState, goal: Vec3): void {
    this.goal = goal;
    this.plannedWhy = this.why;
    this.planned = this.ticks;
    // The carrier and the bots on urgent flag duty go the quickest way: routes are for spreading
    // the attack. Not a body that jumps unlike the marine the links were flown with: it keeps to
    // the route it knows.
    // So does an escort after its owner (follow.ts) and a bot on its way to a rack.
    // A bot under a commander's order (order.ts) takes the shortest way (nav/short.ts), whatever its
    // body: its jumps always succeed (sure/; the user, 2026-12-22). Not at the wheel: the car
    // follows the way's points (valet.ts), and straight over the relief it leaves the ground.
    const command = ordered(this.why);
    const short = command && p.mode !== MODE.RIDE;
    const direct =
      short ||
      ((this.urgent() || this.why === FOLLOW || this.why === WARD || command) && !this.steer) ||
      this.why.endsWith(' rack');
    const nav = navOf(w, this.climbs);
    // The route it prefers, one of the world's: the bots of a team spread over them.
    // A stuck ordered bot plans the shortest way again, then steps aside; stuck still, it takes
    // the routes in turn (unstick.ts).
    const turn = this.reroute > 1 ? this.reroute - 1 : 0;
    const prefer = turn ? (this.mate + turn) % nav.ways : direct ? -1 : this.mate % nav.ways;
    // A swimmer swims on the mesh's deep water (Poly.wet); off it (out at sea, a world with no
    // relief) he first makes for the nearest sand he can wade out on.
    const out =
      p.mode === MODE.SWIM && !this.rackSteps && locate(nav, w, at(p))[0] < 0
        ? ashore(nav, w, at(p))
        : undefined;
    this.steps =
      this.rackSteps ??
      (out
        ? [{ to: out }, ...path(nav, w, out, goal, prefer, short)]
        : path(nav, w, at(p), goal, prefer, short));
    this.rackSteps = undefined;
    // A way that ends in deep water under a top too high to pull itself onto leads nowhere, and round
    // the column for ever: an enemy up there is left alone (strikes()).
    const end = this.steps.at(-1)!.to;
    if (w.def.water !== undefined && end[1] <= surface(w) && goal[1] > end[1] + GRAB_MAX) {
      this.beyond = { at: goal, till: this.ticks + GIVE_UP };
    }
    // A dead end of the mesh (a ledge it came down on): the way stops where it stands, so it makes
    // straight for the goal as a body off the mesh does, off a drop that does not hurt.
    const [x, , z] = this.steps[0].to;
    if (this.steps.length === 1 && this.steps[0].to !== goal && flat(p.x, p.z, x, z) < 1) {
      this.steps = [{ to: goal }];
    }
    this.step = 0;
    this.flight = undefined;
    this.best = Infinity;
    this.better = this.ticks;
  }
}
