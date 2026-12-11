import { holstered } from '../gun/stow';
import { CUTS } from '../constants/blade';
import { crossing } from '../blade';
import { sideOf } from '../deathmatch';
import { JUMP_SPEED, RUN_SPEED, STEP_H, TICK_HZ } from '../constants/core';
import { RING_R } from '../constants/guns';
import type { Vec3 } from '../nav';
import { unseen } from '../ninja/clouds';
import { eyeHeight, floorAt, forward, gravity, norm } from '../physics';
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
  DUTY,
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
  SHY,
  SIDE,
  SPECIAL,
  SPRINT,
  TACKLE,
  TOKENS,
  VIEW,
  WARN,
} from './constants';
import type { Arm } from './arsenal';
import { calm, chained, fitting, KEEP, sightOf } from './arsenal';
import { flat, keysFor, toward, turn } from './geometry';
import { BotMove } from './movement';
import type { Intent, Seen, Sight } from './types';

/** Whether the shot `shots` of the bot `id` is one of the share `fail` that go past: a fixed hash of both. */
export const fails = (id: number, shots: number, fail: number): boolean =>
  (Math.imul(shots + 1, 0x9e3779b1) ^ Math.imul(id + 1, 0x85ebca6b)) >>> 24 < fail * 256;

export class BotCombat extends BotMove {
  /** The tick it began to hold its cut before a foe who could lock blades with it (shy()). */
  private shyFrom = -1;

  /**
   * Whether a bot on flag duty (DUTY) holds its cut against `q`: the cut it would start now strikes
   * CUTS' quickest to slowest strike ticks on, and his, under way, would cross it then (crossing());
   * or he stands armed, facing it, ready to answer, for SHY ticks at most.
   */
  private shy(p: PlayerState, q: PlayerState): boolean {
    if (!DUTY.includes(this.role ?? '') || !q.wield || q.lock || q.down) {
      this.shyFrom = -1;
      return false;
    }
    if (q.swing) {
      const strikes = CUTS.slice(0, CUT.SLASH + 1).map(c => c.strike);
      for (let t = Math.min(...strikes); t <= Math.max(...strikes); t++) {
        if (q.swing > t && crossing(p, { ...q, swing: q.swing - t })) {
          return true;
        }
      }
      return false;
    }
    // Idle, he would answer with a thrust: where its strike would cross, it waits a while.
    const thrust = CUTS[CUT.THRUST];
    if (
      !crossing(p, { ...q, cut: CUT.THRUST, heavy: false, swing: thrust.ticks - thrust.strike })
    ) {
      this.shyFrom = -1;
      return false;
    }
    if (this.shyFrom < 0) {
      this.shyFrom = this.ticks;
    }
    return this.ticks - this.shyFrom < SHY;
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
    const d = flat(p.x, p.z, foe.x, foe.z);
    const fit = fitting(s.kit, p, d, foe.y - p.y, this.arm?.keys === BLADE);
    if (!this.arm || !fit.includes(this.arm) || this.ticks >= this.armed) {
      // No draw for a single one: its other draws stay as they were.
      this.arm = fit.length > 1 ? fit[Math.floor(this.rnd() * fit.length)] : fit[0];
      this.armed = this.ticks + KEEP + (fit.length > 1 ? Math.floor(this.rnd() * KEEP) : 0);
    }
    return this.arm;
  }

  /**
   * How it moves while it fights, as UT2004's bots do: it strafes, one way for a while then the
   * other, never toward a drop, and now and then jumps or dashes aside (its Jumpiness).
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
      if (floorAt(w, p.x + x * SIDE, p.z + z * SIDE, p.y + STEP_H) <= p.y - STEP_H) {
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

  /** The look and the trigger at the enemy to fight now, if any. */
  protected fight(s: Sight, free: boolean): { keys: number } | undefined {
    this.flinch = 0;
    const { me, others, flags, world } = s;
    const p = me.state;
    // A route leg and a carrier heading home keep their movement keys instead of fighting.
    const side = sideOf(me.team);
    const theirs = flags[1 - side];
    // The xenomorph fights afloat too (gun.ts: its hands are free in the water).
    if (
      !(p.ground || (s.kit?.xeno && p.mode === MODE.SWIM)) ||
      !free ||
      (theirs.state === FLAG.CARRIED && theirs.by === me.id && this.why !== 'chase carrier')
    ) {
      this.foe = -1;
      return undefined;
    }
    const eye: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
    const { arm = calm(s.kit, p) } = this;
    const range = sightOf(s.kit, p);
    const carrier = flags[side].state === FLAG.CARRIED ? flags[side].by : -1;
    let foe: Seen | undefined;
    let best = Infinity;
    for (const o of others) {
      const q = o.state;
      if (o.team === me.team || q.down) {
        continue;
      }
      const d = flat(p.x, p.z, q.x, q.z);
      // It sees ahead of its look and hears close by; the one it fights it follows round.
      if (
        d >= range ||
        (o.id !== this.foe &&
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
      const score = o.id === carrier ? d - range : onMate ? d - range / 2 : d;
      if (score < best && !unseen(s, eye, [q.x, q.y + 1.2, q.z])) {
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
      this.shyFrom = -1;
      const miss = this.persona.miss;
      this.aim = norm(p.yaw + (this.rnd() < 0.5 ? miss : -miss));
      this.speed = [0, 0, 0];
      // One it has just fought knows it is there: no warning again.
      const known = this.ticks - (this.met.get(foe.id) ?? -MEMORY) < MEMORY;
      [this.shot, this.warned, this.past, this.railWarnings] = [
        p.shots,
        known ? 0 : this.persona.warn,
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
    const lead = blade || !arm.speed ? 0 : (this.persona.lead * d) / arm.speed;
    const [tx, ty, tz] = [q.x + v[0] * lead, q.y + 1.1 + v[1] * lead, q.z + v[2] * lead];
    // The aim wanders about him, never still on him, the more as he crosses its view or it moves.
    const [ux, uz] = [(q.x - p.x) / Math.max(d, 0.1), (q.z - p.z) / Math.max(d, 0.1)];
    const across = Math.abs((q.vx - p.vx) * uz - (q.vz - p.vz) * ux);
    const shake = this.persona.shake * (1 + across / CROSS);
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
    const failing = hit && fails(this.id, p.shots, this.persona.fail);
    const aside = this.past * Math.atan2(PAST, Math.max(d, 1));
    // A shot meant to miss leaves the wander out: on the wrong side it would put it on him.
    const off = hit ? this.err : aside;
    const want = norm(toward(p.x, p.z, tx, tz) + off);
    const rate = this.persona.turn;
    this.aim = norm(this.aim + Math.max(-rate, Math.min(rate, turn(this.aim, want))));
    this.pitch = Math.atan2(ty - eye[1], Math.max(d, 0.1)) + this.errUp;
    const ready =
      this.ticks - this.since > this.persona.react && Math.abs(turn(this.aim, want)) < CONE;
    if (foe.id === carrier && d < TACKLE && p.ground && !(p.held & DASH)) {
      return { keys: FORWARD | DASH };
    }
    if (blade) {
      const inReach = d < CUTS[CUT.SLASH].reach && Math.abs(q.y - p.y) < HUNT_Y;
      // Weighed every tick, so that its wait counts from when he stood there.
      const shy = this.shy(p, q);
      const cut = ready && inReach && !p.swing && !shy;
      return { keys: cut ? (this.rnd() < 0.25 ? SPECIAL : FIRE) : 0 };
    }
    // Its gun put away for a parkour move or not yet drawn back (gun/stow.ts): it keeps its aim
    // on him but pulls no trigger and holds no token, so the shot comes as the draw ends.
    if (holstered(p)) {
      this.pulled = false;
      return { keys: 0 };
    }
    const near = (o: Seen) =>
      o.team !== me.team && !o.state.down && flat(p.x, p.z, o.state.x, o.state.z) < RING_R;
    const keys = arm.pull({
      p,
      d: Math.hypot(d, ty - eye[1]),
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
    return { keys: p.rifled && p.charge ? keys & ~(FIRE | SPECIAL) : keys };
  }
}
