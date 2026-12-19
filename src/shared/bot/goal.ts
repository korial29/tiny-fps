import { FLAK_MAX } from '../flak/constants';
import { STEP_H } from '../constants/core';
import { touches } from '../ctf';
import { ashore, locate, navOf, path } from '../nav';
import type { Vec3 } from '../nav';
import { unseen } from '../ninja/clouds';
import { GRAB_MAX } from '../constants/movement';
import { eyeHeight, floorAt, norm } from '../physics';
import { surface } from '../physics/control';
import { aimedAt } from '../survival/crawler/body';
import { FLAG, MODE } from '../types';
import type { FlagState, PlayerState } from '../types';
import { driver, roadOf } from '../valet';
import type { TeamDef, World } from '../world';
import { BotCombat } from './combat';
import {
  ARM,
  BOON,
  DRIFT,
  FLAG_WAIT,
  FLAK_FLAG,
  FLAK_OFF,
  FLAK_WAY,
  GIVE_UP,
  HOVER,
  HUNT,
  HUNT_Y,
  LOW,
  MEND,
  MEND_KEEP,
  PAUSE,
  RACK_WAY,
  REPLAN,
  SWEEP,
} from './constants';
import { FOLLOW, WARD, leaderOf, spotBy } from './follow';
import { at, flat, toward } from './geometry';
import { round, squad } from './team';
import type { Intent, Seen, Sight } from './types';
import { contested, sidePosts, spotIn, zoneSquad } from './zone';
import type { ZoneSight } from './zone';
import { SPOT_TICKS, ZONE_NEAR } from './zone/data';
import { inZone } from '../zone';

export class BotGoal extends BotCombat {
  /** The power-up it went for at its last look, and those it gave up for this life (boon()). */
  protected sought: Vec3 | undefined;

  protected waived = new Set<Vec3>();

  /** Where the enemy was that its way ended in the water under (plan()), and the tick it may go for him again. */
  protected beyond: { at: Vec3; till: number } | undefined;

  /**
   * Whether the flak rack at `rack` lies on the attacker's way (the user, 2026-12-01: its detours
   * cost the flags taken): within FLAK_WAY metres of path, no more than FLAK_OFF metres longer than
   * the straight way to the enemy flag, and not with that flag within FLAK_FLAG of the bot.
   */
  protected onWay(s: Sight, rack: Vec3 | undefined): boolean {
    if (!rack) {
      return false;
    }
    const p = s.me.state;
    const theirs = s.flags[1 - s.me.team];
    // In king of the hill the way goes to the zone.
    const to: Vec3 = s.zone
      ? s.zone.at
      : theirs.state === FLAG.DROPPED
        ? [theirs.x, theirs.y, theirs.z]
        : s.world.def.teams[1 - s.me.team].base;
    const straight = flat(p.x, p.z, to[0], to[2]);
    return (
      straight > FLAK_FLAG &&
      flat(p.x, p.z, rack[0], rack[2]) < FLAK_WAY &&
      flat(p.x, p.z, rack[0], rack[2]) + flat(rack[0], rack[2], to[0], to[2]) - straight < FLAK_OFF
    );
  }

  /** Where it wants to be. */
  protected goalOf(s: Sight): Vec3 {
    const { me, others, flags, world } = s;
    const p = me.state;
    const { team } = me;
    const lead = leaderOf(s);
    if (lead) {
      this.why = lead.state.down ? WARD : FOLLOW;
      return spotBy(world, lead.state, me.id);
    }
    if (s.solo) {
      return this.alone(s);
    }
    if (s.zone) {
      return this.zoned(s, s.zone);
    }
    const home = world.def.teams[team];
    const [mine, theirs] = [flags[team], flags[1 - team]];
    // A player is chased where he stands, or will stand: on the floor under him when he is in the
    // air, unless that is the void of a gap he is jumping.
    const holder = (f: FlagState): Vec3 | undefined => {
      const h = others.find(o => o.id === f.by && !o.state.down)?.state;
      const y = h && floorAt(world, h.x, h.z, h.y + STEP_H);
      return h && [h.x, y! > h.y - HOVER ? y! : h.y, h.z];
    };
    if (theirs.state === FLAG.CARRIED && theirs.by === me.id) {
      if (mine.state === FLAG.CARRIED) {
        if (touches(p, home.base)) {
          this.flagWait ||= this.ticks;
        }
        if (this.flagWait && this.ticks - this.flagWait >= FLAG_WAIT) {
          const enemy = holder(mine);
          if (enemy) {
            this.why = 'chase carrier';
            return enemy;
          }
        }
      } else {
        this.flagWait = 0;
      }
      this.why = 'flag home';
      return home.base;
    }
    this.flagWait = 0;
    if (s.swarm) {
      const prey = others
        .filter(o => o.team !== team && !o.state.down)
        .reduce<Seen | undefined>(
          (best, o) =>
            !best ||
            flat(p.x, p.z, o.state.x, o.state.z) < flat(p.x, p.z, best.state.x, best.state.z)
              ? o
              : best,
          undefined,
        );
      if (prey) {
        this.why = 'hunt';
        return at(prey.state);
      }
    }
    const { roles, trouble } =
      s.squad ?? squad(team, [{ ...me, bot: true }, ...others], flags, world);
    const role = roles.get(me.id);
    const enemy = role === 'chase' ? holder(mine) : undefined;
    if (enemy) {
      this.why = 'chase carrier';
      return enemy;
    }
    if (role === 'return') {
      this.why = 'return flag';
      return [mine.x, mine.y, mine.z];
    }
    if (this.sortie.board) {
      this.why = 'station';
      return this.sortie.board;
    }
    const prey = this.prey(s);
    if (prey) {
      this.why = 'hunt';
      return at(prey.state);
    }
    // Mend after urgent flag duties have been dealt with.
    const pack = this.mend(s);
    if (pack) {
      return pack;
    }
    const boon = this.boon(s);
    if (boon) {
      return boon;
    }
    const h = role === 'escort' ? holder(theirs) : undefined;
    if (h) {
      this.why = 'escort';
      return h;
    }
    if (role === 'help' && trouble) {
      this.why = 'help';
      return at(trouble.state);
    }
    if (this.bare(s) && home.rack && flat(p.x, p.z, home.rack[0], home.rack[2]) < ARM) {
      this.why = 'gun rack';
      return home.rack;
    }
    // Detour for a weapon not yet carried, without abandoning urgent flag duties.
    const rack = role === 'attack' ? this.detour(s, [home]) : undefined;
    if (rack) {
      return rack;
    }
    if (role === 'guard') {
      this.why = 'guard';
      return this.patrol(world, p, home.base, world.def.teams[1 - team].base);
    }
    this.why = 'take flag';
    return theirs.state === FLAG.DROPPED
      ? [theirs.x, theirs.y, theirs.z]
      : world.def.teams[1 - team].base;
  }

  /**
   * The enemy it runs at, for a class whose blade or claws reach no farther than an arm: one it sees
   * close by, at about its height.
   */
  protected prey(s: Sight): Seen | undefined {
    const p = s.me.state;
    const gear = s.kit?.gear ?? true;
    const eye: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
    return gear && !s.kit?.katana
      ? undefined
      : s.others.find(
          o =>
            o.team !== s.me.team &&
            !o.state.down &&
            this.strikes(s, o) &&
            Math.abs(o.state.y - p.y) < HUNT_Y &&
            flat(p.x, p.z, o.state.x, o.state.z) < HUNT &&
            !unseen(s, eye, [o.state.x, o.state.y + aimedAt(o.state, 1.2), o.state.z]),
        );
  }

  /**
   * King of the hill's goal (bot/zone/): the enemy close by for a blade or claws, a pack when low, a
   * gun when it has none by its rack, a rack on its way to the zone; then its role. Going in, it walks
   * from spot to spot in the zone; covering, it stands at its post outside and watches the zone, and
   * makes for an enemy near it while its team holds it. While the other team is in the zone, every
   * bot goes in ('contest', urgent: the quickest way).
   */
  protected zoned(s: Sight, zone: ZoneSight): Vec3 {
    const { me, others, world } = s;
    const p = me.state;
    const home = world.def.teams[me.team];
    const prey = this.prey(s);
    if (prey) {
      this.why = 'hunt';
      return at(prey.state);
    }
    const pack = this.mend(s);
    if (pack) {
      return pack;
    }
    const boon = this.boon(s);
    if (boon) {
      return boon;
    }
    if (this.bare(s) && home.rack && flat(p.x, p.z, home.rack[0], home.rack[2]) < ARM) {
      this.why = 'gun rack';
      return home.rack;
    }
    const push = contested(me.team, zone.holder);
    const rack = push ? undefined : this.detour(s, [home]);
    if (rack) {
      return rack;
    }
    const { roles } = s.squad ?? zoneSquad(me.team, [{ ...me, bot: true }, ...others], zone);
    const posts = sidePosts(world, zone.at, me.team);
    if (roles.get(me.id) === 'cover' && posts.length) {
      const [x, , z] = zone.at;
      if (zone.holder === me.team) {
        let foe: Seen | undefined;
        let nearest = ZONE_NEAR;
        for (const o of others) {
          const d = flat(o.state.x, o.state.z, x, z);
          if (o.team !== me.team && !o.state.down && this.strikes(s, o) && d < nearest) {
            [foe, nearest] = [o, d];
          }
        }
        if (foe) {
          this.why = 'defend';
          return at(foe.state);
        }
      }
      this.why = 'cover';
      const post = posts[(this.mate * 5) % posts.length];
      if (flat(p.x, p.z, post[0], post[2]) < 1.5) {
        this.gaze = norm(
          toward(post[0], post[2], x, z) + SWEEP * Math.sin(this.ticks / 50 + this.id),
        );
      }
      return post;
    }
    this.why = push ? 'contest' : 'zone';
    // In the zone it draws a new spot once there, or after SPOT_TICKS on its way to one.
    if (
      !this.spot ||
      (inZone(zone.at, p) &&
        (flat(p.x, p.z, this.spot[0], this.spot[2]) < 1.5 || this.ticks > this.spotTill))
    ) {
      this.spot = spotIn(world, zone.at, () => this.rnd(), this.climbs);
      this.spotTill = this.ticks + SPOT_TICKS;
    }
    return this.spot;
  }

  /**
   * Whether it can strike an enemy where he is: only the xenomorph's hands are free afloat (gun.ts).
   * Two ninjas or Hunters who met in Landfall's lagoon swam at each other for the rest of the match,
   * neither able to strike (#795): a swimmer is left to them who shoot him from the shore. So is,
   * for GIVE_UP, one on a top whose way ends in the water under it (`beyond`).
   */
  protected strikes(s: Sight, o: Seen): boolean {
    if (s.kit?.xeno) {
      return true;
    }
    const { x, z, mode } = o.state;
    const { at: up, till } = this.beyond ?? { at: [0, 0, 0], till: 0 };
    return mode !== MODE.SWIM && (this.ticks >= till || flat(x, z, up[0], up[2]) >= DRIFT);
  }

  /**
   * Deathmatch's goal, and assassination's until its bots learn the officer: a pack when it is
   * low, a gun when it has none, then the nearest enemy, with a detour for the weapons of either
   * side's racks on the way. With nobody up, or only enemies it cannot strike (strikes()), it makes
   * for a base.
   */
  protected alone(s: Sight): Vec3 {
    const p = s.me.state;
    const { teams } = s.world.def;
    const off = (v: Vec3) => Math.hypot(v[0] - p.x, v[1] - p.y, v[2] - p.z);
    const nearest = (points: readonly Vec3[]): Vec3 | undefined =>
      points.reduce<Vec3 | undefined>(
        (best, v) => (!best || off(v) < off(best) ? v : best),
        undefined,
      );
    const pack = this.mend(s);
    if (pack) {
      return pack;
    }
    const rack = this.bare(s) ? nearest(teams.flatMap(t => (t.rack ? [t.rack] : []))) : undefined;
    if (rack) {
      this.why = 'gun rack';
      return rack;
    }
    const detour = this.detour(s, teams) ?? this.boon(s);
    if (detour) {
      return detour;
    }
    this.why = 'hunt';
    // Its mates are no prey: in deathmatch everyone has a team of his own, in assassination two teams.
    const foes = s.others
      .filter(o => o.team !== s.me.team && !o.state.down && this.strikes(s, o))
      .map(o => at(o.state));
    return nearest(foes) ?? teams[this.id & 1].base;
  }

  /**
   * The nearest health pack within MEND when it is low, or the one it went for last within
   * MEND_KEEP times that, first: a way that leads away from it first loses it at MEND's edge else.
   */
  protected mend(s: Sight): Vec3 | undefined {
    const p = s.me.state;
    const held = this.pack;
    let pack: Vec3 | undefined;
    let nearest = MEND;
    for (const q of p.hp <= LOW ? (s.packs ?? []) : []) {
      const d = flat(p.x, p.z, q[0], q[2]);
      if (
        held &&
        q[0] === held[0] &&
        q[1] === held[1] &&
        q[2] === held[2] &&
        d < MEND * MEND_KEEP
      ) {
        pack = q;
        break;
      }
      if (d < nearest) {
        [pack, nearest] = [q, d];
      }
    }
    this.pack = pack;
    if (pack) {
      this.why = 'health';
    }
    return pack;
  }

  /**
   * The nearest power-up there now within BOON metres, for the xenomorph: its mesh climbs out of
   * the water up the spires' rock (nav/swim.ts), a man's has no way up the columns.
   */
  protected boon(s: Sight): Vec3 | undefined {
    const p = s.me.state;
    const boons = this.climbs ? (s.boons ?? []) : [];
    // One taken since is a new one when it comes back.
    for (const q of this.waived) {
      if (!boons.includes(q)) {
        this.waived.delete(q);
      }
    }
    let best: Vec3 | undefined;
    let nearest = BOON;
    for (const q of boons) {
      const d = flat(p.x, p.z, q[0], q[2]);
      if (d < nearest && !this.waived.has(q)) {
        [best, nearest] = [q, d];
      }
    }
    // Its way there led it out of BOON: it gives that one up for this life, or it would turn back
    // at the edge of BOON, again and again (#713: the xenomorph at the Sword's run-up, 45 m under
    // the Halo's double damage, never leapt).
    if (this.sought && this.sought !== best && boons.includes(this.sought)) {
      this.waived.add(this.sought);
    }
    this.sought = best;
    if (best) {
      this.why = 'boon';
    }
    return best;
  }

  /**
   * Whether it has no shot left and its class takes a gun from the racks, away from one. Never in
   * a ranked room (World.ranked, conquest): no rack there, its rank gives its weapons.
   */
  protected bare(s: Sight): boolean {
    const p = s.me.state;
    return (
      !s.world.ranked &&
      p.ammo <= 0 &&
      (p.rail ?? 0) <= 0 &&
      (p.rifle ?? 0) <= 0 &&
      (p.flak ?? 0) <= 0 &&
      !p.rack &&
      (s.kit?.gear ?? true) &&
      !s.kit?.katana
    );
  }

  /**
   * The rack of `homes` with a weapon it has not, within RACK_WAY of walk. The Hunter and the ninja,
   * whose blades are all they spawn with, find their own on the racks (the user, 2026-11-26 and
   * 2026-12-04), and fill there again those they have emptied: on the katana's the harpoon or the
   * bow, on the gun's the pistol or the shuriken, on the rail gun's the cannon or the kusarigama, on
   * the rifle's the disc or the bombs, on the rocket launcher's the Hunter's wrist laser.
   */
  protected detour(s: Sight, homes: readonly TeamDef[]): Vec3 | undefined {
    // No rack in a ranked room (World.ranked).
    if (s.world.ranked) {
      return undefined;
    }
    const p = s.me.state;
    const { world } = s;
    const ninja = !!s.kit?.ninja;
    const own = !!s.kit?.hunter || ninja;
    const way = (rack: Vec3 | undefined) => !!s.solo || this.onWay(s, rack);
    if ((s.kit?.gear ?? true) && (!s.kit?.katana || own)) {
      const choices = homes.flatMap((home): [Vec3 | undefined, boolean, string][] =>
        own
          ? [
              // A rack fills on arrival: stood in its circle (`rack`, `inRifle`), it gives no more.
              [
                home.blade,
                (p.ammo < 0 && !ninja) || (p.ammo <= 0 && !p.rack && way(home.blade)),
                ninja ? 'bow rack' : 'harpoon rack',
              ],
              [
                home.rack,
                (p.side ?? -1) <= 0 && !p.rack && way(home.rack),
                ninja ? 'shuriken rack' : 'pistol rack',
              ],
              [
                home.rail,
                (p.rail ?? -1) < 0 && (!ninja || way(home.rail)),
                ninja ? 'kusarigama rack' : 'cannon rack',
              ],
              // The disc carried reads 0.
              [
                home.rifle,
                ninja ? (p.rifle ?? -1) <= 0 && !p.inRifle && way(home.rifle) : (p.rifle ?? -1) < 0,
                ninja ? 'bomb rack' : 'disc rack',
              ],
              [
                home.rocket,
                !ninja && ((p.flak ?? -1) < 0 || (p.flak === 0 && !p.inRocket && way(home.rocket))),
                'wrist laser rack',
              ],
            ]
          : [
              [home.rail, (p.rail ?? -1) < 0, 'rail rack'],
              [home.rifle, (p.rifle ?? -1) < 0, 'rifle rack'],
              // The flak shotgun's, for a class that takes it (the marine), and again once it is empty.
              [
                home.flak,
                (s.kit?.flak ?? FLAK_MAX) > 0 &&
                  (p.flak ?? -1) <= 0 &&
                  (!!s.solo || this.onWay(s, home.flak)),
                'flak rack',
              ],
              [home.blade, !p.blade, 'katana rack'],
            ],
      );
      const current = choices.find(
        ([point, missing]) => missing && point && point === this.rackTarget,
      );
      if (current && this.goal === this.rackTarget) {
        this.why = current[2];
        return this.rackTarget!;
      }
      if (p.ground && this.ticks - this.rackChecked >= REPLAN / 4) {
        const from = at(p);
        this.rackTarget = undefined;
        this.rackChecked = this.ticks;
        let nearest = RACK_WAY;
        for (const [point, missing, why] of choices) {
          if (!point || !missing || flat(p.x, p.z, point[0], point[2]) >= nearest) {
            continue;
          }
          const steps = path(navOf(world, this.climbs), world, from, point);
          if (steps.at(-1)?.to !== point) {
            continue;
          }
          let length = 0;
          let last = from;
          for (const { to } of steps) {
            length += Math.hypot(to[0] - last[0], to[1] - last[1], to[2] - last[2]);
            last = to;
          }
          if (length < nearest) {
            nearest = length;
            this.rackTarget = point;
            this.rackSteps = steps;
            this.why = why;
          }
        }
        if (this.rackTarget) {
          return this.rackTarget;
        }
      }
    }
    return undefined;
  }

  /** The guard's point: round its flag, a stop at each point, one way or the other by its place in its team. */
  protected patrol(w: World, p: PlayerState, base: Vec3, from: Vec3): Vec3 {
    if (this.base !== base) {
      [this.base, this.posts, this.post] = [base, round(w, base, from), 0];
    }
    const n = this.posts.length;
    if (!n) {
      return base;
    }
    const { at, look } = this.posts[this.post];
    if (flat(p.x, p.z, at[0], at[2]) < 1.5) {
      // Stood at the point, it watches its way in, the look sweeping slowly across it.
      this.gaze = norm(look + SWEEP * Math.sin(this.ticks / 50 + this.id));
      this.stop ||= this.ticks + PAUSE + Math.floor(this.rnd() * PAUSE);
      if (this.ticks > this.stop) {
        this.post = (this.post + (this.mate & 1 ? 1 : n - 1)) % n;
        this.stop = 0;
      }
    }
    return this.posts[this.post].at;
  }

  /**
   * Its rides (valet.ts): to a free rover on a long way, at its wheel along its own way, out where
   * the way turns to a leg. None when it is on foot and goes its way.
   */
  protected ride(s: Sight, p: PlayerState, goal: Vec3, t: number): Intent | undefined {
    if (driver(p, s.car, this.id)) {
      if (!this.riding) {
        // The way it was on led to the car: a new one, to where it goes.
        this.riding = true;
        this.plan(s.world, p, goal);
        // Of several roads there, one drawn for this ride (the user, 2026-12-19).
        this.valet.start(
          t,
          roadOf(s.world, s.car, goal, () => this.rnd()),
        );
      }
      const way: Vec3[] = [];
      for (const st of this.steps.slice(this.step)) {
        if (st.leg) {
          break;
        }
        way.push(st.to);
      }
      const e = this.valet.drive(s.car, way.length ? way : [goal], s.world, t);
      this.look = this.aim = e.yaw;
      this.why = 'car';
      return e;
    }
    if (this.riding) {
      // Out of the car: a new way from where it stands.
      [this.riding, this.goal] = [false, undefined];
    }
    if (
      p.mode !== MODE.RIDE &&
      this.why !== 'flag home' &&
      // Not on an errand to the station: Landfall's bunker is down a forest path no car takes.
      this.why !== 'station' &&
      this.foe < 0 &&
      // Where the world has roads for its cars (Landfall), a car only for a goal at a road's end:
      // its way on foot goes where no car does. Once on its way to the car, it keeps to it.
      (!!this.valet.board || !s.world.def.drives || (!!s.car && !!roadOf(s.world, s.car, goal))) &&
      this.valet.wants(p, s.car, goal, t, this.persona.ride, () => this.rnd())
    ) {
      return s.car ? this.valet.approach(p, s.car, t) : undefined;
    }
    return undefined;
  }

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
    // So does an escort after its owner (follow.ts), and a bot on its way to a rack.
    const direct =
      ((this.urgent() || this.why === FOLLOW || this.why === WARD) && !this.steer) ||
      this.why.endsWith(' rack');
    const nav = navOf(w, this.climbs);
    // The route it prefers, one of the world's: the bots of a team spread over them.
    const prefer = direct ? -1 : this.mate % nav.ways;
    // A swimmer swims on the mesh's deep water (Poly.wet); off it (out at sea, a world with no
    // relief) he first makes for the nearest sand he can wade out on.
    const out =
      p.mode === MODE.SWIM && !this.rackSteps && locate(nav, w, at(p))[0] < 0
        ? ashore(nav, w, at(p))
        : undefined;
    this.steps =
      this.rackSteps ??
      (out ? [{ to: out }, ...path(nav, w, out, goal, prefer)] : path(nav, w, at(p), goal, prefer));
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
