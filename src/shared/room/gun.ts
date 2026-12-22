// The bunkers' and the nests' laser machine guns in the room (assault/gun.ts, issue #961): a press of USE near a
// free gun of his side mounts it; the gunner's inputs aim it, fire its bolts and heat it; USE again,
// going down, leaving or the gun changing sides gets him off. A gun nobody holds cools by the room's
// ticks; a held one by its gunner's inputs alone, as the client replays them.
import { TICK_HZ } from '../constants/core';
import { GUN_RATE } from '../assault/data';
import { gunBolt, gunsOf, heatUp, holderOf, man, nearGun, sit } from '../assault/gun';
import { NOBODY } from '../types';
import type { Input } from '../types';
import type { Room } from '../room';
import type { Player } from './shared';

/** Inputs between two bolts while FIRE is held: TICK_HZ / GUN_RATE. */
export const GUN_EVERY = Math.round(TICK_HZ / GUN_RATE);

/**
 * A press of USE by `p` on his feet: a free gun of his side within GUN_REACH is his, and
 * he stands at it. False when there is none (or no landing, or he is down, or the match is over),
 * and for a xeno, who mans none (the user, 2026-12-22).
 */
export const mount = (room: Room, p: Player): boolean => {
  const a = room.ctf.assault;
  if (!a || room.ctf.over || p.state.down || room.kit(p).xeno) {
    return false;
  }
  const places = gunsOf(a.def);
  const k = places.findIndex(
    (g, j) =>
      a.guns[j].by === NOBODY &&
      holderOf(a.attack, a.fallen[g.of]) === p.info.team &&
      nearGun(g.gun, p.state),
  );
  if (k < 0) {
    return false;
  }
  a.guns[k].by = p.info.id;
  sit(p.state, places[k].gun);
  p.mg = 0;
  return true;
};

/**
 * Player `p`'s input while he holds a gun: man() and its bolts, one each GUN_EVERY of his inputs
 * while it fires, and true; false when he holds none (his step is his own) or is down (it is freed).
 */
export const manned = (room: Room, p: Player, input: Input): boolean => {
  const a = room.ctf.assault;
  const k = a ? a.guns.findIndex(g => g.by === p.info.id) : -1;
  if (!a || k < 0) {
    return false;
  }
  if (p.state.down) {
    a.guns[k].by = NOBODY;
    return false;
  }
  const seat = gunsOf(a.def)[k].gun;
  const wait = Math.max(0, (p.mg ?? 0) - 1);
  const did = man(p.state, input, seat, a.guns[k], !room.ctf.over);
  if (did === 'fire' && !wait) {
    p.mg = GUN_EVERY;
    p.bolt = ((p.bolt ?? 0) + 1) & 255;
    room.shoot(
      p,
      input.view,
      gunBolt(seat, p.info.id, p.info.team, p.state.yaw, p.state.pitch, p.bolt),
    );
  } else {
    p.mg = wait;
  }
  return true;
};

/**
 * One room tick of the guns, after the landing's (land()): a gunner down, gone, or no more of the
 * gun's side (its bunker fell), or turned xeno on it, is off it; a gun nobody holds cools.
 */
export const tend = (room: Room, players: readonly Player[]): void => {
  const a = room.ctf.assault;
  if (!a) {
    return;
  }
  const places = gunsOf(a.def);
  const byId = new Map(players.map(p => [p.info.id, p]));
  a.guns.forEach((g, k) => {
    const p = g.by === NOBODY ? undefined : byId.get(g.by);
    const side = holderOf(a.attack, a.fallen[places[k].of]);
    if (!p || p.state.down || room.kit(p).xeno || p.info.team !== side) {
      g.by = NOBODY;
    }
    if (g.by === NOBODY) {
      heatUp(g, false);
    }
  });
};
