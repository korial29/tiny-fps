// The infiltration's weak spots in the room (weak/, docs/INFILTRATION.md): what the player's blows,
// shots and blasts do to them, the noise the guards hear of it, and what every page is told of it. The
// guards never break one. An uprising's relays too (uprising/): blows alone.  The room's world holds their state, which Sneak.wire() sends.
import { ATTACKERS } from '../assassination/data';
import { DISK_RETURN, NADE } from '../constants/guns';
import { SHOT_HEARD } from '../infiltration/data';
import type { Vec3 } from '../infiltration/types';
import { chainKind } from '../ninja/constants';
import { heightOf } from '../physics/state';
import { PLAYER_H } from '../constants/core';
import { radiusOf } from '../plasma';
import type { Flying } from '../plasma';
import type { ServerText } from '../protocol/text';
import { rocketOf } from '../rocket/shells';
import type { Room } from '../room';
import { batter, blastAt, setWeak, shotAt, swingAt } from '../weak';
import { BLOW_HEARD } from '../weak/data';
import { upOf } from './garrison';
import type { Player } from './shared';

/** The weak spot `k` was struck or broken: heard `reach` metres round it, and told to every page, `low` when he who struck it kept low. */
const told = (room: Room, k: number, reach: number, low = false): void => {
  const { weak, open } = room.world.weak![k];
  const at = [0, 1, 2].map(a => (weak.min[a] + weak.max[a]) / 2) as Vec3;
  (room.ctf.sneak ?? room.ctf.revolt)!.noise(upOf(room.players()), at, reach);
  const text = JSON.stringify({
    t: 'weak',
    k,
    kind: weak.kind,
    at,
    ...(open && { open }),
    ...(low && { low }),
  } satisfies ServerText);
  room.players().forEach(p => p.conn.send(text));
};

/** The swing the player `p` has just struck with: a blow on the weak spot it meets. His page plays the same one ahead (play/predict.ts). */
export const bash = (room: Room, p: Player): void => {
  if (
    !room.world.weak ||
    !(room.ctf.sneak || room.ctf.revolt) ||
    p.bot ||
    p.state.down ||
    room.ctf.over
  ) {
    return;
  }
  const k = swingAt(room.world, p.state, room.kit(p));
  if (k >= 0) {
    const shut = room.world.weak.findIndex(s => s.weak.kind === 'gate' && !s.open);
    batter(room.world, k);
    const [low, up] = BLOW_HEARD[room.world.weak![k].weak.kind];
    const crouched = heightOf(p.state) < PLAYER_H;
    told(room, k, crouched ? low : up, crouched);
    // An uprising's last relay opens the leader's gate (weak/ batter()).
    if (shut >= 0 && room.world.weak[shut].open) {
      told(room, shut, 0);
    }
  }
};

/** The weak spot `k` broken by a shot or a blast. */
const broken = (room: Room, k: number): void => {
  setWeak(room.world, k, room.world.weak![k].blows, true);
  told(room, k, SHOT_HEARD);
};

/** A shot that ended at `end` breaks the weak spot it stopped on, whatever it is made of, as loud as a gun. */
export const pierced = (room: Room, end: Vec3, r = 0): void => {
  const k = shotAt(room.world, end, r);
  if (k >= 0) {
    broken(room, k);
  }
};

/** The discs already on their way back. */
const turning = new WeakSet<Flying>();

/** What the player's ball `b` did this tick: burst on a weak spot, bounced off one (flak), or blew up by one. */
export const burstOn = (room: Room, b: Flying): void => {
  if (!room.world.weak || b.team !== ATTACKERS || b.smoke || chainKind(b.power)) {
    return;
  }
  for (const at of b.met ?? []) {
    pierced(room, at, radiusOf(b));
  }
  b.met = undefined;
  // The Hunter's disc turns back where it hits, without a burst: that tick alone.
  const turned = b.power === DISK_RETURN && !turning.has(b);
  if (turned) {
    turning.add(b);
  }
  if (!b.burst && !turned) {
    return;
  }
  const at: Vec3 = [b.x, b.y, b.z];
  pierced(room, at, radiusOf(b));
  if (b.power === NADE || rocketOf(b)) {
    blastAt(room.world, at).forEach(k => broken(room, k));
  }
};
