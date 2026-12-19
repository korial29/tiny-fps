// Assassination's goals (mode 'assassination', bot/assassination/): over the flags' goals of
// goal.ts, by the roles the room deals once a tick (hitSquad()). The officer holds a spot round his
// base away from the attackers, fights only when cornered and flees when hurt; two guards keep by
// him facing the threat, the other defenders intercept; most attackers hunt the officer, one in
// three fights his guards, and all regroup on his side after each down.
import { ATTACKERS } from '../../assassination/data';
import type { Vec3 } from '../../nav';
import { norm } from '../../physics';
import { ARM, SWEEP } from '../constants';
import { leaderOf } from '../follow';
import { at, flat, toward } from '../geometry';
import { BotGoal } from '../goal';
import type { Seen, Sight } from '../types';
import { besideOf, flankOf, hitSquad, officerSpot, placeOf, regroupOf } from '.';
import type { HitSight } from '.';
import {
  CORNER,
  FLEE_HP,
  FLEE_PACK,
  GUARD_HUNT,
  GUARD_R,
  INTERCEPT_R,
  REGROUP_TICKS,
  SCREEN,
  SPOT_EVERY,
  SPOT_WALK,
} from './data';

export class BotHunt extends BotGoal {
  /** The officer: the spot he holds or flees to, and the tick he chooses again (officerSpot()). */
  protected keep: Vec3 | undefined;

  protected keepTill = 0;

  /**
   * The tick it last saw the officer down, or his downs grow: the attackers regroup till
   * REGROUP_TICKS after it. The downs it last saw: back at 0, a new round, no regroup.
   */
  protected downSeen = -Infinity;

  protected downs = 0;

  protected goalOf(s: Sight): Vec3 {
    if (!s.hit || leaderOf(s)) {
      return super.goalOf(s);
    }
    const officer = s.me.id === s.hit.officer ? s.me : s.others.find(o => o.id === s.hit!.officer);
    // Before the officer is chosen they fight as deathmatch's bots do (alone()).
    return officer ? this.hunted(s, s.hit, officer) : this.alone(s);
  }

  /** The flight is the quickest way, as the flags' urgent duties are. */
  protected urgent(why = this.why): boolean {
    return why === 'flee' || super.urgent(why);
  }

  /**
   * The officer holding his spot or in flight keeps out of fights till cornered: true while no
   * attacker is within CORNER metres.
   */
  protected flees(s: Sight): boolean {
    if (this.why !== 'flee' && this.why !== 'officer') {
      return false;
    }
    const p = s.me.state;
    return !s.others.some(
      o => o.team !== s.me.team && !o.state.down && flat(p.x, p.z, o.state.x, o.state.z) < CORNER,
    );
  }

  /** The attackers up that it can strike. */
  private foes(s: Sight): Seen[] {
    return s.others.filter(o => o.team !== s.me.team && !o.state.down && this.strikes(s, o));
  }

  /** Assassination's goal, by its role in `hit` round `officer`. */
  private hunted(s: Sight, hit: HitSight, officer: Seen): Vec3 {
    const { me, others, world } = s;
    if (me.id === officer.id) {
      return this.officer(s);
    }
    const p = me.state;
    const home = world.def.teams[me.team];
    const place = placeOf(world, officer);
    const { roles } = s.squad ?? hitSquad(me.team, [{ ...me, bot: true }, ...others], hit, world);
    const role = roles.get(me.id);
    const attacks = me.team === ATTACKERS;
    if (hit.downs !== this.downs) {
      this.downSeen = hit.downs > this.downs ? this.ticks : -Infinity;
      this.downs = hit.downs;
    }
    if (officer.state.down) {
      this.downSeen = this.ticks;
    }
    // Regrouping, the attackers leave the blades' prey and the racks.
    const regroups = attacks && this.ticks - this.downSeen < REGROUP_TICKS;
    const prey = regroups ? undefined : this.prey(s);
    // A guard runs at one close to the officer only.
    if (
      prey &&
      (role !== 'bodyguard' || flat(prey.state.x, prey.state.z, place[0], place[2]) < GUARD_HUNT)
    ) {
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
    if (attacks) {
      if (regroups) {
        this.why = 'regroup';
        const spot = regroupOf(world);
        if (flat(p.x, p.z, spot[0], spot[2]) < 1.5) {
          this.gaze = toward(p.x, p.z, place[0], place[2]);
        }
        return spot;
      }
      // The racks on the way to the defenders' base, as a flag's attackers fetch them (onWay()).
      const rack = this.detour(s, [home]);
      if (rack) {
        return rack;
      }
      if (role === 'engage') {
        const guard = this.nearest(
          p,
          this.foes(s).filter(o => o.id !== officer.id),
        );
        if (guard) {
          this.why = 'engage';
          return at(guard.state);
        }
      }
      this.why = 'hunt officer';
      return at(officer.state);
    }
    // The threat: the attacker nearest the officer's place.
    const threat = this.nearest({ x: place[0], z: place[2] }, this.foes(s));
    const to = threat && at(threat.state);
    if (role === 'bodyguard') {
      this.why = 'bodyguard';
      const spot = besideOf(world, place, to, GUARD_R, flankOf(roles, me.id), this.climbs);
      if (flat(p.x, p.z, spot[0], spot[2]) < 1.5) {
        this.gaze = to
          ? toward(p.x, p.z, to[0], to[2])
          : norm(
              toward(place[0], place[2], p.x, p.z) + SWEEP * Math.sin(this.ticks / 50 + this.id),
            );
      }
      return spot;
    }
    if (to && flat(place[0], place[2], to[0], to[2]) < INTERCEPT_R) {
      this.why = 'intercept';
      return to;
    }
    this.why = 'screen';
    const spot = besideOf(world, place, to, SCREEN, 0, this.climbs);
    if (to && flat(p.x, p.z, spot[0], spot[2]) < 1.5) {
      this.gaze = toward(p.x, p.z, to[0], to[2]);
    }
    return spot;
  }

  /**
   * The officer's goal: hurt below FLEE_HP of his health, a health pack within FLEE_PACK that he is
   * nearer than every attacker, else the spot farthest from them ('flee'); else the spot he holds
   * (officerSpot()), chosen again every SPOT_EVERY ticks, watching the nearest attacker from it.
   */
  private officer(s: Sight): Vec3 {
    const p = s.me.state;
    const foes = this.foes(s).map(o => at(o.state));
    const flee = !!s.kit && p.hp <= s.kit.hp * FLEE_HP;
    if (flee) {
      this.why = 'flee';
      let best: Vec3 | undefined;
      let nearest = FLEE_PACK;
      for (const q of s.packs ?? []) {
        const d = flat(p.x, p.z, q[0], q[2]);
        if (d < nearest && foes.every(f => flat(f[0], f[2], q[0], q[2]) > d)) {
          [best, nearest] = [q, d];
        }
      }
      if (best) {
        return best;
      }
    } else {
      this.why = 'officer';
    }
    if (!this.keep || this.ticks >= this.keepTill) {
      this.keep = officerSpot(s.world, at(p), foes, flee ? 0 : SPOT_WALK);
      this.keepTill = this.ticks + SPOT_EVERY;
    }
    const near = this.nearest(p, this.foes(s));
    if (near && flat(p.x, p.z, this.keep[0], this.keep[2]) < 1.5) {
      this.gaze = toward(p.x, p.z, near.state.x, near.state.z);
    }
    return this.keep;
  }

  /** The one of `list` nearest (x, z) on the ground plan; the first on a tie. */
  private nearest(from: { x: number; z: number }, list: readonly Seen[]): Seen | undefined {
    let best: Seen | undefined;
    let d = Infinity;
    for (const o of list) {
      const e = flat(from.x, from.z, o.state.x, o.state.z);
      if (e < d) {
        [best, d] = [o, e];
      }
    }
    return best;
  }
}
