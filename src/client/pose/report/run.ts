// Plays a move (moves.ts) for a class in the yard (yard.ts) and checks each frame: the real
// physics (move()) at its tick, the real runner (animate() and stance(), as another player is
// drawn) at the frame's fixed dt, then the joint limits (limits.ts) and the contacts (contacts.ts)
// of the pose drawn. Needs the classes' and the weapons' chunks in (load() below).
import { TICK_HZ } from '../../../shared/constants/core';
import { FLAK_MAX } from '../../../shared/flak/constants';
import { CHARGE_TICKS, RAIL_MAX, RIFLE_CLIP, RIFLE_MAX } from '../../../shared/constants/guns';
import { KITS, ROLE } from '../../../shared/kit';
import { move as step, spawn } from '../../../shared/physics';
import { floored } from '../../../shared/physics/state';
import { onWire } from '../../../shared/protocol/input';
import { ROCKET_MAX, ROCKET_TUBES } from '../../../shared/rocket/constants';
import { MODE } from '../../../shared/types';
import type { BossState, Choice, PlayerState } from '../../../shared/types';
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import { stand } from '../../../shared/assault';
import { norm } from '../../../shared/physics/maths';
import { coldGun, man, sit } from '../../../shared/assault/gun';
import type { AssaultDef } from '../../../shared/assault/types';
import { mounted } from '../../assault/gun/rider';
import { loadCavesKit } from '../../caves/kit';
import { loadClasses } from '../../classes/kit';
import { setParts } from '../../guards/stage';
import { loadGlory } from '../../glory/kit';
import { kindOf } from '../../gun/kinds';
import { swapOf } from '../../gun/reload';
import { animate } from '../../soldier/animate';
import { setLanding } from '../../gait/deck';
import { createRunner } from '../../soldier/runner';
import { stance } from '../../soldier/stance';
import type { Runner } from '../../soldier/types';
import { loadBrood } from '../../survival/kit';
import { loadWeapons } from '../../weapons/kit';
import { block } from '../../katana/stop';
import { fend } from '../../katana/ward/state';
import type { Solved } from './angles';
import { contacts } from './contacts';
import type { Context } from './contacts';
import { HUMAN, XENO } from './data';
import type { Limits } from './data';
import { anatomy } from './limits';
import type { Violation } from './limits';
import { KILLER, biter, executioner } from './execution';
import { gloried } from './glory';
import { force } from '../../glory/moves';
import { MOVES } from './moves';
import { bare } from '../../gladius/motion/bare';
import { borne } from '../../gladius/motion/pose';
import { boutOn, createBout, shielded } from '../../gladius/motion/state';
import type { Bout } from '../../gladius/motion/state';
import { clashes } from './gladius';
import { yard } from './yard';
import { KIND } from '../../../shared/survival/crawler/data';
import { castKin } from '../../survival/crawler/kin';
import { setBoss } from '../../survival/look';
import { setAct, setBursts, setPhase } from '../../dictator/state';
import { ACT, PHASE } from '../../../shared/boss/data';
import { DOWN_TICKS } from '../../../shared/constants/guns';
import { loadJarl } from '../../jarl/kit';
import { tellJarl } from '../../jarl/state';
import { loadDread } from '../../dread/kit';
import { tellDread } from '../../dread/state';
import { loadKaze } from '../../kaze/kit';
import { loft } from '../../kaze/state';
import { tellKaze } from '../../kaze/state';
import type { Vec3 } from '../../mesh';
import { DREAD_GIRTH } from '../../../shared/boss/dread/data';
import { divined, solvedKaze } from './goddess';
import { machined, solved } from './machine';
import { victim } from './jarl';
import { CROSSBOW_MAG, CROSSBOW_MAX } from '../../../shared/crossbow/constants';
import { marked } from '../../ninja/crossbow/marked';

/** The classes by the names the command line takes. */
export const ROLES: Record<string, number> = {
  marine: ROLE.MARINE,
  ninja: ROLE.NINJA,
  astronaut: ROLE.ASTRONAUT,
  xeno: ROLE.XENO,
  hunter: ROLE.HUNTER,
  // The conquest's boss: the marine's body in his robes (dictator/), his moves the marine's.
  dictator: ROLE.MARINE,
  // One of his guards (guards/), with his halberd, on his own moves alone.
  guard: ROLE.MARINE,
  // The Krigare capital's: his own body and bones (jarl/), on his own moves alone.
  jarl: ROLE.MARINE,
  // The Terran capital's: a machine on joints of its own (dread/, machine.ts), on its own moves alone.
  dread: ROLE.MARINE,
  // The Hyoko capital's: joints of her own (kaze/, goddess.ts), on her own moves alone.
  kaze: ROLE.MARINE,
};

/** The weapons a run can hold, as the state's flags put them in hand; `kit` keeps the class's own. */
export const WEAPONS: Record<string, Partial<PlayerState>> = {
  kit: {},
  none: { ammo: -1, blade: false, wield: false },
  fists: { ammo: -1, blade: false, wield: false, fists: true },
  pistol: { ammo: 30, mag: 15, wield: false },
  // The Hunter's own pistol (gun/hunter-pistol), held in his one hand.
  sidearm: { ammo: 30, mag: 15, wield: false, sided: true },
  katana: { blade: true, wield: true },
  rail: { railed: true, rail: RAIL_MAX, cap: 60, wield: false },
  rifle: { rifled: true, rifle: RIFLE_MAX, clip: RIFLE_CLIP, wield: false },
  flak: { flaked: true, flak: FLAK_MAX, shells: 2, wield: false },
  rocket: { rocketed: true, rockets: ROCKET_MAX, tubes: ROCKET_TUBES, wield: false },
  // The ninja's repeating crossbow, its magazine in `rockets`, its bolts in `flak`: held as the laser rifle.
  crossbow: { rocketed: true, rockets: CROSSBOW_MAG, flak: CROSSBOW_MAX, wield: false },
  // The ninja's yumi, an arrow on the string: held low, and drawn full (the physics keeps the charge).
  bow: { ammo: 12, mag: 1, charge: 0, blade: false, wield: false, fists: false },
  drawn: { ammo: 12, mag: 1, charge: CHARGE_TICKS, blade: false, wield: false, fists: false },
};

export interface Options {
  role: string;
  move: string;
  /** Frames to check; the move's own length when absent. */
  frames?: number;
  fps?: number;
  /** 0 the man, 1 the woman (BUILD). */
  build?: number;
  weapon?: string;
  /** Also the elbows' and the knees' bend off their parent's frame (measure()'s `twist`). */
  twist?: boolean;
  /** In the plain guard, not the class's combat-ready stance: what the body's proportions are measured on. */
  plain?: boolean;
}

/** A frame checked: its index, the mode the physics had it in, and what is out of range. */
export interface Checked {
  i: number;
  mode: number;
  out: Violation[];
}

/** Puts the classes', the weapons' and survival's code in (lazy chunks in the game), once. */
export const load = async () => {
  await loadClasses();
  await loadWeapons();
  await loadBrood();
  await loadGlory();
  await loadJarl();
  await loadDread();
  await loadKaze();
  await loadCavesKit();
};

/** The modes whose hands or feet are on a wall or a ledge: no floor is checked under them. */
const WALLED: number[] = [
  MODE.HANG,
  MODE.CLIMB,
  MODE.WALLRUN,
  MODE.VAULT,
  MODE.CLING,
  MODE.TOW,
  MODE.DANGLE,
];

/** The first top under (x, from, z) within `far`, or -Infinity. */
const top = (x: number, from: number, z: number, far: number): number => {
  const d = ray(yard, [x, from, z], [0, -1, 0], far);
  return d > 0 && d < far ? from - d : -Infinity;
};

/**
 * The floor the player stands on (contacts.ts's Context.floor): the top under his feet, and only
 * where a point is over that same top, so a limb on a wall, a ledge or a hurdle beside him is not
 * read as sunk into a floor. None while a hand or a foot is on a wall (WALLED).
 */
const support = (p: PlayerState): Context['floor'] => {
  if (WALLED.includes(p.mode)) {
    return undefined;
  }
  const h = top(p.x, p.y + 0.3, p.z, 3);
  return (x, z) => (Math.abs(top(x, h + 0.3, z, 0.6) - h) < 0.05 ? h : -Infinity);
};

/** What the runner holds that the contacts check: the long gun on its fore-end (stance.ts's carried()). */
const holding = (as: PlayerState, r: Runner, role: number): Context => {
  const p = marked(as, role === ROLE.NINJA);
  const long =
    (p.railed && role !== ROLE.NINJA) ||
    // The Hunter's is his wrist laser, his hands empty.
    (p.flaked && role !== ROLE.HUNTER) ||
    p.rocketed ||
    (p.rifled && role !== ROLE.HUNTER && role !== ROLE.NINJA);
  // Bumped, the left hand lets go of the grip by design (gait/stagger.ts).
  const busy =
    !!p.down || floored(p) || p.mode == MODE.RIDE || !!p.wield || (!!p.bump && p.stun > 0);
  const held = long && !busy && r.stow < 0.01 && swapOf(p) < 0;
  const floor = support(p);
  return held ? { floor, fore: kindOf(p), gun: kindOf(p), crossbow: !!p.crossbow } : { floor };
};

/** What a frame of a played move gives its visitor: the player, his runner and the solved pose. */
export interface Frame {
  i: number;
  p: PlayerState;
  r: Runner;
  s: Solved;
  role: number;
  table: Limits;
  /** His sabre and his shield (Move.sabre). */
  bout?: Bout;
  /** The other one of an execution (Move.killer), as the runner sees him. */
  killer?: { p: PlayerState; r: Runner; s: Solved };
}

/** Plays the move, handing each frame to `visit` (the physics and the runner as in a match). */
export const replay = (
  { role: name, move: which, frames, fps = 60, build = 0, weapon = 'kit', plain }: Options,
  visit: (f: Frame) => void,
): void => {
  const role = ROLES[name];
  const m = MOVES[which];
  const gear = WEAPONS[weapon];
  if (role === undefined || !m || !gear) {
    throw new Error(`unknown ${role === undefined ? 'role' : m ? 'weapon' : 'move'}`);
  }
  const kit = KITS[role];
  // A barge's ride: the yard with that lane alone, which the runner reads his deck from.
  // A gunner's: the yard with his gun alone, which the runner reads its grips from.
  const landing = m.lane
    ? { barges: [m.lane] }
    : m.gunner && { barges: [], bunkers: [{ gun: m.gunner.seat }] };
  const world: World = landing
    ? { ...yard, def: { ...yard.def, assault: landing as unknown as AssaultDef } }
    : yard;
  const p = spawn(1, yard, 0, 0, kit);
  const [x, y, z] = m.at;
  Object.assign(p, gear, {
    x,
    y,
    z,
    yaw: m.yaw,
    vx: Math.fround(-Math.sin(m.yaw) * m.speed),
    vz: Math.fround(-Math.cos(m.yaw) * m.speed),
  });
  const gun = coldGun();
  if (m.gunner) {
    sit(p, m.gunner.seat, m.gunner.seat[3], 0);
  }
  const table = role === ROLE.XENO ? XENO : HUMAN;
  const book = new Map<number, Runner>();
  const looks = new Map<number, Choice>([[1, { role, body: build, tone: 0, hair: 0 }]]);
  const builds = new Map([[1, build]]);
  if (plain) {
    book.set(1, createRunner(p, undefined, build, looks.get(1), false, true));
  }
  const bout = m.sabre && createBout(1, false, !m.draws);
  const n = frames ?? Math.round(m.secs * fps);
  const dt = 1 / fps;
  let tick = 0;
  // The Dictator: the runner made the boss, in the move's phase of his fight (the saber's by default).
  castKin(name === 'guard' ? [{ id: 1, kind: KIND.GUARD }] : []);
  const boss = name === 'dictator';
  setBoss(boss ? 1 : undefined);
  setPhase(boss ? (m.boss ?? PHASE.SABER) : 0);
  force(m.glory && (m.act ?? 'kick'));
  const grabbed = m.jarl?.held;
  const other =
    grabbed !== undefined
      ? victim(p, m.jarl!, yard)
      : m.glory
        ? gloried(p, m.glory === 'killer', yard, m.blades, m.katana, m.on)
        : m.killer?.bites
          ? biter(p, m.killer.from, yard, m.dread && DREAD_GIRTH)
          : m.killer && executioner(p, m.killer.blade, m.killer.from, yard, m.dread && DREAD_GIRTH);
  if (other) {
    const by = m.killer?.bites
      ? ROLE.XENO
      : m.blades && m.glory === 'foe'
        ? ROLE.HUNTER
        : ROLE.MARINE;
    looks.set(KILLER, { role: grabbed ?? by, body: 0, tone: 0, hair: 0 });
    builds.set(KILLER, 0);
  }
  if (m.mate) {
    looks.set(m.mate.id, m.mate.look);
  }
  for (let i = 0; i < n; i++) {
    // The physics' ticks up to the frame's time; the events of all of them seen by the frame.
    let ev = 0;
    for (; tick < ((i + 1) * TICK_HZ) / fps - 1e-9; tick++) {
      const input = onWire({ keys: m.keys(tick), yaw: m.yaw, pitch: 0, seq: 0 });
      if (m.lane) {
        // Carried, as the room carries him: his look alone, the body on its slot at the next tick.
        [p.yaw, p.pitch] = [norm(input.yaw), input.pitch];
        stand(p, m.lane, 0, tick + 1);
      } else if (m.gunner) {
        // At his gun: his look aims it, his FIRE heats it, as the room steps him (room/gun.ts).
        const [dy, pitch] = m.gunner.aim(tick / TICK_HZ);
        man(p, { ...input, yaw: m.gunner.seat[3] + dy, pitch }, m.gunner.seat, gun, true);
      } else {
        step(p, input, yard, 0, [], kit);
      }
      m.host?.(tick, p);
      other?.step(tick);
      if (boss) {
        setAct(...(m.acts?.(tick) ?? ([ACT.FIGHT, 0] as const)));
        setBursts(m.bursts?.(tick) ?? [], tick);
      }
      if (m.drafts) {
        loft(m.drafts(tick));
      }
      if (m.dread) {
        tellDread(1, m.dread.word(tick, p) as BossState);
        if (m.dread.dies !== undefined && tick >= m.dread.dies) {
          p.down = Math.max(1, DOWN_TICKS - (tick - m.dread.dies));
        }
      }
      if (m.kaze) {
        tellKaze(1, m.kaze.word(tick, p) as BossState);
        if (m.kaze.dies !== undefined && tick >= m.kaze.dies) {
          p.down = Math.max(1, DOWN_TICKS - (tick - m.kaze.dies));
        }
      }
      if (m.jarl) {
        tellJarl(1, m.jarl.word(tick, p) as BossState);
        if (m.jarl.dies !== undefined && tick >= m.jarl.dies) {
          p.down = Math.max(1, DOWN_TICKS - (tick - m.jarl.dies));
        }
      }
      ev |= p.ev;
    }
    p.ev = ev;
    // A barge's ride: the landing's clock at the body's tick (gait/deck.ts).
    setLanding(m.lane ? tick : undefined);
    // On his gun he is drawn as gunpost.ts draws him.
    const drawn = m.gunner ? mounted(p, 0, m.gunner.seat, gun.heat) : bout ? bare(p) : p;
    animate(
      book,
      other ? [drawn, other.me] : [drawn, ...(m.mate?.at(tick - 1, p) ?? m.fray?.(tick) ?? [])],
      dt,
      world,
      undefined,
      undefined,
      builds,
      looks,
    );
    const r = book.get(1)!;
    for (const [at, how] of m.fends ?? []) {
      if (at >= (i * TICK_HZ) / fps && at < ((i + 1) * TICK_HZ) / fps) {
        fend(r.ward, how);
      }
    }
    for (const at of m.blocks ?? []) {
      if (at >= (i * TICK_HZ) / fps && at < ((i + 1) * TICK_HZ) / fps) {
        block(r.flow, true);
      }
    }
    if (bout) {
      for (const [at, how] of m.sabre!) {
        if (at >= (i * TICK_HZ) / fps && at < ((i + 1) * TICK_HZ) / fps) {
          shielded(bout, how);
        }
      }
      boutOn(bout, p, dt);
      r.pin = from => borne(from, bout, p.yaw, p.pitch);
    }
    if (m.pin) {
      r.pin = m.pin(((i + 1) * TICK_HZ) / fps - 1);
    }
    const { s } = stance(r);
    if (r.fours?.hang?.on) {
      // As the renderer keeps it: put down under a rock it falls limp from where it was drawn (ragdoll/limp.ts).
      r.s = s;
    }
    const kr = other && book.get(KILLER)!;
    const killer = kr && { p: other.me, r: kr, s: stance(kr).s };
    if (m.on && killer) {
      // As the renderer keeps it: where his killer's move finds him.
      kr.s = killer.s;
    }
    visit({ i, p, r, s, role, table, bout, killer });
  }
  castKin([]);
  setParts();
  setBoss(undefined);
  setPhase(0);
  setAct(ACT.FIGHT, 0);
  setBursts([], 0);
  setLanding(undefined);
  tellJarl(undefined, undefined);
  tellDread(undefined, undefined);
  tellKaze(undefined, undefined);
  loft([]);
  force();
};

/** A glory kill has broken his neck (Move.snapped; the user, 2026-12-26): it alone is past its range, by design, from that tick on. */
const broken = ({ glory: k }: Runner) =>
  !!k && !k.killer && k.move.snapped !== undefined && k.e >= k.move.snapped;

/** Plays the move and checks every frame. load() must have run. */
export const play = (o: Options): Checked[] => {
  const out: Checked[] = [];
  const soles: (Vec3[] | undefined)[] = [];
  const { from = 0 } = MOVES[o.move];
  replay(o, ({ i, p, r, s, role, table, bout }) =>
    i < from * (o.fps ?? 60)
      ? 0
      : out.push({
          i,
          mode: p.mode,
          out: r.machine
            ? machined(r.machine, p, solved(r.machine, p), soles)
            : r.goddess
              ? divined(r.goddess, solvedKaze(r.goddess, p))
              : [
                  ...anatomy(s, table, o.twist).filter(v => v.joint !== 'neck' || !broken(r)),
                  ...contacts(s, holding(p, r, role)),
                  ...(bout ? clashes(s, bout) : []),
                ],
        }),
  );
  return out;
};

/** The solved pose of the move's last frame and the ground it stands on (the player's y). */
export const lastPose = (o: Options): { s: Solved; ground: number; role: number } => {
  let last: { s: Solved; ground: number; role: number } | undefined;
  replay(o, ({ p, s, role }) => (last = { s, ground: p.y, role }));
  return last!;
};
