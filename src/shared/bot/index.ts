// A bot: a player the host plays itself, one Input a tick, through the same step() as everyone.
// It picks a goal from the flags (take theirs, bring it home, chase the one who has ours, return a
// lying flag, guard the base), goes there along nav.ts's legs, and shoots the enemies it sees. It
// fights after UT2004's bots (docs/BOTS.md): a character drawn from its id and the room's skill,
// strafes, jumps and dashes aside in a fight, and a dash out of the way of a ball coming at it.
//
// The class is a chain of layers, each in its own file: BotState (fields, rnd) <- BotMove
// (pilot, walk, flights) <- BotCombat (dodge, evade, fight) <- BotGoal (goals, plans) <- Bot
// (think, view, decide).
export { SKILL } from './constants';
export { personaOf } from './persona';
export { squad } from './team';
export type { BotView, Intent, Persona, Seen, Sight, Squad } from './types';
export { hitSquad } from './assassination';
export { vipSquad } from './vip';
export { zoneSquad } from './zone';
export { landSight, landSquad } from './assault';
export { groundOf } from './boss';

import { JUMP_SPEED } from '../constants/core';
import { sabering } from '../gun';
import type { Vec3 } from '../nav';
import { norm } from '../physics';
import { rollSoon } from '../physics/probe';
import { KITS } from '../kit';
import { EV, KEY, MODE } from '../types';
import type { PlayerState } from '../types';
import {
  BACK,
  BLADE,
  CROUCH,
  DASH,
  DRIFT,
  FIRE,
  FLAK,
  FORWARD,
  GLANCE,
  HOVER,
  JUMP,
  LEFT,
  REPLAN,
  RIGHT,
  SHARE,
  SPRINT,
  SWING,
  WALK_TURN,
} from './constants';
import { drawing } from './arsenal';
import { FOLLOW, WARD, astray, holds, leaderOf } from './follow';
import { at, flat, keysFor, turn } from './geometry';
import { BotWatch } from './infiltration/goal';
import type { BotView, Intent, Sight } from './types';
import { CROUCH_AT, CROUCH_SPEED, stale } from './order';
import { asides, Unstick } from './unstick';
import { ahead, ashore, navOf } from '../nav';
import { HOP } from './zone/data';
import { inZone } from '../zone';

export class Bot extends BotWatch {
  /** Ticks to its next click in a saber lock. */
  private click = 0;
  /** An ordered bot's watch on its progress (unstick.ts). */
  private progress = new Unstick();

  /** An escort standing in its band beside its owner (follow.ts holds()). */
  private held = false;

  /** The input of this tick. */
  public think(s: Sight): Intent {
    const p = s.me.state;
    const arm = this.choose(s);
    let weapon = p.down ? 0 : arm.keys;
    if (this.foe >= 0 && this.keys & FIRE && p.zapping) {
      this.railWarnings++;
    }
    const i = sabering(p) && p.wield && !p.down ? this.push() : this.decide(s);
    // Its enemy gone, a drawn bow is put away rather than loosed at nobody.
    if (this.foe < 0 && drawing(p, arm)) {
      weapon = BLADE;
    }
    i.keys |= weapon;
    // Told to crouch at its spot (in cover lower than a man, order.ts), it keeps low once there and
    // all but still: a crouch at a run would slide.
    const o = s.order;
    if (
      o?.crouch &&
      p.ground &&
      flat(p.x, p.z, o.to[0], o.to[2]) < CROUCH_AT &&
      Math.hypot(p.vx, p.vz) < CROUCH_SPEED
    ) {
      i.keys |= KEY.CROUCH;
    }
    // Falling onto a floor from a big drop, it presses crouch in time to roll out of it (MODE.ROLL)
    // rather than land hard, where the floor holds the roll (rollRoom()).
    if (rollSoon(p, s.world, (s.kit ?? KITS[0]).jump, this.rollRoom(p))) {
      i.keys |= CROUCH;
    }
    // Out of a fight, the flak shotgun's barrels are loaded before they are empty.
    if (weapon === FLAK && this.foe < 0) {
      i.keys |= KEY.RELOAD;
    }
    i.keys = this.rooted(s, i.keys);
    this.keys = i.keys;
    return i;
  }

  /**
   * What it is up to, for a player who watches it (the client's bot view): its goal and why, the
   * way there as points (its entry, the nodes of the edges, the goal), the index of the point it
   * goes to now, what it is doing on the way, the enemy it fights and the keys it last pressed.
   */
  public view(): BotView {
    const r = (v: Vec3): Vec3 => [v[0], v[1], v[2]].map(n => Math.round(n * 10) / 10) as Vec3;
    const s = this.steps[this.step];
    return {
      id: this.id,
      why: this.why,
      path: this.steps.map(st => r(st.to)),
      next: Math.max(0, Math.min(this.step, this.steps.length - 1)),
      doing: !this.goal
        ? 'no way'
        : !s
          ? 'there'
          : s.leg
            ? s.leg.k
            : this.step === this.steps.length - 1
              ? 'to goal'
              : 'walk',
      foe: this.foe,
      keys: this.keys,
    };
  }

  /**
   * King of the hill: now and then a short hop while it walks about the zone it holds or contests
   * (bot/zone/), on the ground and out of a fight.
   */
  private hop(zone: Vec3, p: PlayerState): number {
    return (this.why === 'zone' || this.why === 'contest') &&
      p.ground &&
      inZone(zone, p) &&
      this.rnd() < HOP
      ? JUMP
      : 0;
  }

  /** In a saber lock: a click every `clicks` ticks or so, as fast as its skill. */
  private push(): Intent {
    const press = --this.click <= 0;
    if (press) {
      this.click = Math.round(this.persona.clicks * (0.75 + 0.5 * this.rnd()));
    }
    return { keys: press ? FIRE : 0, yaw: this.aim, pitch: 0 };
  }

  /**
   * An escort in its band beside its owner (follow.ts): it stands, fights what it sees, else looks
   * where he looks, turning as a player does.
   */
  private stand(s: Sight, lead: PlayerState): Intent {
    const p = s.me.state;
    this.why = lead.down ? WARD : FOLLOW;
    this.goal = undefined;
    const f = this.fight(s, true);
    if (f) {
      this.look = this.aim;
      const keys = f.keys & DASH ? f.keys : f.keys | this.dodge(s.world, p);
      return { keys, yaw: norm(this.aim + this.flinch), pitch: this.pitch };
    }
    this.pitch = 0;
    const off = turn(this.look, lead.yaw);
    this.look = this.aim = norm(this.look + Math.max(-WALK_TURN, Math.min(WALK_TURN, off)));
    return { keys: 0, yaw: this.look, pitch: 0 };
  }

  /**
   * An ordered bot's watch on its progress (unstick.ts): stuck once, it plans its way afresh;
   * twice, it steps aside of what holds it before it goes on. The goal as is without an order.
   */
  private unstuck(s: Sight, goal: Vec3, t: number): Vec3 {
    if (!s.order) {
      this.reroute = 0;
      return goal;
    }
    const p = s.me.state;
    // Off the floor (a leap, a climb, the water) or fighting, it is not stuck; each plan starts the
    // count afresh, its way being longer or shorter than the last.
    const busy = this.foe >= 0 || !p.ground;
    const u = this.progress.step(at(p), this.left(p, goal), goal, t, busy, this.planned);
    if (u === 'new') {
      this.reroute = 0;
    } else if (u === 'replan') {
      this.reroute++;
      this.goal = undefined;
    } else if (u === 'detour' && this.goal) {
      // Square to the way's next point, not the goal's: the block stands on the way.
      const next = this.steps[this.step]?.to ?? goal;
      const nav = navOf(s.world, this.climbs);
      const side = this.progress.detours % 2 ? 1 : -1;
      const spot = asides(at(p), next, side)
        .map(v => ashore(nav, s.world, v))
        .find(v => !!v && Math.abs(v[1] - p.y) < 1.5 && flat(v[0], v[2], p.x, p.z) > 3);
      if (spot) {
        // It walks there, then on with its way: a fresh one from beside the block would lead
        // back to the leg's start and the block again. A level leg becomes a walk to its end,
        // straight from the side.
        this.progress.aside(spot, t);
        const st = this.steps[this.step];
        if (st?.leg?.k === 'go') {
          this.steps[this.step] = { to: st.to };
        }
        this.steps.splice(this.step, 0, { to: spot });
        this.best = Infinity;
        this.better = this.ticks;
      }
    }
    return goal;
  }

  /** Metres along its planned way still ahead of a bot at `p`; as the crow flies without one. */
  private left(p: PlayerState, goal: Vec3): number {
    const ahead = this.goal ? this.steps.slice(this.step) : [];
    let from: Vec3 = at(p);
    let sum = 0;
    for (const st of ahead) {
      sum += Math.hypot(st.to[0] - from[0], st.to[2] - from[2]);
      from = st.to;
    }
    return ahead.length ? sum : flat(p.x, p.z, goal[0], goal[2]);
  }

  /** Whether it is on a wall or a ceiling for an attack, or on its way there: the caves count them (room/caves/aloft.ts). */
  get aloft(): boolean {
    return !!this.stalk?.busy || this.lurk.busy;
  }

  /** The ticks before it comes down on its prey, off a ceiling (it warns first) or a wall: 0 the tick it does, -1 when it is not about to. */
  get dive(): number {
    return this.lurk.leaps(this.ticks) ? 0 : (this.stalk?.dive(this.ticks) ?? -1);
  }

  /** think()'s work. */
  private decide(s: Sight): Intent {
    const t = ++this.ticks;
    const p = s.me.state;
    this.hunting = -1;
    this.world = s.world;
    this.bidden = !!s.order;
    this.steer = !!s.kit && (s.kit.jump !== JUMP_SPEED || (s.kit.pace ?? 1) > 1);
    this.climbs = !!s.kit?.xeno;
    if (p.down) {
      this.goal = this.rackTarget = this.sought = undefined;
      this.lift.board = undefined;
      this.waived.clear();
      this.flagWait = 0;
      this.rackChecked = -REPLAN;
      this.foe = -1;
      return { keys: 0, yaw: this.aim, pitch: 0 };
    }
    // Put back at a spawn: whatever way it was on is gone.
    if (p.ev & EV.RESPAWN || flat(p.x, p.z, this.last[0], this.last[2]) > 5) {
      this.goal = this.rackTarget = undefined;
      this.rackChecked = -REPLAN;
    }
    this.last = at(p);
    // The landing: carried by a barge, or at a bunker's gun (bot/assault/).
    const landed = this.landing(s);
    if (landed) {
      return landed;
    }
    // Escort's VIP walks his way or waits, and never fights (bot/vip/).
    const vip = this.convoy(s);
    if (vip) {
      return vip;
    }
    // Against the Dictator: out of his told blows, his execution, the hatch (bot/boss/).
    const reflex = this.reflex(s);
    if (reflex) {
      return reflex;
    }
    // An infiltration's guard stands where his orders have him stand (bot/infiltration/).
    const post = this.sentinel(s);
    if (post) {
      return post;
    }
    const lead = leaderOf(s)?.state;
    this.held = !!lead && holds(p, lead, this.held);
    if (lead && this.held) {
      return this.stand(s, lead);
    }
    if (s.errand) {
      const e = this.sortie.think(this.id, p, s.errand, t);
      // On guard at the post, it fights whoever comes in sight.
      const f = e && s.errand.go === 'guard' && !e.keys ? this.fight(s, true) : undefined;
      if (f) {
        return { keys: f.keys, yaw: norm(this.aim + this.flinch), pitch: this.pitch };
      }
      if (e) {
        this.look = this.aim = e.yaw;
        return e;
      }
    } else {
      this.sortie.board = undefined;
    }
    // The caves' brood goes for him over the ceiling (bot/caves/).
    const aloft = s.brood && this.stalk?.think(s, s.brood, t, this.lurk, () => this.rnd());
    if (aloft) {
      this.why = 'stalk';
      this.goal = undefined;
      this.look = this.aim = aloft.yaw;
      this.pitch = aloft.pitch;
      return aloft;
    }
    if (this.climbs && !s.guard && this.lurk.drops(s.world, p)) {
      return { keys: 0, yaw: p.yaw, pitch: 0 };
    }
    this.gaze = undefined;
    const target = this.unstuck(s, this.goalOf(s), t);
    // The xeno lies in wait on a wall for an enemy who comes its way; flag duties call it off.
    if (this.climbs && this.lurk.busy && this.urgent()) {
      const l = this.lurk.end(p);
      if (l) {
        return l;
      }
    } else if (this.climbs && !s.guard && (s.brood?.climbs !== false || this.lurk.busy)) {
      const l = this.lurk.think(s, t, () => this.rnd());
      if (l) {
        this.why = 'lurk';
        this.goal = undefined;
        this.look = this.aim = l.yaw;
        this.pitch = l.pitch;
        return l;
      }
    }
    const ride = this.ride(s, p, target, t);
    if (ride) {
      return ride;
    }
    const goal = this.valet.board ?? this.lift.board ?? target;
    // A way is planned from a floor, or from the water, where a swimmer stays: from the air it
    // would start where the bot is not going to be. Forward is kept till then, so a jump over a gap
    // does not fall short of it.
    const afloat = p.mode === MODE.SWIM;
    if (!this.goal && !p.ground && !afloat) {
      return { keys: FORWARD, yaw: p.yaw, pitch: 0 };
    }
    if (
      (p.ground || afloat) &&
      (!this.goal ||
        !!this.rackSteps ||
        (this.plannedWhy !== this.why && (this.urgent() || this.urgent(this.plannedWhy))) ||
        (this.urgent() && Math.abs(goal[1] - this.goal[1]) > HOVER) ||
        // An escort's goal moves with its owner, and escort's guards' with the VIP: it keeps its
        // way on a leg and on the walk to one, which a new way would start again from the leg's
        // run-up (follow.ts, vip/goal.ts).
        (flat(goal[0], goal[2], this.goal[0], this.goal[2]) >
          Math.max(DRIFT, SHARE * flat(p.x, p.z, goal[0], goal[2])) &&
          !(
            (lead || this.trails()) &&
            (this.steps[this.step]?.leg || this.steps[this.step + 1]?.leg)
          )) ||
        (!this.steps.some(st => st.leg) &&
          (t - this.planned > REPLAN || stale(s.order, t, this.planned))))
    ) {
      this.plan(s.world, p, goal);
    }
    // Under an order it cuts to the farthest point in sight, but on its way round a block.
    if (s.order && t % GLANCE === 0 && p.mode === MODE.GROUND && !this.progress.detour) {
      const far = ahead(navOf(s.world, this.climbs), s.world, at(p), this.steps, this.step);
      while (this.step < far) {
        this.next();
      }
    }
    const move = this.gait(s, this.pilot(p));
    const swipe = this.swipe(s);
    if (swipe !== undefined) {
      this.look = this.aim = swipe;
      return { keys: move.keys | FIRE, yaw: swipe, pitch: 0 };
    }
    // An escort whose owner is past the leash runs back to him rather than fight; so does an
    // officer in flight who is not cornered (assassination/goal.ts).
    const fight = this.fight(s, move.free && !(lead && astray(p, lead)) && !this.flees(s));
    if (!fight) {
      this.pitch = 0;
      // The carrier turns at once: a swing would cost him the sprint as he runs for it.
      const runs = this.why === 'flag home';
      const hop = s.zone ? this.hop(s.zone.at, p) : this.stance(p);
      if (move.exact || runs) {
        this.look = this.aim = move.yaw;
        return this.evade(s, { keys: move.keys | hop, yaw: move.yaw, pitch: 0 }, move.exact);
      }
      // Walking, it turns as a player does: the look swings round, the feet go the way meanwhile.
      const off = turn(this.look, move.yaw);
      this.look = this.aim = norm(this.look + Math.max(-WALK_TURN, Math.min(WALK_TURN, off)));
      const keys =
        Math.abs(off) > SWING && move.keys & FORWARD
          ? (move.keys & ~(FORWARD | SPRINT | DASH)) | keysFor(this.look, move.yaw)
          : move.keys;
      return this.evade(s, { keys: keys | hop, yaw: this.look, pitch: 0 }, false);
    }
    this.look = this.aim;
    // A dash, or a fighter's own cut (the Dictator's, bot/boss/), is pressed as it is.
    if (fight.keys & DASH || fight.alone) {
      return { keys: fight.keys, yaw: this.aim, pitch: fight.up ?? 0 };
    }
    // Aiming elsewhere: the move keys turn with the look, and the sprint goes (it wants forward).
    // The strafe is the dodge's; where it has no side to strafe to (a drop each side, on a box),
    // it keeps to its way sideways rather than stand.
    const keys = move.keys & ~(FORWARD | BACK | LEFT | RIGHT | SPRINT);
    const dirs = move.keys & FORWARD ? keysFor(this.aim, move.yaw) : 0;
    // The bow is drawn with both feet on the ground: in the air it would be put away.
    const side = fight.paces
      ? 0
      : this.dodge(s.world, p) & (drawing(p, this.arm) ? ~(JUMP | DASH) : ~0);
    const out = {
      keys: (side ? dirs & ~(LEFT | RIGHT) : dirs) | side | keys | fight.keys,
      yaw: norm(this.aim + this.flinch),
      pitch: this.pitch,
    };
    return this.evade(s, out, false);
  }
}
