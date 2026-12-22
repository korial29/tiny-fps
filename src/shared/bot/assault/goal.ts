// The landing's goals (mode 'assault', bot/assault/): over escort's goals (bot/vip/goal.ts), by the
// roles the room deals once a tick (landSquad()). Aboard a barge a bot only looks ahead. Ashore, an
// attacker runs up its gully's lane from cover spot to cover spot, crouches at one while a bunker's
// gun fires across it (WAIT_MAX at most) and moves on in its overheat or its silence, keeps out of a
// marked shell's ring and of the barbed wire, then past the seawall pushes the nearest standing bunker's zone, and the
// summit once it unlocks; near a fallen bunker's gun with a defender in its arc, it mans it. A
// defender mans its bunker's gun or holds its zone, then the summit.
import { inHold } from '../../assault';
import { aboardAt, groundedAt } from '../../assault/barge';
import { GUN_REACH } from '../../assault/data';
import { arc, gunSpot, gunsOf, holderOf } from '../../assault/gun';
import { wireAt } from '../../assault/wire';
import { TICK_HZ } from '../../constants/core';
import type { Vec3 } from '../../nav';
import type { PlayerState } from '../../types';
import type { World } from '../../world';
import { norm } from '../../physics';
import { KEY, NOBODY } from '../../types';
import { BotVip } from '../vip/goal';
import { flat, turn } from '../geometry';
import type { Intent, Sight } from '../types';
import {
  aimAt,
  coverOf,
  fleeShell,
  gunAt,
  gunTarget,
  holdSpot,
  inArc,
  exitOf,
  inNest,
  insideOf,
  landSquad,
  nextCover,
  outOf,
  ralliesOf,
  standing,
  underShell,
  zoneOfPost,
} from '.';
import { ashoreYaw } from './ashore';
import type { AssaultSight } from '.';
import type { HoldZone } from '../../assault/types';
import {
  AT_COVER,
  BURST_TICKS,
  DOOR_AT,
  DOOR_Y,
  GUN_CHEST,
  GUN_IDLE,
  GUN_ON,
  GUN_REST,
  GUN_SHAKE,
  HOLD_GIVE,
  HOLD_TICKS,
  MOUNT_NEAR,
  PAST_WALL,
  RALLY_MAX,
  RALLY_N,
  RALLY_R,
  WAIT_MAX,
  LEAVE_FAR,
  WIRE_OFF,
} from './data';

const { CROUCH, FIRE, FORWARD, SPRINT, USE } = KEY;

/** Ticks a bot gives a cover spot to reach before it looks for the next one. */
const REACH_TICKS = 12 * TICK_HZ;

export class BotLand extends BotVip {
  /** Each gun's heat at the last tick, and the tick it last rose (it fired). */
  private heats: number[] = [];

  private fired: number[] = [];

  /** The cover spot it makes for or waits at, the tick it chose it and the tick it got there (0: not yet). */
  private cover: Vec3 | undefined;

  private coverFrom = 0;

  private coverIn = 0;

  /** The gun it goes to man or mans, by its place in gunsOf(); -1 for none. */
  private gunPost = -1;

  /** Its target on the gun, the tick it came in sight, the tick it last saw a foe, the tick it got off. */
  private gunFoe = -1;

  private gunSince = 0;

  private gunSeen = 0;

  private gunOff = -Infinity;

  /** It went for the summit with its team, and the tick it came to the rally point (rally()). */
  private rallied = false;

  private rallyIn = 0;

  /** At the bunker's door or inside it on its way to the gun: the gunner's place is a straight walk (gunWay()). */
  private indoors = false;

  /** The way out of the bunker it is inside, by the door, straight (goalOf(), exitOf()). */
  private leaving: { k: number; way: [Vec3, Vec3, Vec3] } | undefined;

  /** A barge's run and the mounted gun take the turn before any other goal (Bot.decide()). */
  protected landing(s: Sight): Intent | undefined {
    const a = s.assault;
    if (!a) {
      return undefined;
    }
    a.guns.forEach((g, k) => {
      if (g.heat > (this.heats[k] ?? 0)) {
        this.fired[k] = this.ticks;
      }
      this.heats[k] = g.heat;
    });
    const p = s.me.state;
    const riding = aboardAt(a.def, a.lanes, p, a.t);
    const on = riding ?? groundedAt(a.def, a.lanes, p, a.t);
    if (on) {
      // Carried, it stands where it boarded; grounded, out over the ramp (ashoreYaw()), the mesh
      // knowing no barge. A way is planned once it is on the sand.
      this.why = 'barge';
      this.goal = undefined;
      this.cover = undefined;
      [this.rallied, this.rallyIn] = [false, 0];
      const up = s.others.filter(o => !o.state.down).map(o => o.state);
      this.look = this.aim = ashoreYaw(on.lane, p, riding ? [] : up);
      return { keys: riding ? 0 : FORWARD | SPRINT, yaw: this.aim, pitch: 0 };
    }
    const k = a.guns.findIndex(g => g.by === s.me.id);
    if (k >= 0) {
      return this.gunning(s, a, k);
    }
    // At the gun it goes to man: a press of USE, released between two.
    const seat = gunsOf(a.def)[this.gunPost]?.gun;
    if (this.why === 'gun' && seat && a.guns[this.gunPost].by === NOBODY && p.ground) {
      const g = gunSpot(seat);
      if (Math.hypot(p.x - g.x, p.y - g.y, p.z - g.z) < GUN_REACH - 0.2) {
        this.look = this.aim = seat[3];
        return { keys: p.held & USE ? 0 : USE, yaw: seat[3], pitch: 0 };
      }
    }
    return undefined;
  }

  /** On gun `k`: the nearest enemy it sees in the arc, aimed at as fast as it turns, FIRE once on him. */
  private gunning(s: Sight, a: AssaultSight, k: number): Intent {
    const { gun: seat, of } = gunsOf(a.def)[k];
    const p = s.me.state;
    this.why = 'gun';
    this.gunPost = k;
    this.goal = undefined;
    const foe = gunTarget(s.world, seat, s.me.team, s.others);
    if (foe && foe.id !== this.gunFoe) {
      this.gunSince = this.ticks;
    }
    this.gunFoe = foe ? foe.id : -1;
    this.foe = this.gunFoe;
    if (foe) {
      this.gunSeen = this.ticks;
    }
    // Its own side's gun once its bunker fell: an attacker with no one to shoot gets off.
    if (
      holderOf(a.attack, a.fallen[of]) === a.attack &&
      this.ticks - this.gunSeen > GUN_IDLE * TICK_HZ
    ) {
      this.gunOff = this.ticks;
      this.gunPost = -1;
      this.why = 'off gun';
      return { keys: p.held & USE ? 0 : USE, yaw: this.aim, pitch: 0 };
    }
    const [wy, wp] = foe
      ? aimAt(seat, [foe.state.x, foe.state.y + GUN_CHEST, foe.state.z])
      : [seat[3], 0];
    const step = this.persona.turn;
    const dy = turn(this.aim, wy);
    const [yaw, pitch] = arc(
      seat,
      norm(this.aim + Math.max(-step, Math.min(step, dy))),
      this.pitch + Math.max(-step, Math.min(step, wp - this.pitch)),
    );
    [this.aim, this.pitch] = [yaw, pitch];
    this.look = yaw;
    const shake = this.persona.shake * GUN_SHAKE;
    const fire =
      !!foe &&
      this.ticks - this.gunSince >= this.persona.react &&
      Math.abs(turn(yaw, wy)) + Math.abs(wp - pitch) < GUN_ON;
    return {
      keys: fire ? FIRE : 0,
      yaw: norm(yaw + shake * (2 * this.rnd() - 1)),
      pitch: pitch + shake * (2 * this.rnd() - 1),
    };
  }

  protected goalOf(s: Sight): Vec3 {
    const a = s.assault;
    if (!a) {
      return super.goalOf(s);
    }
    const goal = this.landGoal(s, a);
    // Inside a bunker with a goal out of it: out by its door first, straight (plan()), until past
    // it (a bot at the door's edge would else go in and out by turns).
    const p = s.me.state;
    const going = this.why === 'gun' || this.why === 'breach' || this.why === 'wire';
    const was = this.leaving;
    const from = (v: Vec3) => flat(p.x, p.z, v[0], v[2]);
    if (was && (going || from(was.way[2]) < DOOR_AT || from(was.way[1]) > LEAVE_FAR)) {
      this.leaving = undefined;
    }
    const k = going ? -1 : (this.leaving?.k ?? insideOf(s.world, a.def, [p.x, p.y, p.z]));
    this.leaving =
      k >= 0 && insideOf(s.world, a.def, goal) !== k
        ? { k, way: exitOf(s.world, a.def.bunkers[k]) }
        : undefined;
    return this.leaving ? this.leaving.way[2] : goal;
  }

  /** The landing's goal, before the way out of a bunker. */
  private landGoal(s: Sight, a: AssaultSight): Vec3 {
    const p = s.me.state;
    // Caught in the barbed wire (knocked or thrown there: its ways go round): out of it first, until
    // it is on the mesh again, which starts WIRE_OFF from it: with no way from its edge the bot
    // walked straight at its goal, back into it.
    const run = wireAt(s.world, p, this.why === 'wire' ? WIRE_OFF : 0);
    if (run) {
      this.why = 'wire';
      return outOf(s.world, run, p, this.climbs);
    }
    const mark = underShell(a.shells, p);
    if (mark) {
      this.why = 'shell';
      return fleeShell(s.world, mark, p, a.shells);
    }
    const sq = s.squad ?? landSquad(s.me.team, [{ ...s.me, bot: true }, ...s.others], a);
    const post = sq.posts?.get(s.me.id) ?? s.me.id % Math.max(1, a.def.gullies.length);
    if (s.me.team === a.attack) {
      return this.lands(s, a, post);
    }
    if (sq.roles.get(s.me.id) === 'gunner') {
      this.why = 'gun';
      this.gunPost = post;
      return this.gunWay(s.world, a, p, post);
    }
    this.gunPost = -1;
    return this.holds(s, a, zoneOfPost(a.def, post), a.fallen.some(Boolean) ? 'summit' : 'bunker');
  }

  /**
   * The way to gun `k` (gunsOf()): its door first (BunkerDef.door, NestDef.door), then, from the door
   * or past it (inside the bunker, on the way across the nest), straight to the gunner's place.
   */
  private gunWay(
    w: World,
    a: AssaultSight,
    p: { x: number; y: number; z: number },
    k: number,
  ): Vec3 {
    const b = gunsOf(a.def)[k];
    const atDoor =
      flat(p.x, p.z, b.door[0], b.door[2]) < DOOR_AT && Math.abs(p.y - b.door[1]) < DOOR_Y;
    const past = b.nest ? inNest(b, p) : insideOf(w, a.def, [p.x, p.y, p.z]) === k;
    this.indoors = atDoor || past;
    return this.indoors ? gunAt(b.gun) : b.door;
  }

  /**
   * A spot in `zone`, drawn afresh once there, after HOLD_TICKS in the zone on its way to one, or
   * after HOLD_GIVE more anywhere.
   */
  private holds(s: Sight, a: AssaultSight, zone: HoldZone, why: string): Vec3 {
    const p = s.me.state;
    this.why = why;
    if (
      !this.spot ||
      !inHold(zone, { x: this.spot[0], y: this.spot[1], z: this.spot[2] }) ||
      (inHold(zone, p) &&
        (flat(p.x, p.z, this.spot[0], this.spot[2]) < 1 || this.ticks > this.spotTill)) ||
      // One it does not get to in HOLD_GIVE (on a roof, behind a wall) is given up.
      this.ticks > this.spotTill + HOLD_GIVE * TICK_HZ
    ) {
      this.spot = holdSpot(s.world, a.def, zone, () => this.rnd(), this.climbs);
      this.spotTill = this.ticks + HOLD_TICKS;
    }
    return this.spot;
  }

  /** The attacker's goal: a fallen bunker's gun near it, the cover up its gully, then the zones. */
  private lands(s: Sight, a: AssaultSight, g: number): Vec3 {
    const p = s.me.state;
    const k = this.mountable(s, a);
    if (k >= 0) {
      this.why = 'gun';
      this.gunPost = k;
      return this.gunWay(s.world, a, p, k);
    }
    this.gunPost = -1;
    const gully = a.def.gullies[g];
    if (gully && p.x < gully[0] - PAST_WALL) {
      return this.beach(s, a, g, gully);
    }
    this.cover = undefined;
    // The nearest standing bunker while the summit is locked, then the summit.
    const up = standing(a);
    if (a.fallen.some(Boolean) || !up.length) {
      return this.rally(s, a, g) ?? this.holds(s, a, a.def.summit, 'storm');
    }
    const dist = (j: number) => {
      const [x, , z] = a.def.bunkers[j].zone.at;
      return flat(p.x, p.z, x, z);
    };
    const j = up.sort((u, v) => dist(u) - dist(v))[0];
    // Its gunner holds the zone from inside: in by the back door, behind his arc, to him.
    if (a.guns[j].by !== NOBODY) {
      this.why = 'breach';
      return this.gunWay(s.world, a, p, j);
    }
    return this.holds(s, a, a.def.bunkers[j].zone, 'push');
  }

  /** Up the beach on gully `g`'s lane: from cover to cover, waiting out a gun's burst at each. */
  private beach(s: Sight, a: AssaultSight, g: number, gully: Vec3): Vec3 {
    const p = s.me.state;
    const t = this.ticks;
    const here = this.cover;
    if (here && flat(p.x, p.z, here[0], here[2]) < AT_COVER) {
      this.coverIn ||= t;
      if (this.pinned(a, p) && t - this.coverIn < WAIT_MAX * TICK_HZ) {
        this.why = 'cover';
        return here;
      }
    }
    const stale =
      !here || this.coverIn > 0 || here[0] < p.x - AT_COVER || t - this.coverFrom > REACH_TICKS;
    if (stale) {
      this.cover = nextCover(coverOf(s.world, a.def, g), p, gully[2]) ?? gully;
      [this.coverFrom, this.coverIn] = [t, 0];
    }
    const to = this.cover!;
    // A marked ring on its way: it holds where it is until the shell has hit.
    if (underShell(a.shells, { x: to[0], z: to[2] })) {
      this.why = 'shell wait';
      return [p.x, p.y, p.z];
    }
    this.why = to === gully ? 'gully' : 'to cover';
    return to;
  }

  /**
   * Below the summit, before it goes for it: at its gully's rally point (ralliesOf()) until RALLY_N
   * of its team are by the rally points (fewer when its team has fewer up ashore) or RALLY_MAX has
   * gone; then for the summit with them until it goes down. None once it has gone, or when it is
   * nearer the summit than its point.
   */
  private rally(s: Sight, a: AssaultSight, g: number): Vec3 | undefined {
    const p = s.me.state;
    const all = ralliesOf(s.world, a);
    const at = all[g] ?? all[0];
    const [sx, , sz] = a.def.summit.at;
    if (this.rallied || flat(p.x, p.z, sx, sz) < flat(at[0], at[2], sx, sz) - 1) {
      this.rallied = true;
      return undefined;
    }
    const by = (o: { x: number; z: number }) =>
      all.some(([x, , z]) => flat(o.x, o.z, x, z) < RALLY_R);
    const mates = s.others.filter(
      o => o.team === s.me.team && !o.state.down && !aboardAt(a.def, a.lanes, o.state, a.t),
    );
    if (flat(p.x, p.z, at[0], at[2]) < RALLY_R) {
      this.rallyIn ||= this.ticks;
      const ready = mates.filter(o => by(o.state)).length + 1;
      if (
        ready >= Math.min(RALLY_N, mates.length + 1) ||
        this.ticks - this.rallyIn > RALLY_MAX * TICK_HZ
      ) {
        this.rallied = true;
        return undefined;
      }
      // There, it moves about the point rather than stand.
      return this.holds(s, a, { at, r: RALLY_R }, 'rally');
    }
    this.why = 'rally';
    return at;
  }

  /** A gun of a standing bunker's fires across `p` (its heat rose within BURST_TICKS, not overheated). */
  private pinned(a: AssaultSight, p: { x: number; y: number; z: number }): boolean {
    const places = gunsOf(a.def);
    return a.guns.some(
      (gun, k) =>
        !a.fallen[places[k].of] &&
        gun.by !== NOBODY &&
        !gun.hot &&
        this.ticks - (this.fired[k] ?? -Infinity) < BURST_TICKS &&
        inArc(places[k].gun, [p.x, p.y + GUN_CHEST, p.z]),
    );
  }

  /**
   * The gun of a fallen bunker's an attacker goes to man: free, its gunner's place within MOUNT_NEAR,
   * an enemy in its arc, and GUN_REST past since it last got off one; -1 for none, and for a xeno.
   */
  private mountable(s: Sight, a: AssaultSight): number {
    if (s.kit?.xeno || this.ticks - this.gunOff < GUN_REST * TICK_HZ) {
      return -1;
    }
    const p = s.me.state;
    return gunsOf(a.def).findIndex((b, k) => {
      const g = gunSpot(b.gun);
      return (
        a.fallen[b.of] &&
        a.guns[k].by === NOBODY &&
        Math.hypot(p.x - g.x, p.y - g.y, p.z - g.z) < MOUNT_NEAR &&
        !!gunTarget(s.world, b.gun, s.me.team, s.others)
      );
    });
  }

  /**
   * Out of a bunker, by the point in line with its door then the door; in, on its way to the gun,
   * straight from the door: the mesh's ways there go through its walls and over its roof. Out of the
   * barbed wire, straight: the mesh has no floor in it.
   */
  protected plan(w: World, p: PlayerState, goal: Vec3): void {
    super.plan(w, p, goal);
    const out = this.leaving;
    if (out) {
      // In line with the door first, unless it is nearer the door already.
      const [i, d, past] = out.way;
      const near = flat(p.x, p.z, d[0], d[2]) <= flat(i[0], i[2], d[0], d[2]);
      this.steps = (near ? [d, past] : [i, d, past]).map(to => ({ to }));
    } else if (
      this.why === 'wire' ||
      ((this.why === 'gun' || this.why === 'breach') && this.indoors)
    ) {
      this.steps = [{ to: goal }];
    }
  }

  /** Crouched at the cover spot it waits at. */
  protected stance(p: { x: number; z: number }): number {
    const c = this.cover;
    return this.why === 'cover' && c && flat(p.x, p.z, c[0], c[2]) < AT_COVER ? CROUCH : 0;
  }

  /** Out of a marked ring or the wire, onto a gun and up to the summit with its team, the quickest way. */
  protected urgent(why = this.why): boolean {
    return (
      why === 'shell' || why === 'wire' || why === 'gun' || why === 'storm' || super.urgent(why)
    );
  }
}
