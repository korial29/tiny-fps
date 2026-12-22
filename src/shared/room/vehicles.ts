import { NADE_HP, NADE_R } from '../constants/guns';
import { VEHICLE } from '../constants/core';
import { felled } from '../gun';
import { floorAt, respawn, stumble } from '../physics';
import { girthOf, tallOf } from '../survival/crawler/body';
import { len } from '../physics/maths';
import { blast, cylinder } from '../plasma';
import type { Flying } from '../plasma';
import { ARM } from '../protocol/arm';
import { FRAG } from '../protocol/text';
import { board, free, gap2, seat, nearby } from '../rover/seats';
import { bolts, missile } from '../rover/guns';
import { footprint } from '../rover/geometry';
import { homeOf, park } from '../rover/park';
import { reach, struck } from '../rover/hits';
import { ROVER } from '../rover/constants';
import { vacant } from '../rover/vacant';
import type { Sight } from '../rover/guns';
import { SHIP } from '../ship/constants';
import { FALL, KEY, MODE, NOBODY } from '../types';
import type { Input, Rover } from '../types';
import { hidden, ray } from '../world';
import { SPLAT_COOLDOWN, SEATS, NEW } from './shared';
import type { Player } from './shared';
import type { Room } from '../room';

/** Metres from its pad's middle a ship may stand and load its missiles (Room.slots). */
const PAD_R = 3;

/** The map's vehicles: seats, rovers and ships, their damage, wrecks and blasts. */
export const driving = {
  seatOf(this: Room, p: Player): [Rover, 0 | 1] | [] {
    if (p.state.mode === MODE.RIDE) {
      for (const r of this.rovers) {
        const s = SEATS.findIndex(k => r[k] === p.info.id);
        if (s >= 0) {
          return [r, s as 0 | 1];
        }
      }
    }
    return [];
  },

  /** Takes `p` off his seat: in the air where he sat. */
  unseat(this: Room, p: Player): void {
    for (const r of this.rovers) {
      SEATS.forEach(k => (r[k] = r[k] === p.info.id ? NOBODY : r[k]));
    }
    Object.assign(p.state, { mode: MODE.AIR, t: 0, coyote: 0 });
  },

  /**
   * The one place seats are kept true: a seat is held by a player who is there and rides, and who
   * rides holds a seat. So a leaver's seat is free before his id is given again, and one put down,
   * respawned or stumbled out is off the rover.
   */
  /**
   * The first enemy vehicle on the way the ball `b` flew this tick, from `o` to where it is now: the
   * ball bursts on its hull, short of a body or a wall further on.
   */
  ram(this: Room, b: Flying, o: [number, number, number]): Rover | undefined {
    const d = [b.x - o[0], b.y - o[1], b.z - o[2]];
    const m = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
    if (!m) {
      return undefined;
    }
    const u: [number, number, number] = [d[0] / m, d[1] / m, d[2] / m];
    let [t, hit] = [m, undefined as Rover | undefined];
    for (const r of this.targets(b.team)) {
      const s = struck(r, o, u, t);
      if (s < t) {
        [t, hit] = [s, r];
      }
    }
    if (hit) {
      b.left += m - t;
      [b.x, b.y, b.z] = [o[0] + u[0] * t, o[1] + u[1] * t, o[2] + u[2] * t];
      b.burst = true;
    }
    return hit;
  },

  seats(this: Room): void {
    const players = this.players();
    for (const r of this.rovers) {
      for (const k of SEATS) {
        if (!players.some(p => p.info.id === r[k] && p.state.mode === MODE.RIDE)) {
          r[k] = NOBODY;
        }
      }
    }
    for (const p of players) {
      if (p.state.mode === MODE.RIDE && !this.seatOf(p).length) {
        this.unseat(p);
      }
    }
  },

  /**
   * A press of USE on foot: the nearest rover within ROVER.ENTER_R on the floor plane with a seat
   * for him, the wheel first; a flag carrier only rides. Not while down, stumbling or in a lock, and
   * never the xeno (the user, 2026-11-17).
   */
  enter(this: Room, p: Player): void {
    const q = p.state;
    // With Room.slots the seats are the crews' alone, seated by the mode.
    if (this.slots || q.down || q.stun || q.lock || q.mode === MODE.RIDE || this.kit(p).xeno) {
      return;
    }
    const carrier = this.ctf.carrying(p.info.id) >= 0;
    const r = this.rovers
      .filter(r => nearby(r, q) && free(r, carrier) >= 0)
      .sort((a, b) => gap2(a, q) - gap2(b, q))[0];
    if (r) {
      board(q, r, free(r, carrier) as 0 | 1);
    }
  },

  /**
   * The rider follows the rover on his seat. Over a floor, that is his last ground: where a flag he
   * carries lies if he is put down or falls with the rover.
   */
  carry(this: Room, r: Rover): void {
    const p = this.players().find(q => q.info.id === r.rider);
    if (p?.state.mode === MODE.RIDE) {
      seat(p.state, r, 1);
      const y = floorAt(this.world, r.x, r.z, r.y);
      if (y > this.world.def.floor) {
        this.ctf.place(p.info.id, { ...p.state, y });
      }
    }
  },

  /** The rover fell under the kill floor: who was aboard is back at a spawn, it is parked again. */
  sink(this: Room, r: Rover): void {
    for (const p of this.players()) {
      if (this.seatOf(p)[0] === r) {
        respawn(p.state, this.world, p.info.team, this.kit(p));
        this.ctf.moved(p.state);
        // A fall under the kill floor, aboard: the officer's down in assassination too.
        this.ctf.downed(p.info.id);
      }
    }
    this.renew(this.rovers.indexOf(r));
  },

  /** The map's vehicles at rest on their spawns (park()): whole, or empty slots with Room.slots. */
  parked(this: Room): Rover[] {
    const all = park(this.world);
    return this.slots ? all.map(r => ({ ...r, hp: 0 })) : all;
  },

  /** Vehicle `k` parked afresh on its spawn: whole, empty; its slot empty with Room.slots. */
  renew(this: Room, k: number): void {
    Object.assign(this.rovers[k], this.parked()[k]);
    this.rearm[k] = 0;
    this.wear[k] = { ...NEW };
  },

  /**
   * After a step of the driver `p` at the view tick `view`: the rover's body (footprint()) over an
   * enemy on foot, as `p` drew him, runs him over. Closing on him at ROVER.SPLAT_KILL or more puts
   * him down; from ROVER.SPLAT_MIN it takes 1 hp and throws him the rover's way in a stumble. Once
   * per SPLAT_COOLDOWN ticks a victim; a hit counts for the driver. The rover is never changed.
   */
  /**
   * The rover's lasers: while its driver holds FIRE, a salvo of two bolts each ROVER.GUN_COOL of his
   * inputs, toward where he looks. Not once the match is over. The rover is not changed.
   */
  lase(this: Room, p: Player, r: Rover, i: Input): void {
    p.gun = Math.max(0, (p.gun ?? 0) - 1);
    if (!(i.keys & KEY.FIRE) || p.gun || this.ctf.over || p.state.mode !== MODE.RIDE) {
      return;
    }
    p.gun = r.ship ? SHIP.GUN_COOL : ROVER.GUN_COOL;
    p.bolt = ((p.bolt ?? 0) + 2) & 255;
    for (const b of bolts(r, p.info.id, p.info.team, i.yaw, i.pitch, p.bolt, this.sight(p, i))) {
      this.shoot(p, i.view, b);
    }
  },

  /**
   * A ship's missiles: while its pilot holds SPECIAL (G), one each SHIP.MISSILE_COOL of his inputs
   * while it has any, from the left pod then the right, toward where its lasers cross.
   */
  launch(this: Room, p: Player, r: Rover, i: Input): void {
    p.pod = Math.max(0, (p.pod ?? 0) - 1);
    if (!(i.keys & KEY.SPECIAL) || p.pod || !r.nades || this.ctf.over) {
      return;
    }
    if (p.state.mode !== MODE.RIDE) {
      return;
    }
    p.pod = SHIP.MISSILE_COOL;
    p.side = (p.side ?? 0) ^ 1;
    r.nades--;
    p.bolt = ((p.bolt ?? 0) + 1) & 255;
    this.shoot(
      p,
      i.view,
      missile(r, p.info.id, p.info.team, i.yaw, i.pitch, p.bolt, p.side, this.sight(p, i)),
    );
  },

  /**
   * What the look of the driver `p` meets for his guns' aim (aimOf()): a brush, an enemy vehicle's
   * hull where it is, or an enemy on foot who is up as `p` drew him at the input's view tick.
   */
  sight(this: Room, p: Player, i: Input): Sight {
    const foes = new Set(
      this.players()
        .filter(q => q.info.team !== p.info.team)
        .map(q => q.info.id),
    );
    const drawn = this.past(i.view).filter(q => foes.has(q.id) && !q.down && q.mode !== MODE.RIDE);
    const hulls = this.targets(p.info.team);
    return (o, d, m) =>
      Math.min(
        ray(this.world, o, d, m),
        ...hulls.map(v => struck(v, o, d, m)),
        ...drawn.map(q => cylinder(o, d, q, girthOf(q), tallOf(q))),
      );
  },

  /**
   * A vehicle's clock outside its driver's inputs: a wreck is parked afresh after VEHICLE.WRECK
   * ticks; a ship short of missiles loads one each SHIP.RELOAD ticks, with Room.slots only while it
   * stands on its own pad.
   */
  dock(this: Room, r: Rover, k: number): void {
    if (r.wreck) {
      if (!--r.wreck) {
        this.renew(k);
      }
      return;
    }
    if (!r.ship || vacant(r) || (this.slots && !this.padded(r, k))) {
      return;
    }
    this.rearm[k] = (r.nades ?? 0) < SHIP.MISSILES ? (this.rearm[k] ?? 0) + 1 : 0;
    if (this.rearm[k] >= SHIP.RELOAD) {
      r.nades = (r.nades ?? 0) + 1;
      this.rearm[k] = 0;
    }
  },

  /** Whether ship `k` stands on its own pad (WorldDef.ships). */
  padded(this: Room, r: Rover, k: number): boolean {
    const pad = this.world.def.ships?.[k - (this.world.def.rovers?.length ?? 0)];
    return !!pad && r.steer < 0 && gap2(r, { x: pad[0], z: pad[2] }) < PAD_R ** 2;
  },

  /** The team a vehicle is of: its driver's, else its rider's, else the one whose base it is parked at. */
  teamOf(this: Room, r: Rover): number {
    const who = this.players().find(p => p.info.id === (r.driver === NOBODY ? r.rider : r.driver));
    return who ? who.info.team : homeOf(this.world, this.rovers.indexOf(r));
  },

  /** The vehicles a shooter of `team` hurts: whole, there, and not of his team. */
  targets(this: Room, team: number): Rover[] {
    return this.rovers.filter(r => !r.wreck && !vacant(r) && this.teamOf(r) !== team);
  },

  /**
   * A vehicle that crashed with a jolt of `jolt` m/s: a ship into a brush, the ground or another
   * vehicle (pilot()), a rover into a wall or a vehicle (drive()). 1 hp each CRASH_HP past CRASH
   * (SHIP's, ROVER's), nobody's shot; at 0 it blows up as its team's, so its blast spares its mates.
   */
  crash(this: Room, r: Rover, jolt: number): void {
    const [from, per] = r.ship ? [SHIP.CRASH, SHIP.CRASH_HP] : [ROVER.CRASH, ROVER.CRASH_HP];
    this.hurt(r, Math.ceil((jolt - from) / per), NOBODY, this.teamOf(r));
  },

  /** A shot of `hp` on the hull `r`: through its plating (Room.plating), then as hurt(). */
  chip(this: Room, r: Rover, hp: number, by: number, team: number): void {
    const most = this.plating[+!!r.ship];
    if (most > 1) {
      const w = this.wear[this.rovers.indexOf(r)];
      w.dent += hp;
      hp = Math.floor(w.dent / most);
      w.dent %= most;
      if (!hp) {
        return;
      }
    }
    this.hurt(r, hp, by, team);
  },

  /** The vehicle `r` loses `hp` to player `by` of `team`; at 0 it blows up (wreck()). */
  hurt(this: Room, r: Rover, hp: number, by: number, team: number): void {
    if (r.wreck) {
      return;
    }
    r.hp = Math.max(0, (r.hp ?? VEHICLE.HP) - hp);
    if (!r.hp) {
      this.wreck(r, by, team);
    }
  },

  /**
   * The vehicle blows up where it is, by the hand of player `by` of `team`: who is aboard goes
   * down on the spot, and it is a wreck for VEHICLE.WRECK ticks, with no seat, moved by the tick
   * alone. Its blast is a grenade of `by` at its centre (boom()).
   */
  wreck(this: Room, r: Rover, by: number, team: number): void {
    const crew = this.players().filter(q => this.seatOf(q)[0] === r);
    Object.assign(r, { hp: 0, wreck: VEHICLE.WRECK, driver: NOBODY, rider: NOBODY });
    if (r.ship) {
      r.nades = 0;
    }
    this.wear[this.rovers.indexOf(r)] = { ...NEW };
    const killer = this.players().find(q => q.info.id === by);
    for (const q of crew) {
      this.harm(q, Infinity, killer, FRAG.VEHICLE);
    }
    const hit = this.boom([r.x, r.y, r.z], by, team, NADE_R, NADE_HP, FRAG.NADE, ARM.ROVER);
    if (killer && (hit || crew.length)) {
      killer.state.hits = (killer.state.hits + 1) & 255;
    }
  },

  /**
   * A blast at `c`, the grenade's rule, of player `by` of `team`: every enemy on foot who is up,
   * and `by` himself, lose what blast() gives where they stand now; every enemy vehicle loses
   * `most` (NADE_HP, a rocket's ROCKET_HP) at its hull, less with the distance to it, nothing from `w`
   * (NADE_R, a missile's MISSILE_R, a rocket's ROCKET_BLAST) on or behind a brush. `how` is the FRAG,
   * `arm` the weapon (ARM; armOf() of `how` when unset).
   * Who is seated is behind his hull: the blast takes nothing from him. True when it hurt an enemy
   * or his vehicle.
   */
  boom(
    this: Room,
    c: [number, number, number],
    by: number,
    team: number,
    w = NADE_R,
    most = NADE_HP,
    how: number = FRAG.NADE,
    arm?: number,
  ): boolean {
    let hit = false;
    for (const r of this.targets(team)) {
      const d = reach(r, c);
      if (d < w && !hidden(this.world, c, [r.x, r.y, r.z])) {
        this.hurt(r, Math.ceil(most * (1 - d / w) * this.blasted[+!!r.ship]), by, team);
        hit = true;
      }
    }
    for (const q of this.players()) {
      const own = q.info.id === by;
      const hp =
        !q.state.down && q.state.mode !== MODE.RIDE && (own || q.info.team !== team)
          ? blast(this.world, c, q.state, w, most)
          : 0;
      if (hp) {
        this.shot(
          q,
          hp,
          this.players().find(o => o.info.id === by),
          q.state.x - c[0],
          q.state.z - c[2],
          how,
          false,
          arm,
        );
        hit ||= !own;
      }
    }
    return hit;
  },

  splat(this: Room, p: Player, r: Rover, view: number | undefined): void {
    if (len(r.vx, r.vz) < ROVER.SPLAT_MIN) {
      return;
    }
    const body = footprint(r);
    for (const seen of this.enemies(p, view)) {
      const foe = this.players().find(q => q.info.id === seen.id);
      if (!foe || foe.state.mode === MODE.RIDE || this.ticks - foe.run < SPLAT_COOLDOWN) {
        continue;
      }
      const hit = body.find(
        ([x, y, z]) =>
          len(seen.x - x, seen.z - z) < ROVER.RB + girthOf(seen) &&
          seen.y < y + ROVER.BODY_H &&
          seen.y + tallOf(seen) > y,
      );
      if (!hit) {
        continue;
      }
      // The speed the rover closes on him at, along the line from its centre to him.
      const [dx, dz] = [seen.x - r.x, seen.z - r.z];
      const d = len(dx, dz) || 1;
      const closing = ((r.vx - seen.vx) * dx + (r.vz - seen.vz) * dz) / d;
      if (closing < ROVER.SPLAT_MIN) {
        continue;
      }
      foe.run = this.ticks;
      p.state.hits = (p.state.hits + 1) & 255;
      const fell = felled(FALL.SHOT, r.vx, r.vz);
      const hp = closing < ROVER.SPLAT_KILL ? 1 : Infinity;
      if (!this.harm(foe, hp, p, FRAG.VEHICLE, fell)) {
        const v = len(r.vx, r.vz);
        stumble(foe.state, r.vx / v, r.vz / v);
        foe.state.zap = false;
        foe.by = p.info.id;
      }
    }
  },
};
