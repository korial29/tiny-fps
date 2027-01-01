import { wireAt } from '../assault/wire';
import { holstered } from '../gun/stow';
import { CUTS } from '../constants/blade';
import { sideOf } from '../deathmatch';
import { ENGAGE } from '../escort/data';
import { JUMP_SPEED, RUN_SPEED, STEP_H, TICK_HZ } from '../constants/core';
import { GUN_COOLDOWN, HEAD_FROM, RING_R } from '../constants/guns';
import type { Vec3 } from '../nav';
import { unseen } from '../ninja/clouds';
import { eyeHeight, floorAt, forward, gravity, norm } from '../physics';
import { aimedAt, hullOf, tallOf } from '../survival/crawler/body';
import { stepOf } from '../plasma';
import { CUT, FLAG, MODE } from '../types';
import type { PlayerState } from '../types';
import type { World } from '../world';
import {
  ASIDE,
  BACK,
  BLADE,
  CLOSE,
  CONE,
  CROSS,
  DUCK_GAP,
  DASH,
  DASHY,
  DASH_GAP,
  FIRE,
  FORWARD,
  HEAR,
  HUNT_Y,
  JUMP,
  LEFT,
  LOW,
  MEMORY,
  NEAR,
  PAST,
  RIGHT,
  SIDE,
  SPECIAL,
  SPRINT,
  TACKLE,
  TOKENS,
  VIEW,
  WARN,
  NINJA_FAIL,
  NINJA_STRAY,
  ON_TOP,
  STRAY_YAW,
  GUARD,
  GUARD_EVERY,
  GUARD_HOLD,
} from './constants';
import { DEFEND_HITS, DEFEND_SHAKE } from './assault/data';
import { staysIn } from '../caves/arena';
import { KEEPS, PERCH } from '../caves/data';
import type { Arm } from './arsenal';
import { calm, chained, fitting, KEEP, sightOf } from './arsenal';
import { flat, keysFor, toward, turn } from './geometry';
import { Halberdier } from './halberd';
import { Captain } from './halberd/chief';
import { CHIEF_SEES } from './halberd/data';
import { edgeOf } from './height';
import { BotMove } from './movement';
import { TROOP_BLADES, hunterTroop, unwarned } from './troop';
import type { Intent, Seen, Sight } from './types';
import { VIP_FIRST, VIP_GUARD } from './vip/data';

/** Whether the shot `shots` of the bot `id` is one of the share `fail` that go past: a fixed hash of both. */
export const fails = (id: number, shots: number, fail: number): boolean =>
  (Math.imul(shots + 1, 0x9e3779b1) ^ Math.imul(id + 1, 0x85ebca6b)) >>> 24 < fail * 256;

/**
 * Whether the shot `shots` of the bot `id` is one of the share `head` it aims at the head: a fixed
 * hash of both, another than fails()'s, so it draws nothing from the bot's rolls.
 */
export const heads = (id: number, shots: number, head: number): boolean =>
  Math.imul(Math.imul(shots + 1, 0x27d4eb2f) ^ Math.imul(id + 1, 0x165667b1), 0x9e3779b1) >>> 24 <
  head * 256;

/** Metres farther a rider counts than a foe on foot, to a bot under orders. */
const RIDER_LAST = 25;

/** The height a bot aims at on the head, on his axis, as a share of the target's: the head's middle. */
const HEAD_AIM = (1 + HEAD_FROM) / 2;

export class BotCombat extends BotMove {
  /** A guard's halberd (bot/halberd/). */
  private readonly pole = new Halberdier();
  private readonly captain = new Captain();

  /** Whether the guards' chief rests between two attacks: he goes back to his place (room/caves/chief.ts). */
  public get spent(): boolean {
    return this.captain.rested(this.ticks);
  }

  /**
   * The weapon the bot takes in hand (the user, 2026-12-04), by how far the enemy it fights is: one
   * of those that fit, kept KEEP ticks or more while it still does. Out of a fight the last one for
   * as long, then the one it goes about with (calm()).
   */
  protected choose(s: Sight): Arm {
    const p = s.me.state;
    if (chained(p) && this.arm) {
      return this.arm;
    }
    const foe = s.others.find(o => o.id === this.foe && !o.state.down)?.state;
    if (!foe) {
      const keep = s.kit?.katana && this.arm && this.ticks < this.armed;
      return (this.arm = keep ? this.arm! : calm(s.kit, p));
    }
    // From the high ground under orders, its weapons reach farther (bot/height/: a factor of 1 else).
    const d = (flat(p.x, p.z, foe.x, foe.z) - hullOf(foe)) / edgeOf(s.order, p.y, foe.y).range;
    const blades = hunterTroop(s) ? TROOP_BLADES : undefined;
    const fit = fitting(s.kit, p, d, foe.y - p.y, this.arm?.keys === BLADE, blades);
    if (!this.arm || !fit.includes(this.arm) || this.ticks >= this.armed) {
      // No draw for a single one: its other draws stay as they were.
      this.arm = fit.length > 1 ? fit[Math.floor(this.rnd() * fit.length)] : fit[0];
      this.armed = this.ticks + KEEP + (fit.length > 1 ? Math.floor(this.rnd() * KEEP) : 0);
    }
    return this.arm;
  }

  /**
   * How it moves while it fights, as UT2004's bots do: it strafes, one way for a while then the
   * other, never toward a drop nor into the wire, and now and then jumps or dashes aside (its Jumpiness).
   */
  protected dodge(w: World, p: PlayerState): number {
    if (this.ticks >= this.turnBack) {
      this.strafing = -this.strafing;
      this.turnBack =
        this.ticks + this.persona.strafe + Math.floor(this.rnd() * this.persona.strafe);
    }
    for (const k of [this.strafing, -this.strafing]) {
      const yaw = norm(this.aim + k * (Math.PI / 2));
      const [x, z] = forward(yaw);
      const to = { x: p.x + x * SIDE, y: p.y, z: p.z + z * SIDE };
      if (floorAt(w, to.x, to.z, p.y + STEP_H) <= p.y - STEP_H) {
        continue;
      }
      // Nor into the landing's barbed wire.
      if (wireAt(w, to)) {
        continue;
      }
      this.strafing = k;
      const side = k > 0 ? LEFT : RIGHT;
      if (!p.ground || this.rnd() >= this.persona.jumpy) {
        return side;
      }
      if (
        this.rnd() * DASHY < 1 &&
        !(p.held & DASH) &&
        this.ticks - this.dashed > DASH_GAP &&
        this.open(w, p, yaw, ASIDE) === 'open'
      ) {
        this.dashed = this.ticks;
        return side | DASH;
      }
      // A jump aside lands as far as its strafe carries it through the air (twice as far under the
      // moon's gravity): no jump where that is over a drop.
      const reach = (RUN_SPEED * 2 * JUMP_SPEED) / gravity(w);
      const lands = [reach / 2, reach].every(
        r => floorAt(w, p.x + x * r, p.z + z * r, p.y + STEP_H) > p.y - STEP_H,
      );
      return p.held & JUMP || !lands ? side : side | JUMP;
    }
    return 0;
  }

  /**
   * Out of the way of a ball coming at it, as UT2004's bots dodge a rocket: an enemy ball that will
   * pass within CLOSE of its chest in the next WARN seconds is weighed once, and with the bot's
   * chance it dashes aside, across the ball's way and away from it, where the floor is open.
   * Not on a leg of a route, nor in the air.
   */
  protected evade(s: Sight, out: Intent, exact: boolean): Intent {
    const p = s.me.state;
    if (
      exact ||
      !p.ground ||
      p.held & DASH ||
      !s.balls?.length ||
      this.ticks - this.ducked < DUCK_GAP
    ) {
      return out;
    }
    const chest = p.y + 1.1;
    for (const b of s.balls) {
      if (b.team === s.me.team || b.burst || b.v !== undefined) {
        continue;
      }
      const [ox, oy, oz] = [p.x - b.x, chest - b.y, p.z - b.z];
      const along = ox * b.dx + oy * b.dy + oz * b.dz;
      const [mx, my, mz] = [ox - b.dx * along, oy - b.dy * along, oz - b.dz * along];
      const soon = along > 0 && along / (stepOf(b) * TICK_HZ) < WARN;
      if (!soon || mx * mx + my * my + mz * mz > CLOSE * CLOSE) {
        continue;
      }
      const key = b.by * 256 + b.id;
      if (this.weighed.has(key)) {
        continue;
      }
      if (this.weighed.size > 64) {
        this.weighed.clear();
      }
      this.weighed.add(key);
      this.ducked = this.ticks;
      if (this.rnd() >= this.persona.duck) {
        return out;
      }
      // Across the ball's way, on the side the bot already stands off it; the other if that is shut.
      const first = mx * -b.dz + mz * b.dx >= 0 ? 1 : -1;
      for (const k of [first, -first]) {
        // The side (-dz, dx) of the ball's way, or its opposite, as a yaw.
        const yaw = norm(Math.atan2(k * b.dz, -k * b.dx));
        if (this.open(s.world, p, yaw, ASIDE) === 'open') {
          this.dashed = this.ticks;
          const keys = out.keys & ~(FORWARD | BACK | LEFT | RIGHT | SPRINT | JUMP);
          return { ...out, keys: keys | keysFor(out.yaw, yaw) | DASH };
        }
      }
    }
    return out;
  }

  /**
   * A mode's pull toward the enemy `o`, `d` metres off, taken off his score in fight() (the lower
   * the score, the sooner he is fought; `range` its sight): none outside the Dictator's fight
   * (bot/boss/).
   */
  protected favour(_s: Sight, _o: Seen, _d: number, _range: number): number {
    return 0;
  }

  /** Whether it sees all round, not only ahead of its look: the Dictator does (bot/boss/). */
  protected allRound(s: Sight): boolean {
    return !!s.chief || !!s.stands;
  }

  /**
   * The katana's keys of a fighter's own at `foe`, `d` metres off, pressed as they are with no strafe
   * (the Dictator's combos, lunges and arcs, bot/boss/; 0: none this tick, it moves on), else
   * undefined: the plain cut below.
   */
  protected duel(_s: Sight, _foe: Seen, _d: number, _ready: boolean): number | undefined {
    return undefined;
  }

  /**
   * Whether it holds the katana's guard up against `q`, who has a blade in hand (the user,
   * 2026-12-26): now and then between two cuts (Persona.guard) for GUARD_HOLD ticks, and on a
   * cut it sees start (Persona.parry), which its fresh guard parries.
   */
  private shields(q: PlayerState, p: PlayerState, hunter: boolean): boolean {
    if (hunter || !q.wield || p.swing || q.heavy) {
      this.warded = 0;
      return false;
    }
    if (this.ticks < this.warded) {
      return true;
    }
    const cut = !!q.swing && q.swing > this.foeSwing;
    this.foeSwing = q.swing ?? 0;
    const due = this.ticks % GUARD_EVERY === 0;
    if ((cut && this.rnd() < this.persona.parry) || (due && this.rnd() < this.persona.guard)) {
      this.warded = this.ticks + GUARD_HOLD;
      return true;
    }
    return false;
  }

  /**
   * The way to an enemy up on a narrow top (WorldDef.perches) whom a survival's xeno has in reach of its claws as it
   * leaps at him, to strike in the air: the two do not fit on a lamp, and it would fall off before it had looked at him.
   */
  protected swipe({ me, others, world, swarm }: Sight): number | undefined {
    const p = me.state;
    const tops = world.def.perches;
    if (!swarm || !tops || p.ground || p.swing) {
      return undefined;
    }
    const up = others.find(
      ({ team, state: q }) =>
        team !== me.team &&
        !q.down &&
        Math.abs(q.y - p.y) < HUNT_Y &&
        flat(p.x, p.z, q.x, q.z) < CUTS[CUT.SLASH].reach &&
        tops.some(
          ({ top: [x, y, z] }) => Math.abs(q.y - y) < STEP_H && flat(q.x, q.z, x, z) < ON_TOP,
        ),
    );
    return up && toward(p.x, p.z, up.state.x, up.state.z);
  }

  /** The look and the trigger at the enemy to fight now, if any. */
  /**
   * `seated`: it rides in seat 1 of a mate's car (bot/lift/), off the ground, and fights from there,
   * a flag it carries too: the car takes it home.
   */
  protected fight(
    s: Sight,
    free: boolean,
    seated = false,
  ): { keys: number; alone?: boolean; paces?: boolean; up?: number } | undefined {
    this.flinch = 0;
    const { me, others, flags, world } = s;
    const p = me.state;
    // A route leg and a carrier heading home keep their movement keys instead of fighting.
    const side = sideOf(me.team);
    const theirs = flags[1 - side];
    // The xeno fights afloat too (gun.ts: its hands are free in the water).
    if (
      !(p.ground || seated || (s.kit?.xeno && p.mode === MODE.SWIM)) ||
      !free ||
      (!seated &&
        theirs.state === FLAG.CARRIED &&
        theirs.by === me.id &&
        this.why !== 'chase carrier')
    ) {
      this.foe = -1;
      return undefined;
    }
    const eye: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
    const { arm = calm(s.kit, p) } = this;
    const range = s.chief || s.stands ? CHIEF_SEES : sightOf(s.kit, p);
    const carrier = flags[side].state === FLAG.CARRIED ? flags[side].by : -1;
    // Escort's VIP, ours or theirs, while he is up.
    const vip = s.vip && others.find(o => o.id === s.vip!.id && !o.state.down);
    const wide = this.allRound(s);
    let foe: Seen | undefined;
    let best = Infinity;
    for (const o of others) {
      const q = o.state;
      if (o.team === me.team || q.down) {
        continue;
      }
      // An escort fights only who comes near its owner (escort/data.ts ENGAGE).
      const lead = s.lead?.state;
      if (lead && flat(lead.x, lead.z, q.x, q.z) > ENGAGE) {
        continue;
      }
      const d = flat(p.x, p.z, q.x, q.z);
      // It sees ahead of its look and hears close by; the one it fights it follows round. From the
      // high ground under orders it engages farther (bot/height/: a factor of 1 else).
      if (
        d >= range * edgeOf(s.order, p.y, q.y).range ||
        (o.id !== this.foe &&
          !wide &&
          d >= HEAR &&
          Math.abs(turn(p.yaw, toward(p.x, p.z, q.x, q.z))) >= VIEW)
      ) {
        continue;
      }
      // The one who has our flag first, then one on a teammate who carries theirs or is low, then the nearest.
      const onMate = others.some(
        m =>
          m.team === me.team &&
          !m.state.down &&
          (m.state.hp <= LOW || (theirs.state === FLAG.CARRIED && theirs.by === m.id)) &&
          flat(m.state.x, m.state.z, q.x, q.z) < NEAR,
      );
      // Escort (bot/vip/): blue counts the VIP VIP_FIRST of its sight nearer, red a foe within NEAR
      // of him VIP_GUARD of it.
      // The enemy a commander's order names comes first (bot/order.ts).
      const score =
        this.favour(s, o, d, range) +
        (o.id === carrier || o.id === s.order?.foe
          ? d - range
          : o.id === vip?.id
            ? d - range * VIP_FIRST
            : vip && flat(vip.state.x, vip.state.z, q.x, q.z) < NEAR
              ? d - range * VIP_GUARD
              : onMate
                ? d - range / 2
                : d) +
        // Under orders a foe on foot first, then who rides a vehicle (tactics/vehicles/, 2026-12-22).
        (s.order && q.mode === MODE.RIDE && o.id !== s.order.foe ? RIDER_LAST : 0);
      // The guards' chief who hangs back, and his men by him, keep their face to him from behind a rock too.
      if (
        score < best &&
        (s.chief?.held || s.stands || !unseen(s, eye, [q.x, q.y + aimedAt(q, 1.2), q.z]))
      ) {
        [foe, best] = [o, score];
      }
    }
    if (!foe) {
      this.foe = -1;
      return undefined;
    }
    const q = foe.state;
    if (foe.id !== this.foe) {
      // A new target: the aim starts off it, and the trigger waits for the reaction.
      this.foe = foe.id;
      this.since = this.ticks;
      const miss = this.persona.miss;
      this.aim = norm(p.yaw + (this.rnd() < 0.5 ? miss : -miss));
      this.speed = [0, 0, 0];
      // One it has just fought knows it is there: no warning again. Settled as it takes the target:
      // a hero who passes from a hand to his bot, or back, meanwhile changes nothing.
      const known = this.ticks - (this.met.get(foe.id) ?? -MEMORY) < MEMORY;
      [this.shot, this.warned, this.past, this.railWarnings] = [
        p.shots,
        known || unwarned(s, foe) ? 0 : this.persona.warn,
        1,
        0,
      ];
      if (this.rnd() < 0.5) {
        this.past = -1;
      }
    }
    this.met.set(foe.id, this.ticks);
    const d = flat(p.x, p.z, q.x, q.z);
    const blade = arm.keys === BLADE || !!(p.swing && p.wield);
    // His speed as it makes it out, late; the lead a share of the ball's flight.
    const v = this.speed;
    const k = this.persona.track;
    [v[0], v[1], v[2]] = [
      v[0] + (q.vx - v[0]) * k,
      v[1] + (q.vy - v[1]) * k,
      v[2] + (q.vz - v[2]) * k,
    ];
    const pace = arm.paceAt?.(Math.hypot(d, q.y - p.y), q) ?? arm.speed;
    const lead = blade || !pace ? 0 : (this.persona.lead * d) / pace;
    // At his chest, or Persona.head of its shots at his head (the user, 2026-12-09).
    const up = heads(this.id, p.shots, this.persona.head) ? HEAD_AIM * tallOf(q) : aimedAt(q, 1.1);
    const [tx, ty, tz] = [q.x + v[0] * lead, q.y + up + v[1] * lead, q.z + v[2] * lead];
    // The aim wanders about him, never still on him, the more as he crosses its view or it moves.
    const [ux, uz] = [(q.x - p.x) / Math.max(d, 0.1), (q.z - p.z) / Math.max(d, 0.1)];
    const across = Math.abs((q.vx - p.vx) * uz - (q.vz - p.vz) * ux);
    // Steadier from the high ground under orders (bot/height/: a factor of 1 else).
    const edge = edgeOf(s.order, p.y, q.y);
    // The landing's defenders aim worse (the user, 2026-12-31).
    const defends = !!s.assault && me.team !== s.assault.attack;
    const shake =
      this.persona.shake * (1 + across / CROSS) * edge.spread * (defends ? DEFEND_SHAKE : 1);
    this.err = this.err * 0.94 + (this.rnd() * 2 - 1) * shake * 0.35;
    this.errUp = this.errUp * 0.94 + (this.rnd() * 2 - 1) * shake * 0.2;
    // Shots past him first, and past him too when TOKENS of its team already shoot to hit him.
    const hunters = s.hunters?.get(foe.id) ?? [];
    const before = hunters.filter(id => id < this.id).length;
    // The count wraps at 256.
    const warning = ((p.shots - this.shot) & 255) + this.railWarnings < this.warned;
    const hit = !warning && before < TOKENS;
    // Persona.fail of the shots meant to hit go past him all the same (the user, 2026-12-01): a hash
    // of its id and the shot, not a draw, so its other draws stay as they were. The aim stays on
    // him and only the shot flinches aside (`flinch`), or turning off and back would hold its fire.
    const misses =
      (foe.ninja ? this.persona.failNinja : this.persona.fail) + (s.kit?.ninja ? NINJA_FAIL : 0);
    const fail = defends ? 1 - (1 - misses) * DEFEND_HITS : misses;
    const failing = hit && fails(this.id, p.shots, fail);
    const aside = this.past * Math.atan2(PAST, Math.max(d, 1));
    // A shot meant to miss leaves the wander out: on the wrong side it would put it on him.
    // A halberd is aimed at him, no more no less: it is seen coming, and stepped out of (bot/halberd/).
    const off = s.kit?.halberd ? 0 : hit ? this.err : aside;
    const want = norm(toward(p.x, p.z, tx, tz) + off);
    const rate = this.persona.turn;
    this.aim = norm(this.aim + Math.max(-rate, Math.min(rate, turn(this.aim, want))));
    this.pitch = Math.atan2(ty - eye[1], Math.max(d, 0.1)) + this.errUp;
    if (arm.falls && !blade) {
      // An arrow falls on its way: he aims above by as much.
      this.pitch += Math.atan((gravity(world) * arm.falls * d) / (2 * pace ** 2));
    }
    const ready =
      this.ticks - this.since > this.persona.react && Math.abs(turn(this.aim, want)) < CONE;
    if (foe.id === carrier && d < TACKLE && p.ground && !(p.held & DASH)) {
      return { keys: FORWARD | DASH };
    }
    if (s.stands) {
      return { keys: 0, alone: true };
    }
    if (blade && s.kit?.halberd) {
      const way = toward(p.x, p.z, q.x, q.z);
      const seen = this.ticks - this.since > this.persona.react;
      const near = { d, off: turn(this.aim, way), t: this.ticks, ready: seen };
      // The caves' guards aim up at one over them: a blow goes where the halberd is seen to (room/caves/perch.ts).
      const over = q.y - p.y;
      const up = s.arena && over > PERCH.step ? Math.atan2(over, d) : undefined;
      // Nor off the ground he fights on (Ambush.arena).
      const goes = (yaw: number, far: number) =>
        this.open(world, p, yaw, far) === 'open' &&
        (!s.arena || staysIn(s.arena, p, yaw, ASIDE, KEEPS.edge));
      const clear = (back: boolean) => goes(back ? norm(way + Math.PI) : way, back ? ASIDE : d - 1);
      const rnd = () => this.rnd();
      const { held } = s.chief ?? {};
      // Sent to his place, not after a man (room/caves/chief.ts).
      const home = !!s.order && s.order.foe === undefined;
      const { hp, flow = Infinity } = s.kit;
      const keys =
        held === undefined
          ? this.pole.keys(me, q, others, near, clear, rnd)
          : this.captain.keys(me, q, others, near, clear, rnd, {
              held,
              home,
              low: p.hp <= hp / 2,
              flow,
            });
      // The chief goes by his path as he walks, without a fighter's leaps and steps aside.
      return keys === undefined ? { keys: 0, paces: !!s.chief } : { keys, alone: true, up };
    }
    if (blade) {
      const own = this.duel(s, foe, d, ready);
      if (own !== undefined) {
        return own ? { keys: own, alone: true } : { keys: 0 };
      }
      const inReach = d - hullOf(q) < CUTS[CUT.SLASH].reach && Math.abs(q.y - p.y) < HUNT_Y;
      // A boss never guards: he is there to be struck.
      if (inReach && s.boss?.boss !== this.id && this.shields(q, p, !!s.kit?.hunter)) {
        this.flinch = 0;
        return { keys: GUARD };
      }
      const keys = ready && inReach && !p.swing ? (this.rnd() < 0.25 ? SPECIAL : FIRE) : 0;
      // A ninja's cut that goes wide does so from its press to its strike and on to its end.
      if (keys) {
        this.stray = !!s.kit?.ninja && fails(this.id, this.cuts++, NINJA_STRAY);
      }
      this.flinch = this.stray && (keys || p.swing) ? this.past * STRAY_YAW : 0;
      return { keys };
    }
    // Its gun put away for a parkour move or not yet drawn back (gun/stow.ts): it keeps its aim
    // on him but pulls no trigger and holds no token, so the shot comes as the draw ends.
    if (holstered(p)) {
      this.pulled = false;
      return { keys: 0 };
    }
    const near = (o: Seen) =>
      o.team !== me.team && !o.state.down && flat(p.x, p.z, o.state.x, o.state.z) < RING_R;
    // The Dreadnought is struck at its hull, as high as it stands (hullOf(): 0 for any other).
    const hull = hullOf(q);
    const keys = arm.pull({
      p,
      foe: q,
      d: Math.hypot(d - hull, hull ? 0 : ty - eye[1]) / edge.range,
      yaw: norm(this.aim + (failing ? aside : 0)),
      pitch: this.pitch,
      ready,
      sure: hit && !failing,
      t: this.ticks,
      round: others.filter(near).length,
      world,
    });
    // A token is held only by a bot that shoots: not one empty, still reacting or turning.
    if (!warning && ready && (keys || this.pulled)) {
      this.hunting = foe.id;
    }
    // The pistol fires as its trigger is let go, the tick after, and a throw leaves at the end of
    // its wind-up (`charge`): the flinch holds through both.
    this.flinch = failing && (keys || this.pulled || p.charge) ? aside : 0;
    this.pulled = !!keys;
    // A bomb meant to miss is not aimed up: it falls short.
    if (arm.lobs && (keys & SPECIAL || p.charge) && hit && !failing) {
      this.pitch += Math.atan((gravity(world) * d) / (2 * arm.lobs ** 2));
    }
    // A ninja's bomb wound up is let go at once, a tap: it leaves at NADE_SPEED, as before its
    // throw could be charged (the user, 2026-12-10). Only his bombs wind up with the rifle's slot.
    return { keys: p.rifled && p.charge ? keys & ~(FIRE | SPECIAL) : this.paced(p, arm, keys) };
  }

  /**
   * The keys with the pistol's taps held to one each GUN_COOLDOWN, 4 shots a second: a player's fires
   * on every click (GUN_TAP; the user, 2026-12-12), and a bot that taps every other tick would
   * fire 30.
   */
  private paced(p: PlayerState, arm: Arm, keys: number): number {
    if (!arm.taps || !(keys & FIRE)) {
      return keys;
    }
    if (p.cool > 1 || this.ticks - this.tapped <= GUN_COOLDOWN) {
      return keys & ~FIRE;
    }
    this.tapped = this.ticks;
    return keys;
  }
}
