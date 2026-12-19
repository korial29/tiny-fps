// Escort's goals (mode 'escort', bot/vip/): over assassination's goals (bot/assassination/goal.ts),
// by the roles the room deals once a tick (vipSquad()). The VIP walks his way to the extraction
// while escorted and stops otherwise (the room holds him too: room/vip.ts), never fighting. Red: his
// two nearest bots keep by him, one just ahead on the route and one behind at his side, facing the
// threat; the others scout ahead along the route and take the high ground near the extraction;
// while he is down, all hold his comeback spot. Blue: most lie in ambush on the route ahead of him,
// one in three harasses his guards, and near the extraction all fall back to defend it.
import type { Vec3 } from '../../nav';
import { norm } from '../../physics';
import { ESCORTS } from '../../vip/data';
import { KEY, MODE } from '../../types';
import { BotHunt } from '../assassination/goal';
import { ARM, REPLAN, SWEEP } from '../constants';
import { leaderOf } from '../follow';
import { at, flat, toward } from '../geometry';
import type { Intent, Seen, Sight } from '../types';
import {
  ambushSpot,
  guardSpot,
  highGround,
  landingOf,
  placeOf,
  rankOf,
  ringSpot,
  routeSpot,
  vipSquad,
  wayOf,
} from '.';
import type { VipSight } from '.';
import {
  AMBUSH_AHEAD,
  AMBUSH_STEP,
  DEFEND_R,
  DEFEND_SPOT,
  GUARD_HUNT,
  GUARD_MEND,
  HIGH_R,
  HOLD_R,
  LEG_WITH,
  REGROUP_TICKS,
  SCOUT_AHEAD,
  SCOUT_STEP,
  SPOT_EVERY,
} from './data';

const { CROUCH, DASH, FORWARD, SPRINT } = KEY;

export class BotVip extends BotHunt {
  /** A scout's or an ambusher's spot, and the tick it chooses again. */
  private watchAt: Vec3 | undefined;

  private watchTill = 0;

  protected goalOf(s: Sight): Vec3 {
    const v = s.vip;
    if (!v || leaderOf(s)) {
      return super.goalOf(s);
    }
    const vip = s.others.find(o => o.id === v.id);
    // Before the VIP is chosen they fight as deathmatch's bots do (alone()).
    if (!vip) {
      return this.alone(s);
    }
    return s.me.team === ESCORTS ? this.escort(s, v, vip) : this.stopper(s, v, vip);
  }

  /** The VIP's walk, his guards, the hold of his comeback spot and the defence go the quickest way. */
  protected urgent(why = this.why): boolean {
    return (
      why === 'vip' ||
      why === 'bodyguard' ||
      why === 'hold' ||
      why === 'defend' ||
      super.urgent(why)
    );
  }

  /** A guard's goal moves with the VIP: it keeps its way on a leg, as an escort does. */
  protected trails(): boolean {
    return this.why === 'bodyguard' || super.trails();
  }

  /** The foes up that it can strike. */
  private foesOf(s: Sight): Seen[] {
    return s.others.filter(o => o.team !== s.me.team && !o.state.down && this.strikes(s, o));
  }

  /** The one of `list` nearest (x, z) on the ground plan; the first on a tie. */
  private nearestTo(x: number, z: number, list: readonly Seen[]): Seen | undefined {
    let best: Seen | undefined;
    let d = Infinity;
    for (const o of list) {
      const e = flat(x, z, o.state.x, o.state.z);
      if (e < d) {
        [best, d] = [o, e];
      }
    }
    return best;
  }

  /** At `spot`, it looks toward `to`, else along `yaw` with a slow sweep. */
  private watch(s: Sight, spot: Vec3, to: Vec3 | undefined, yaw: number): void {
    const p = s.me.state;
    if (flat(p.x, p.z, spot[0], spot[2]) < 1.5) {
      this.gaze = to
        ? toward(p.x, p.z, to[0], to[2])
        : norm(yaw + SWEEP * Math.sin(this.ticks / 50 + this.id));
    }
  }

  /** The spot it holds now, from `find`, worked out again every SPOT_EVERY ticks or on a new duty. */
  private posted(find: () => Vec3): Vec3 {
    if (!this.watchAt || this.ticks >= this.watchTill || this.plannedWhy !== this.why) {
      this.watchAt = find();
      this.watchTill = this.ticks + SPOT_EVERY;
    }
    return this.watchAt;
  }

  /** Red's goal round the VIP `vip`, by its role (vipSquad()). */
  private escort(s: Sight, v: VipSight, vip: Seen): Vec3 {
    const { me, others, world } = s;
    const p = me.state;
    const home = world.def.teams[me.team];
    const { roles } = s.squad ?? vipSquad(me.team, [{ ...me, bot: true }, ...others], v);
    const role = roles.get(me.id);
    const place = placeOf(v, vip);
    // A guard, and every bot while he is down, keeps by him: it leaves him for nothing farther.
    const guard = role === 'bodyguard' || !!vip.state.down;
    const by = (q: Vec3) => !guard || flat(q[0], q[2], place[0], place[2]) < GUARD_MEND;
    // A blade or claws run at an enemy close by; a guard only at one close to him.
    const prey = this.prey(s);
    if (prey && (!guard || flat(prey.state.x, prey.state.z, place[0], place[2]) < GUARD_HUNT)) {
      this.why = 'hunt';
      return at(prey.state);
    }
    const pack = this.mend(s) ?? this.boon(s);
    if (pack && by(pack)) {
      return pack;
    }
    if (
      this.bare(s) &&
      home.rack &&
      flat(p.x, p.z, home.rack[0], home.rack[2]) < ARM &&
      by(home.rack)
    ) {
      this.why = 'gun rack';
      return home.rack;
    }
    const threat = this.nearestTo(place[0], place[2], this.foesOf(s));
    const to = threat && at(threat.state);
    if (vip.state.down) {
      // All hold his comeback spot, round it by id, facing out.
      this.why = 'hold';
      const mates = others.filter(o => o.team === me.team && o.id !== v.id);
      const k = mates.filter(o => o.id < me.id).length;
      const spot = ringSpot(world, place, HOLD_R, k, mates.length + 1, this.climbs);
      this.watch(s, spot, to, toward(place[0], place[2], spot[0], spot[2]));
      return spot;
    }
    const ahead = wayOf(v.route, v.along, place);
    if (role === 'bodyguard') {
      this.why = 'bodyguard';
      const rank = rankOf(roles, me.id, 'bodyguard');
      // By him, it takes the leg ahead with him; farther, it first catches him up.
      const land =
        flat(p.x, p.z, place[0], place[2]) < LEG_WITH
          ? landingOf(v.route, v.along, place)
          : undefined;
      const spot = land ?? guardSpot(world, place, ahead, rank, this.climbs);
      this.watch(s, spot, to, ahead);
      return spot;
    }
    // A scout fetches a rack on its way, as a flag's attackers do (onWay()).
    const rack = this.detour(s, [home]);
    if (rack) {
      return rack;
    }
    this.why = 'scout';
    const rank = rankOf(roles, me.id, 'scout');
    const spot = this.posted(() => {
      if (v.route.length - v.along < HIGH_R) {
        const tops = highGround(world, v.route);
        return tops[rank % tops.length];
      }
      const d = v.along + SCOUT_AHEAD + rank * SCOUT_STEP;
      return routeSpot(world, v.route, d, v.along, this.climbs);
    });
    const front = this.nearestTo(spot[0], spot[2], this.foesOf(s));
    this.watch(s, spot, front && at(front.state), ahead);
    return spot;
  }

  /** Blue's goal against the VIP `vip`, by its role (vipSquad()). */
  private stopper(s: Sight, v: VipSight, vip: Seen): Vec3 {
    const { me, others, world } = s;
    const p = me.state;
    const home = world.def.teams[me.team];
    const { roles } = s.squad ?? vipSquad(me.team, [{ ...me, bot: true }, ...others], v);
    const role = roles.get(me.id);
    const place = placeOf(v, vip);
    if (vip.state.down) {
      this.downSeen = this.ticks;
    }
    // After each of his downs, blue leaves him to come back: no blade runs at prey and no harass
    // till REGROUP_TICKS on, it makes for its ambush ahead.
    const regroups = this.ticks - this.downSeen < REGROUP_TICKS;
    const prey = regroups ? undefined : this.prey(s);
    if (prey) {
      this.why = 'hunt';
      return at(prey.state);
    }
    const pack = this.mend(s) ?? this.boon(s);
    if (pack) {
      return pack;
    }
    if (this.bare(s) && home.rack && flat(p.x, p.z, home.rack[0], home.rack[2]) < ARM) {
      this.why = 'gun rack';
      return home.rack;
    }
    const seen = vip.state.down ? undefined : place;
    if (v.route.length - v.along < DEFEND_R) {
      // All round the extraction, by id, facing him.
      this.why = 'defend';
      const mates = others.filter(o => o.team === me.team);
      const k = mates.filter(o => o.id < me.id).length;
      const spot = ringSpot(world, v.extract, DEFEND_SPOT, k, mates.length + 1, this.climbs);
      this.watch(s, spot, seen, 0);
      return spot;
    }
    const rack = this.detour(s, [home]);
    if (rack) {
      return rack;
    }
    if (role === 'harass' && !regroups) {
      // The red bot up nearest him: one of his guards.
      const guard = this.nearestTo(
        place[0],
        place[2],
        this.foesOf(s).filter(o => o.id !== v.id),
      );
      this.why = 'harass';
      return guard ? at(guard.state) : place;
    }
    this.why = 'ambush';
    const rank = rankOf(roles, me.id, 'ambush');
    const spot = this.posted(() => {
      const d = v.along + AMBUSH_AHEAD + rank * AMBUSH_STEP;
      const on = routeSpot(world, v.route, d, v.along, this.climbs);
      return ambushSpot(world, on, place, this.climbs);
    });
    this.watch(s, spot, seen, 0);
    return spot;
  }

  /**
   * The VIP's intent, or undefined for any other bot: escorted, he walks his way to the extraction
   * (the sprint and the dash on a leg of it alone, its run-ups and leaps); unescorted on the ground
   * he stops and crouches. He never fights.
   */
  protected convoy(s: Sight): Intent | undefined {
    const v = s.vip;
    if (!v || v.id !== s.me.id) {
      return undefined;
    }
    const p = s.me.state;
    this.why = 'vip';
    this.foe = -1;
    this.pitch = 0;
    if (!v.escorted && p.ground) {
      this.goal = undefined;
      return { keys: CROUCH, yaw: this.aim, pitch: 0 };
    }
    const afloat = p.mode === MODE.SWIM;
    if (
      (p.ground || afloat) &&
      (!this.goal || (!this.steps.some(st => st.leg) && this.ticks - this.planned > REPLAN))
    ) {
      this.plan(s.world, p, v.extract);
    }
    if (!this.goal) {
      return { keys: FORWARD, yaw: p.yaw, pitch: 0 };
    }
    const move = this.pilot(p);
    const leg = this.steps[this.step]?.leg;
    this.look = this.aim = move.yaw;
    return { keys: leg ? move.keys : move.keys & ~(SPRINT | DASH), yaw: move.yaw, pitch: 0 };
  }
}
