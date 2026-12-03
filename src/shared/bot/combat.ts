import { CUTS } from '../constants/blade';
import { FLAK_LOAD, FLAK_SPEED, PELLET_SPEED } from '../flak/constants';
import { sideOf } from '../deathmatch';
import { JUMP_SPEED, RUN_SPEED, STEP_H, TICK_HZ } from '../constants/core';
import { PLASMA_SPEED, RAIL_RANGE, RIFLE_RANGE, RIFLE_SPEED } from '../constants/guns';
import type { Vec3 } from '../nav';
import { eyeHeight, floorAt, forward, gravity, norm } from '../physics';
import { stepOf } from '../plasma';
import { CUT, FLAG, KEY } from '../types';
import type { PlayerState } from '../types';
import { hidden } from '../world';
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
  FLAK,
  FLAK_BLAST,
  FLAK_NEAR,
  FORWARD,
  HEAR,
  HUNT_Y,
  JUMP,
  LEFT,
  LOW,
  MEMORY,
  NEAR,
  PAST,
  RANGE,
  RIGHT,
  SIDE,
  SPECIAL,
  SPRINT,
  TACKLE,
  TOKENS,
  VIEW,
  WARN,
} from './constants';
import { flat, keysFor, toward, turn } from './geometry';
import { BotMove } from './movement';
import type { Intent, Seen, Sight } from './types';

/** Whether the shot `shots` of the bot `id` is one of the share `fail` that go past: a fixed hash of both. */
export const fails = (id: number, shots: number, fail: number): boolean =>
  (Math.imul(shots + 1, 0x9e3779b1) ^ Math.imul(id + 1, 0x85ebca6b)) >>> 24 < fail * 256;

export class BotCombat extends BotMove {
  /**
   * Whether it takes the flak shotgun in hand (the user, 2026-12-01): against the enemy it fights
   * within FLAK_NEAR with a shell to fire or no other gun loaded; out of a fight to load its barrels,
   * or when it has no other gun. Farther, its other guns: the flak's shards fall apart past that.
   */
  protected shotgun(s: Sight): boolean {
    const p = s.me.state;
    const flak = p.flak ?? -1;
    if (flak <= 0 || s.kit?.hunter) {
      return false;
    }
    const other = (p.rail ?? 0) > 0 || (p.rifle ?? 0) > 0 || p.ammo > 0;
    const foe = this.foe >= 0 ? s.others.find(o => o.id === this.foe && !o.state.down) : undefined;
    if (!foe) {
      return !other || (p.shells ?? 0) < Math.min(FLAK_LOAD, flak);
    }
    const q = foe.state;
    if (flat(p.x, p.z, q.x, q.z) > FLAK_NEAR) {
      return !other;
    }
    // Empty in a fight: another gun now rather than stand a reload in his fire.
    return (p.shells ?? 0) > 0 || !other;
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
  protected fight(s: Sight, free: boolean, weapon: number): { keys: number } | undefined {
    this.flinch = 0;
    const { me, others, world, flags } = s;
    const p = me.state;
    // A route leg and a carrier heading home keep their movement keys instead of fighting.
    const side = sideOf(me.team);
    const theirs = flags[1 - side];
    if (
      !p.ground ||
      !free ||
      (theirs.state === FLAG.CARRIED && theirs.by === me.id && this.why !== 'chase carrier')
    ) {
      this.foe = -1;
      return undefined;
    }
    const eye: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
    const rail = weapon === KEY.RAIL;
    const rifle = weapon === KEY.RIFLE;
    const flak = weapon === FLAK;
    // With the flak shotgun it still sees as far as its other guns reach, to change back to them.
    const range = rail
      ? RAIL_RANGE
      : rifle
        ? RIFLE_RANGE
        : flak
          ? Math.max(
              FLAK_NEAR,
              (p.rail ?? 0) > 0 ? RAIL_RANGE : 0,
              (p.rifle ?? 0) > 0 ? RIFLE_RANGE : 0,
              p.ammo > 0 ? RANGE : 0,
            )
          : RANGE;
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
      if (score < best && !hidden(world, eye, [q.x, q.y + 1.2, q.z])) {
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
    const blade = weapon === BLADE || !!(p.swing && p.wield);
    // His speed as it makes it out, late; the lead a share of the ball's flight.
    const v = this.speed;
    const k = this.persona.track;
    [v[0], v[1], v[2]] = [
      v[0] + (q.vx - v[0]) * k,
      v[1] + (q.vy - v[1]) * k,
      v[2] + (q.vz - v[2]) * k,
    ];
    // Both barrels at once at point-blank range, else one barrel of shards.
    const blast = flak && (p.shells ?? 0) >= FLAK_LOAD && d <= FLAK_BLAST;
    const speed = rifle ? RIFLE_SPEED : flak ? (blast ? PELLET_SPEED : FLAK_SPEED) : PLASMA_SPEED;
    const lead = blade || rail ? 0 : (this.persona.lead * d) / speed;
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
      return { keys: ready && inReach && !p.swing ? (this.rnd() < 0.25 ? SPECIAL : FIRE) : 0 };
    }
    const armed = rail
      ? !!p.cap && !p.hot
      : rifle
        ? !!p.clip && !p.cool
        : flak
          ? !!p.shells && !p.cool
          : p.ammo > 0 && (p.mag ?? 0) > 0;
    const reach = rail || rifle || flak ? Math.hypot(d, ty - eye[1]) : d;
    const pull =
      p.ammo < 0 && !weapon ? d < 1.4 : armed && !p.reload && reach < (flak ? FLAK_NEAR : range);
    // A token is held only by a bot that shoots: not one empty, still reacting or turning.
    if (!warning && ready && pull) {
      this.hunting = foe.id;
    }
    const fire = ready && pull && (flak || rail || rifle || this.ticks & 1);
    // The pistol fires as its trigger is let go, the tick after: the flinch holds through it.
    this.flinch = failing && (fire || this.pulled) ? aside : 0;
    this.pulled = !!fire;
    if (flak) {
      return { keys: fire ? (blast ? SPECIAL : FIRE) : 0 };
    }
    return { keys: fire ? FIRE : 0 };
  }
}
