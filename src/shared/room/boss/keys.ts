// What a boss's bot may play in each act: the keys left to it, the look his blows hold, and
// his body's own pace. The acts themselves are the room's (saber.ts, storm.ts, shell.ts, jarl/, dread/).
import { CHARGE_PACE, PACE, REST_PACE } from '../../boss/acts';
import { ACT, PHASE } from '../../boss/data';
import { DREAD_GIRTH, NEAR, RAM, WALK, WALK_CORE } from '../../boss/dread/data';
import { FLURRY, JARL_PACE } from '../../boss/jarl/data';
import type { Throne } from '../../boss/match';
import { keysFor } from '../../bot/geometry';
import type { Kit } from '../../kit';
import { norm } from '../../physics/maths';
import { unload } from '../../rocket/trigger';
import { KEY } from '../../types';
import type { Room } from '../../room';
import type { Player } from '../shared';
import { apart } from './body';

/** Out of breath he only walks. */
const WALK_KEYS = KEY.FORWARD | KEY.BACK | KEY.LEFT | KEY.RIGHT;

/** The keys that would let him run his mark down: never his in the arena. */
const FAST_KEYS = KEY.SPRINT | KEY.DASH | KEY.JUMP | KEY.CROUCH;

/** How much quicker than a man he is at his charge's full speed (ACCEL's share). */
const SURGE = 3;

const throneOf = (room: Room, p: Player): Throne | undefined => {
  const throne = room.ctf.boss;
  return throne?.boss === p.info.id ? throne : undefined;
};

/** The Jarl's acts on his feet, his look turned by his bot; in every other he is held, but for his flurry's run. */
const LOOSE: ReadonlySet<number> = new Set([ACT.FIGHT, ACT.REST, ACT.BARE]);

/** Whether `throne`'s act holds him still. */
const held = (throne: Throne): boolean =>
  throne.kind === 'dreadnought' ||
  // Her flight moves her (kaze/flight.ts); on the floor she lies or kneels.
  throne.kind === 'kazehime' ||
  (throne.kind === 'jarl' && !LOOSE.has(throne.act) && throne.act !== ACT.FLURRY) ||
  throne.act === ACT.WINDUP ||
  throne.act === ACT.AIM ||
  throne.act === ACT.HEAVY ||
  throne.act === ACT.KNEEL ||
  throne.act === ACT.BROKEN ||
  throne.act === ACT.RISE;

/** Whether nothing makes him stagger now: in every act but his plain play and his rest. */
const braced = (throne: Throne): boolean =>
  held(throne) || throne.act === ACT.CHARGE || throne.act === ACT.FLURRY;

/** The Jarl's: he walks, no more; in his flurry straight on, but for a red right before him. */
const jarlKeys = (room: Room, throne: Throne, p: Player, keys: number): number => {
  if (held(throne)) {
    return 0;
  }
  if (throne.act !== ACT.FLURRY) {
    return keys & WALK_KEYS;
  }
  const foe = room.players().find(o => o.info.id === throne.foe);
  return foe && apart(p.state, foe.state) < FLURRY.near ? 0 : KEY.FORWARD;
};

/** The way the walk keys of `keys` go from the look `yaw`; undefined for none. */
const wayOf = (keys: number, yaw: number): number | undefined => {
  const ahead = +!!(keys & KEY.FORWARD) - +!!(keys & KEY.BACK);
  const left = +!!(keys & KEY.LEFT) - +!!(keys & KEY.RIGHT);
  return ahead || left ? norm(yaw + Math.atan2(left, ahead)) : undefined;
};

/** The Dreadnought's: between its attacks it walks the way its bot would from its look `yaw`, its own look on its mark; straight on in its charge. */
const dreadKeys = (room: Room, throne: Throne, p: Player, keys: number, yaw: number): number => {
  if (throne.act === ACT.RAM) {
    return KEY.FORWARD;
  }
  const foe = room.players().find(o => o.info.id === throne.foe);
  if ((throne.act !== ACT.FIGHT && throne.act !== ACT.REST) || !foe || p.state.lock) {
    return 0;
  }
  const way = apart(p.state, foe.state) > NEAR ? wayOf(keys, yaw) : undefined;
  return way === undefined ? 0 : keysFor(throne.aim, way);
};

/** The keys the boss's bot asked for from its look `yaw`, as his phase and his act let him play them. */
export const bossKeys = (room: Room, p: Player, keys: number, yaw = p.state.yaw): number => {
  const throne = throneOf(room, p);
  if (!throne) {
    return keys;
  }
  const q = p.state;
  if (throne.kind === 'dreadnought' && q.stun && !q.lock) {
    // Nothing throws nor lifts it.
    [q.vx, q.vy, q.vz] = [0, Math.min(0, q.vy), 0];
  }
  if (braced(throne) && !q.lock) {
    [q.stun, q.daze, q.slow, q.zap, q.bump, q.swing, q.charge] = [0, 0, 0, false, false, 0, 0];
    unload(q);
  }
  if (throne.kind === 'jarl') {
    return jarlKeys(room, throne, p, keys);
  }
  if (throne.kind === 'dreadnought') {
    return dreadKeys(room, throne, p, keys, yaw);
  }
  // On his throne he watches; in the air and in his shell his flight moves him (flight.ts).
  if (throne.phase !== PHASE.SABER || held(throne)) {
    return 0;
  }
  if (throne.act === ACT.CHARGE) {
    return KEY.FORWARD;
  }
  return throne.act === ACT.REST ? keys & WALK_KEYS : keys & ~FAST_KEYS;
};

/** The look his act holds: a told blow's aim, or as he fell; undefined when his bot turns him. */
export const bossLook = (room: Room, p: Player): { yaw: number; pitch: number } | undefined => {
  const throne = throneOf(room, p);
  if (!throne || !braced(throne)) {
    return undefined;
  }
  if (throne.kind === 'jarl') {
    const lost = [ACT.KNEEL, ACT.BROKEN, ACT.ROAR].some(a => a === throne.act) || throne.waving();
    return { yaw: lost ? p.state.yaw : throne.aim, pitch: 0 };
  }
  if (throne.kind === 'dreadnought') {
    return { yaw: p.state.lock ? p.state.yaw : throne.aim, pitch: 0 };
  }
  const aimed =
    throne.act === ACT.WINDUP ||
    throne.act === ACT.AIM ||
    throne.act === ACT.HEAVY ||
    throne.act === ACT.CHARGE;
  return { yaw: aimed ? throne.aim : p.state.yaw, pitch: 0 };
};

/**
 * The boss's kit: his own pace by his act, no sprint, and no rack serves him. The Dictator, of the marine's class, keeps his
 * katana (docs/BOSS.md): no sabre, no shield before his shots.
 */
export const bossKit = (own: Kit, throne: Throne): Kit => {
  const kit = own.sabre ? { ...own, sabre: false, parry: 0 } : own;
  if (throne.kind === 'jarl') {
    const { act } = throne;
    const pace = act === ACT.REST ? REST_PACE : act === ACT.FLURRY ? FLURRY.pace : JARL_PACE;
    return { ...kit, run: pace, sprint: pace, racks: false };
  }
  if (throne.kind === 'dreadnought') {
    const rams = throne.act === ACT.RAM;
    const pace = rams ? RAM.pace : throne.phase === PHASE.CORE ? WALK_CORE : WALK;
    const accel = rams ? SURGE : kit.accel;
    return { ...kit, run: pace, sprint: pace, accel, girth: DREAD_GIRTH, racks: false };
  }
  const charge = throne.act === ACT.CHARGE;
  const slow = throne.phase === PHASE.SABER && throne.act === ACT.REST;
  const run = charge ? CHARGE_PACE : slow ? REST_PACE : PACE;
  return { ...kit, run, sprint: run, accel: charge ? SURGE : kit.accel, racks: false };
};
