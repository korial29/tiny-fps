// What the Dictator's bot may play in each act: the keys left to it, the look his blows hold, and
// his body's own pace. The acts themselves are the room's (saber.ts, storm.ts, bunker.ts).
import { lairOf } from '../../boss';
import { CHARGE_PACE, PACE, REST_PACE } from '../../boss/acts';
import { ACT, OFF_SEAT, PHASE } from '../../boss/data';
import type { Throne } from '../../boss/match';
import type { Kit } from '../../kit';
import { unload } from '../../rocket/trigger';
import { KEY } from '../../types';
import type { Room } from '../../room';
import type { Player } from '../shared';

/** The keys he keeps in his bunker: he stays in it, and loads and fires his rockets. */
const BUNKER_KEYS = KEY.FIRE | KEY.SPECIAL;

/** Thrown off his bunker seat (OFF_SEAT), he walks back to it: no jump, dash nor sprint. */
const WALK_KEYS = KEY.FORWARD | KEY.BACK | KEY.LEFT | KEY.RIGHT;

/** The keys that would let him run his mark down: never his in the arena. */
const FAST_KEYS = KEY.SPRINT | KEY.DASH | KEY.JUMP | KEY.CROUCH;

/** How much quicker than a man he is at his charge's full speed (ACCEL's share). */
const SURGE = 3;

const throneOf = (room: Room, p: Player): Throne | undefined => {
  const throne = room.ctf.boss;
  return throne?.boss === p.info.id ? throne : undefined;
};

/** Whether `throne`'s act holds him still. */
const held = (throne: Throne): boolean =>
  throne.act === ACT.WINDUP ||
  throne.act === ACT.AIM ||
  throne.act === ACT.HEAVY ||
  throne.act === ACT.KNEEL ||
  throne.act === ACT.BROKEN ||
  throne.act === ACT.RISE;

/** Whether nothing makes him stagger now: in every act but his plain play and his rest. */
const braced = (throne: Throne): boolean => held(throne) || throne.act === ACT.CHARGE;

/** The keys the Dictator's bot asked for, as his phase and his act let him play them. */
export const bossKeys = (room: Room, p: Player, keys: number): number => {
  const throne = throneOf(room, p);
  if (!throne) {
    return keys;
  }
  const q = p.state;
  if (braced(throne) && !q.lock) {
    [q.stun, q.daze, q.slow, q.zap, q.bump, q.swing, q.charge] = [0, 0, 0, false, false, 0, 0];
    unload(q);
  }
  // On his throne he watches; in the air his flight moves him (flight.ts).
  if (throne.phase === PHASE.THRONE || throne.phase === PHASE.STORM || held(throne)) {
    return 0;
  }
  if (throne.act === ACT.CHARGE) {
    return KEY.FORWARD;
  }
  if (throne.phase === PHASE.SABER) {
    return throne.act === ACT.REST ? keys & WALK_KEYS : keys & ~FAST_KEYS;
  }
  // In his bunker he stays and fires, and walks back to his seat when thrown off it.
  const [x, , z] = lairOf(room.mapName, room.world.def).bunker;
  const off = Math.hypot(q.x - x, q.z - z) > OFF_SEAT;
  return keys & ((throne.act === ACT.REST ? 0 : BUNKER_KEYS) | (off ? WALK_KEYS : 0));
};

/** The look his act holds: a told blow's aim, or as he fell; undefined when his bot turns him. */
export const bossLook = (
  room: Room,
  p: Player,
): { yaw: number; pitch: number } | undefined => {
  const throne = throneOf(room, p);
  if (!throne || !braced(throne)) {
    return undefined;
  }
  const aimed =
    throne.act === ACT.WINDUP ||
    throne.act === ACT.AIM ||
    throne.act === ACT.HEAVY ||
    throne.act === ACT.CHARGE;
  return { yaw: aimed ? throne.aim : p.state.yaw, pitch: 0 };
};

/** The Dictator's kit: his own pace by his act, no sprint, and no rack serves him. */
export const bossKit = (kit: Kit, throne: Throne): Kit => {
  const charge = throne.act === ACT.CHARGE;
  const slow = throne.phase === PHASE.SABER && throne.act === ACT.REST;
  const run = charge ? CHARGE_PACE : slow ? REST_PACE : PACE;
  return { ...kit, run, sprint: run, accel: charge ? SURGE : kit.accel, racks: false };
};
