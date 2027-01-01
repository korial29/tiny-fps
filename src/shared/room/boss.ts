// A boss's fight in the room (boss/), the Dictator's, the Jarl's, the Dreadnought's or Kazehime's: the bots in and out, where he stands and what he holds in
// each phase, his health taken from his own bars, and his guards lying where they fell. Throne
// (boss/match.ts) keeps the state; this moves the bodies by it. What he does in each phase is in
// room/boss/: the Dictator's acts (saber.ts, storm.ts, shell.ts), the Jarl's (jarl/), the Dreadnought's (dread/), Kazehime's (kaze/), his flight, his execution, and the keys his
// acts leave his bot, whose choices are bot/boss/'s.
import { DOWN_TICKS } from '../constants/guns';
import { GLORY_HP } from '../constants/health';
import { STUMBLE_TICKS } from '../constants/movement';
import { lairOf } from '../boss';
import { FLOAT, RISE_SHOCK, SHOCK_PUSH, SHOCK_R } from '../boss/acts';
import { ACT, ATTACKERS, DICTATOR, PHASE } from '../boss/data';
import { plateOf, through } from '../boss/dread/armour';
import { DREAD_BRUNT } from '../boss/dread/data';
import { struck } from '../boss/hunt';
import { BRUNT, GRAB } from '../boss/jarl/data';
import { AIR, HEIGHT, KAZE_BRUNT, SHRINE } from '../boss/kaze/data';
import { BOSSES } from '../boss/kinds';
import type { Throne } from '../boss/match';
import { toward, turn } from '../bot/geometry';
import { GUARD_INFO } from '../halberd/guard';
import { norm } from '../physics/maths';
import { spawn } from '../physics/state';
import { rankFrom } from '../rank/ladder';
import { FALL } from '../types';
import type { Conn, PlayerState } from '../types';
import type { Room } from '../room';
import { apart, throwOff } from './boss/body';
import { captain } from './boss/captain';
import { dreadnought } from './boss/dread';
import { rain } from './boss/dread/blows';
import { gliding } from './boss/flight';
import { jarl } from './boss/jarl';
import { kazehime } from './boss/kaze';
import { broken } from './boss/kaze/shrines';
import { post, refresh } from './boss/guards';
import { saber } from './boss/saber';
import { shell } from './boss/shell';
import { fall, storm } from './boss/storm';
import { hangsBack } from './caves/ward';
import { FREE, NO_ACK, byHand } from './shared';
import type { Player } from './shared';

/** Every weapon out of his hands, as at a down: the throne's empty hands. */
const UNARMED: Partial<PlayerState> = {
  ammo: -1,
  mag: 0,
  blade: false,
  wield: false,
  rail: -1,
  cap: 0,
  rifle: -1,
  clip: 0,
  nades: 0,
  flak: -1,
  shells: 0,
  rockets: -1,
  tubes: 0,
  rocketed: false,
  swing: 0,
  side: -1,
  sideMag: 0,
  reload: 0,
  charge: 0,
};

/**
 * What he holds in each phase, nothing else: no weapon on his throne, the katana alone in the arena
 * (the user's saber), his hands alone in the storm and in his shell. One weapon is the one in hand (gun.ts step()), whatever his bot asks for.
 */
const ARMS: Record<number, Partial<PlayerState>> = {
  [PHASE.THRONE]: UNARMED,
  [PHASE.SABER]: { ...UNARMED, blade: true, wield: true },
  [PHASE.STORM]: UNARMED,
  [PHASE.SHELL]: UNARMED,
  // The Jarl's axe and claws are his acts' alone: no weapon of the racks.
  [PHASE.HUNT]: UNARMED,
  [PHASE.RAGE]: UNARMED,
  // Nor the Dreadnought's gun, missiles and laser.
  [PHASE.FORTRESS]: UNARMED,
  [PHASE.CORE]: UNARMED,
  // Nor Kazehime's fans: the blades of wind are her acts' alone.
  [PHASE.SUMMONING]: UNARMED,
  [PHASE.EYE]: UNARMED,
};

/** One bot in on `side`, its name and picks given; the player it made. */
const recruit = (
  room: Room,
  name: string,
  picked: Record<string, unknown>,
  side: number,
): Player | null | undefined => {
  // What the room sends a bot is of no use: it reads the room itself.
  const conn: Conn = { send: () => undefined };
  room.peers.set(conn, null);
  room.join(conn, name, picked, true, side);
  return room.peers.get(conn);
};

/** Whether Kazehime's wave is her priests and her shrines now, not the guards she sends first. */
const raises = (throne: Throne): boolean => throne.kind === 'kazehime' && !throne.waving();

/** What the `k`-th of a wave's bodies is called: a guard, or Kazehime's priests, then their shrines. */
const nameOf = (throne: Throne, k: number): string =>
  !raises(throne) ? 'Guard' : k < SHRINE.n ? 'Priest' : 'Shrine';

/**
 * The bot `p`, just in, as one of the Dictator's guards (the user, 2026-12-31): where it stands, with the halberd alone and his
 * health in place of what its class and its rank gave it. `chief`: he is theirs (the user, 2026-12-31).
 */
const enrol = (room: Room, p: Player, chief: boolean): void => {
  Object.assign(p.info, GUARD_INFO, chief && { chief });
  const { id, x, y, z, yaw } = p.state;
  p.state = { ...spawn(id, room.world, id, DICTATOR, room.kit(p)), x, y, z, yaw };
};

/** Player `p` out of the room, as a bot that leaves. */
const out = (room: Room, p: Player): void => {
  room.peers.delete(p.conn);
  room.ctf.leave(p.info.id);
  room.freed.add(p.info.id);
  room.minds.delete(p.info.id);
};

/**
 * The bots in and out for a boss's fight (Room.fill() in this mode): red's bots beside the
 * people as survival's allies (Room.allies()), up to his Boss.reds, the boss, then the guards his wave still owes,
 * within rules.maxPlayers. With nobody in, every bot leaves. A guard takes the lead human's rank. No guard is ever missing
 * (the user, 2026-12-31): red's bots leave their places to a wave the room is short for, and where the people alone fill
 * it, the men still owed come in as the others fall, in their places, their chief the last.
 */
export const levy = (room: Room): void => {
  const throne = room.ctf.boss;
  if (!throne) {
    return;
  }
  const him = BOSSES[throne.kind];
  // No man of these waves is ever missing; Kazehime's priests fit beside her four reds.
  const all = throne.kind === 'dictator' || throne.waving();
  for (;;) {
    const players = room.players();
    const bots = players.filter(p => p.bot);
    const mine = bots.filter(p => p.info.team === ATTACKERS);
    const places = all
      ? room.rules.maxPlayers - room.size - 1 - throne.guards.length - throne.owed
      : Infinity;
    const allies = Math.max(0, Math.min(room.allies(room.size), him.reds - room.size, places));
    const full = players.length >= room.rules.maxPlayers;
    const lead = players.find(p => !p.bot);
    // A blue bot who is neither the Dictator nor a guard of this wave has no place here.
    const stray = bots.find(
      p =>
        p.info.team === DICTATOR && p.info.id !== throne.boss && !throne.guards.includes(p.info.id),
    );
    if (stray) {
      out(room, stray);
    } else if (!lead) {
      if (!bots.length) {
        return;
      }
      bots.forEach(p => out(room, p));
    } else if (mine.length > allies) {
      out(room, mine.at(-1)!);
    } else if (!full && !bots.some(p => p.info.team === DICTATOR && p.info.id === throne.boss)) {
      const p = recruit(room, him.name, { role: him.role }, DICTATOR);
      if (!p) {
        return;
      }
      throne.appoint([{ id: p.info.id, team: DICTATOR, bot: true, since: p.since }]);
    } else if (full && throne.owed && all) {
      const fallen = bots.find(p => p.state.down && throne.guards.includes(p.info.id));
      if (!fallen) {
        return;
      }
      out(room, fallen);
      throne.buriedGuard(fallen.info.id);
    } else if (!full && throne.owed) {
      const k = throne.guards.length;
      const role = throne.guardRole(k);
      const rank = rankFrom(lead.info.rank ?? 1);
      const p = recruit(room, nameOf(throne, k), { role, rank }, DICTATOR);
      if (!p) {
        return;
      }
      if (throne.kind === 'dictator') {
        enrol(room, p, throne.leads());
      }
      throne.enlisted(p.info.id);
      if (throne.waving()) {
        post(room, p, k);
      }
      if (raises(throne) && k >= SHRINE.n) {
        // A shrine's body plays nothing and never steps (kaze/shrines.ts holds it).
        room.minds.set(p.info.id, () => null);
      }
    } else if (!full && mine.length < allies) {
      room.enlist(players, ATTACKERS);
    } else {
      return;
    }
  }
};

/** What he holds in this phase, in his hands now. */
const arm = (throne: Throne, p: Player): void => {
  Object.assign(p.state, ARMS[throne.phase]);
  throne.armed = throne.phase;
};

/** Puts the boss where his phase wants him, still, facing its way, with its weapon alone. */
const seat = (room: Room, throne: Throne, p: Player): void => {
  const lair = lairOf(room.mapName, room.world.def, throne.kind);
  // In his shell he floats over the arena's floor; stunned on his last bar he is down on it.
  const floats = throne.phase === PHASE.SHELL && throne.act !== ACT.BROKEN;
  // Kazehime is over her altar from the start.
  const hangs = throne.kind === 'kazehime' && throne.air;
  const [x, y, z, yaw] = throne.phase === PHASE.THRONE ? lair.throne : lair.arena;
  Object.assign(p.state, {
    x: Math.fround(x),
    y: Math.fround(y + (floats ? FLOAT : hangs ? HEIGHT.altar : 0)),
    z: Math.fround(z),
    yaw: Math.fround(norm(yaw)),
    vx: 0,
    vy: 0,
    vz: 0,
  });
  arm(throne, p);
  [throne.seated, throne.leapt] = [true, undefined];
  throne.air = floats || hangs || (throne.air && throne.phase === PHASE.STORM);
  room.ctf.place(p.info.id, p.state);
};

/** His way to his next place; and the end of a RISE: the shock that throws back whoever stands near. */
const rising = (throne: Throne, p: Player, reds: readonly Player[]): void => {
  if (gliding(throne) && !throne.leapt && throne.t > RISE_SHOCK) {
    throne.leapt = [p.state.x, p.state.y, p.state.z];
    throne.air = true;
  }
  if (throne.act === ACT.RISE && throne.t === RISE_SHOCK) {
    reds
      .filter(r => apart(p.state, r.state) <= SHOCK_R && Math.abs(r.state.y - p.state.y) < SHOCK_R)
      .forEach(r => {
        throwOff(p, r, STUMBLE_TICKS, SHOCK_PUSH);
      });
  }
};

/** One tick of what he does, then his body as his act wants it: weak while stunned, whole else. */
const play = (room: Room, throne: Throne, p: Player, players: readonly Player[]): void => {
  const reds = players.filter(r => r.info.team === ATTACKERS);
  const q = p.state;
  const other = q.lock ? players.find(r => r.info.id === q.foe) : undefined;
  // A glory kill of him runs: an execution (`exec`), or a xeno's bite, which has none.
  const taken = !!q.lock && (!!q.exec || !!(other && room.kit(other).xeno));
  const ended = throne.tick(taken);
  // What is told on the floor falls whatever he does by then.
  (throne.kind === 'dreadnought' ? rain : fall)(room, throne, p, reds);
  if (throne.fallen) {
    // Nobody took him on his last bar: he dies of it.
    if (!q.down) {
      room.harm(p, Infinity);
    }
    // He lies there till the match ends: his count never brings him back.
    q.down = Math.max(q.down, 2);
    return;
  }
  // An execution takes the katana out of his hand (gun/melee.ts): cut short, he has it back.
  if (throne.armed !== throne.phase || (!q.lock && !!q.wield !== !!ARMS[throne.phase].wield)) {
    arm(throne, p);
  }
  rising(throne, p, reds);
  if (throne.phase === PHASE.SABER) {
    saber(room, throne, p, reds, ended);
  } else if (throne.phase === PHASE.STORM) {
    storm(room, throne, p, reds, ended);
  } else if (throne.phase === PHASE.SHELL) {
    shell(room, throne, p, reds, ended);
  } else if (throne.kind === 'jarl') {
    jarl(room, throne, p, reds, ended);
  } else if (throne.kind === 'dreadnought') {
    dreadnought(room, throne, p, reds, ended);
  } else if (throne.kind === 'kazehime') {
    kazehime(room, throne, p, reds, ended);
  }
  // A knee or a stun ends the saber lock he was in; an execution holds him to its end.
  if (q.lock && !taken && (throne.act === ACT.KNEEL || throne.act === ACT.BROKEN)) {
    [q, ...(other?.state.foe === p.info.id ? [other.state] : [])].forEach(b =>
      Object.assign(b, FREE),
    );
  }
  q.hp = throne.act === ACT.BROKEN ? GLORY_HP : room.kit(p).hp;
};

/**
 * Whether the fight waits for a first person in play: the room stands still meanwhile (Room.held), a
 * boss who starts in his arena seated there. A page joins before it loads its scene, and sends its first
 * input once it plays (Player.ack): the user's first fight had begun under his loading screen
 * (2026-12-25). Throne.wait ticks at most, so that nobody holds a room.
 */
export const awaits = (room: Room, players: readonly Player[]): boolean => {
  const throne = room.ctf.boss;
  if (!throne?.wait || !throne.seated) {
    return false;
  }
  if (players.some(p => !p.bot && p.ack !== NO_ACK)) {
    throne.wait = 0;
    return false;
  }
  throne.wait--;
  return true;
};

/**
 * One tick of the fight, before the match's (Ctf.tick): his guards lie where they fell, the next
 * wave comes when one is beaten (the beaten one leaves), and the Dictator goes where his phase puts
 * him. Nothing outside this mode, nor once the match is over.
 */
export const reign = (room: Room, players: readonly Player[]): void => {
  const throne = room.ctf.boss;
  if (!throne || room.ctf.over) {
    return;
  }
  const guards = new Set(throne.guards);
  for (const p of players) {
    // A guard down stays down: he never comes back (the user, 2026-12-19).
    if (guards.has(p.info.id) && p.state.down) {
      p.state.down = DOWN_TICKS;
    }
  }
  const up = (id: number) => players.some(p => p.info.id === id && !p.state.down);
  const waved = throne.waving();
  const beaten = throne.march(up);
  if (waved && !throne.waving()) {
    refresh(room);
  }
  if (beaten.length || throne.owed) {
    players.filter(p => beaten.includes(p.info.id)).forEach(p => out(room, p));
    const before = room.players().length;
    room.fill();
    if (beaten.length || room.players().length !== before) {
      room.roster();
    }
  }
  throne.left = raises(throne)
    ? throne.kaze.shrines.filter(s => s.id >= 0).length
    : room.players().filter(p => throne.guards.includes(p.info.id) && !p.state.down).length;
  const boss = room.players().find(p => p.info.id === throne.boss);
  if (!boss) {
    return;
  }
  // The Jarl's own body for the hits (survival/crawler/body.ts).
  boss.state.giant = throne.kind === 'jarl' || undefined;
  // The Dreadnought's, for the bodies too (physics/crowd.ts).
  boss.state.dread = throne.kind === 'dreadnought' || undefined;
  boss.state.kaze = throne.kind === 'kazehime' || undefined;
  if (!throne.seated) {
    seat(room, throne, boss);
  }
  captain(room, throne, room.players());
  play(room, throne, boss, room.players());
};

/**
 * Whether player `id` is no target for the bots: the Dictator on his throne, out of the fight
 * (the user, 2026-12-19); another boss while the guards he sent fight; the guards' chief while his men are up, whom nothing hurts; Kazehime behind her shrines, and a shrine whose priest is up.
 */
export const aloof = (room: Room, id: number): boolean => {
  const throne = room.ctf.boss;
  return (
    !!throne &&
    ((throne.boss === id &&
      (throne.phase === PHASE.THRONE || throne.waving() || throne.sealed())) ||
      throne.kaze.shrines.some(s => s.id === id && s.priest >= 0) ||
      room.players().some(p => p.info.id === id && hangsBack(room, p)))
  );
};

/**
 * What a hit of `hp` that kills any man outright (Infinity: a full-drawn arrow, a harpoon, a car's
 * charge) takes from the Jarl, BRUNT, the Dreadnought, DREAD_BRUNT, or Kazehime, KAZE_BRUNT; every other hit and body, `hp` itself.
 */
export const brunt = (room: Room, foe: Player, hp: number): number => {
  const throne = room.ctf.boss;
  if (hp !== Infinity || !throne || throne.boss !== foe.info.id || throne.slain()) {
    return hp;
  }
  return throne.kind === 'jarl'
    ? BRUNT
    : throne.kind === 'dreadnought'
      ? DREAD_BRUNT
      : throne.kind === 'kazehime'
        ? KAZE_BRUNT
        : hp;
};

/**
 * The bearing from `foe`'s axis that a hit `fell` (felled()) of `by` came from: his own, but a shot's when
 * it did not come from him, a blast by its burst, an arrow by its fall (32 ways, STEP a way).
 */
const STEP = Math.PI / 16;
const sideOf = (foe: Player, by: Player, fell: number): number => {
  const [p, q] = [foe.state, by.state];
  const his = toward(p.x, p.z, q.x, q.z);
  const shot = norm((fell & 31) * STEP + Math.PI);
  return fell >> 5 !== FALL.SHOT || Math.abs(turn(his, shot)) <= STEP ? his : shot;
};

/** What the Dreadnought's plates let through of `lost` points from `by`; the hit told for its sparks (DreadState.hit). */
const plated = (throne: Throne, foe: Player, lost: number, by: Player, fell: number): number => {
  if (
    throne.kind !== 'dreadnought' ||
    !(lost > 0) ||
    !Number.isFinite(lost) ||
    throne.untouchable()
  ) {
    return lost;
  }
  const yaw = sideOf(foe, by, fell);
  const plate = plateOf(throne, foe.state.yaw, yaw);
  const n = ((throne.dread.hit?.n ?? 0) + 1) & 255;
  throne.dread.hit = { n, by: by.info.id, plate, yaw };
  return lost * through(plate);
};

/** Whether red `q` strikes Kazehime from the air, up an updraft (boss/kaze/data.ts AIR). */
const airy = (room: Room, throne: Throne, q: PlayerState): boolean =>
  throne.phase === PHASE.EYE &&
  !q.ground &&
  q.y >= lairOf(room.mapName, room.world.def, throne.kind).arena[1] + AIR.over;

/** The others strike the Jarl while he holds a red: GRAB.free points, and he lets go, on his knee. */
const pry = (throne: Throne, by: number, lost: number): void => {
  const r = throne.jarl;
  if (r.held && r.held.id !== by && (r.pried += lost) >= GRAB.free) {
    throne.kneel();
  }
};

/**
 * The damage `lost` (after his armour) that player `foe` takes from his health: all of it, but the
 * Dictator's goes to his bar (Throne.hurt()), his body's health left to his act until he is dead. What
 * no red dealt him (a fall, a fire) is nothing; a death that skips health (Infinity: a fall into the
 * void, lava) puts him back where his phase wants him instead. `by` who dealt it, `fell` the way it went (felled()).
 */
export const bossBlow = (room: Room, foe: Player, lost: number, by?: Player, fell = 0): number => {
  const throne = room.ctf.boss;
  const shrine = throne?.kaze.shrines.find(s => s.id === foe.info.id);
  if (shrine) {
    broken(shrine, lost, by);
    return 0;
  }
  if (!throne || throne.boss !== foe.info.id || throne.slain()) {
    return lost;
  }
  if (by && by !== foe) {
    lost = plated(throne, foe, brunt(room, foe, lost), by, fell);
  }
  if (!Number.isFinite(lost)) {
    throne.seated = false;
  } else if (by && by !== foe && lost > 0) {
    struck(throne.hunt, by.info.id, lost, throne.now);
    const [p, q] = [foe.state, by.state];
    const aired = airy(room, throne, q);
    throne.kaze.aired = aired;
    lost *= aired ? AIR.hurt : 1;
    throne.hurt(lost, byHand(by), toward(p.x, p.z, q.x, q.z), room.ticks);
    pry(throne, by.info.id, lost);
  }
  return 0;
};

/** Whether a blow of `by` on `foe` lands: the Dictator's leave a red time between two (Throne.lands()). */
export const bossLands = (room: Room, by: Player | undefined, foe: Player, hp: number): boolean => {
  const throne = room.ctf.boss;
  return (
    !throne ||
    !by ||
    by.info.id !== throne.boss ||
    foe === by ||
    foe.state.down > 0 ||
    hp <= 0 ||
    throne.lands(foe.info.id)
  );
};

/** Player `p` was put back at a spawn (EV.RESPAWN): the Dictator goes back where his phase wants him. */
export const reseat = (room: Room, p: Player): void => {
  if (room.ctf.boss?.boss === p.info.id) {
    room.ctf.boss.seated = false;
  }
};
