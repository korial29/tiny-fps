// A fists' glory kill (cfg.glory): the runner is its killer, the `zap` foe's stand-in its victim, the
// lock run down by the clock from the reset as a room runs it (shared/room/hunter.ts feast()); the
// `glory` cameras see it as the killer's eyes do in a match (src/client/glory/, play/frame/camera.ts).
import { DOWN_TICKS } from '../../src/shared/constants/guns';
import { EXEC, GLORY_DASH } from '../../src/shared/constants/health';
import { TICK_HZ } from '../../src/shared/constants/core';
import { eyeHeight } from '../../src/shared/physics';
import { LIMB } from '../../src/shared/types';
import * as hands from '../../src/client/soldier/disarm';
import type { Vec3 } from '../shots-types';
import { ROLE } from '../../src/shared/kit';
import { createGlory } from '../shots-glory';
import { marked, onBoss, sparks } from '../shots-downed';
import { cfg, foeRole, role0, w, h } from './config';
import { st, foeId } from './state';
import { rd } from './scene';
import { feastFrame, feastStaged, feasting, resetFeast } from './feast';

/** Seconds from the reset to the lock: he stands before his foe, his gun in hand. */
export const BEFORE = cfg.glory?.boss ? 1.8 : 0.25;
/** The boss it is done on (cfg.glory.boss), told his acts as a room tells them. */
const boss = cfg.glory?.boss;
const girth = boss ? onBoss.girthOf(boss) : 0;
let acts: ((e: number) => void) | undefined;
const near = (cfg.glory?.katana || (boss && cfg.glory?.blades) ? EXEC.REACH : EXEC.FIST) + girth;

/** A tree from before the first-person kills has none: its fighters stand as the lock has them. */
const create = createGlory();
/** A move of the Hunter's blades: they are out for all of it, and the runner is a Hunter. */
const blades = !!cfg.glory?.blades;
/** Or of the katana, which the host stops him farther off with. */
const katana = !!cfg.glory?.katana;
/** A marine's is his sabre (src/client/gladius/). */
const sabre = katana && (role0 === ROLE.MARINE || role0 === ROLE.ASTRONAUT);
const make = () =>
  create?.(
    id => blades && id !== foeId,
    undefined,
    p => sabre && p.id !== foeId,
    marked,
  );
let glory = make();
if (cfg.glory?.move) {
  // As a player forces a move, by the page's address.
  const u = new URL(location.href);
  u.searchParams.set('glory', cfg.glory.move);
  history.replaceState(null, '', u);
}

/** Whether his blade is in the foe, his body in the scene's depth (render/types.ts FrameView.amid). */
export const amid = (): boolean => !!glory?.amid;

export const resetGlory = () => {
  glory = make();
  resetFeast();
  acts = undefined;
};

/** What the fighters hang on is the killer's view alone: seen from outside, the renderer plays both itself (glory/played.ts). */
export const gloryScene = () => {
  if (!st.me || !st.foe || !st.own) {
    throw new Error('a glory camera needs cfg.glory');
  }
  staged();
  st.own.update(st.me, st.dt, 0, w / h);
  st.tracer.update(st.dt);
};

/** Where the foe of cfg.glory.run stops, and the ticks he is still drawn running for past the lock: the others are drawn late. */
let stop: [number, number] | undefined;
const LATE = 8;

/** The two at `st.elapsed`: before the lock, in it, or past the kill. */
const staged = () => {
  if (feasting()) {
    return feastStaged();
  }
  const [me, foe] = [st.me!, st.foe!];
  const e = Math.round((st.elapsed - BEFORE) * TICK_HZ);
  stop ??= [foe.x, foe.z];
  [foe.x, foe.z] = stop;
  if (boss && !acts) {
    acts = onBoss.downed(boss, foe);
  }
  acts?.(e);
  const from = (cfg.glory!.from ?? 2.1) + girth;
  const d = from + (near - from) * Math.min(Math.max(e / GLORY_DASH, 0), 1);
  me.x = foe.x + Math.sin(me.yaw - (cfg.glory!.aim ?? 0)) * d;
  me.z = foe.z + Math.cos(me.yaw - (cfg.glory!.aim ?? 0)) * d;
  const left = Math.max(1 - e / LATE, 0);
  const [across, ahead] = cfg.glory!.run ?? [0, 0];
  foe.x -= (across * Math.cos(me.yaw) - ahead * Math.sin(me.yaw)) * left;
  foe.z += (across * Math.sin(me.yaw) + ahead * Math.cos(me.yaw)) * left;
  const on = e >= 0 && e < EXEC.TICKS;
  Object.assign(me, { lock: on ? EXEC.TICKS - e : 0, foe: foeId, exec: on ? EXEC.KILLER : 0 });
  Object.assign(foe, { lock: on ? EXEC.TICKS - e : 0, foe: me.id, exec: on ? EXEC.VICTIM : 0 });
  me.wield = blades || katana;
  // A xeno holds no gun.
  foe.ammo = boss || foeRole === ROLE.XENO ? -1 : 30;
  if (e >= EXEC.TICKS && !boss) {
    Object.assign(foe, {
      hp: 0,
      down: DOWN_TICKS - (e - EXEC.TICKS),
      lost: me.wield ? LIMB.HEAD : LIMB.BURST,
    });
  }
};

/** A frame of the kill in the killer's eyes: his view, the bodies told to the renderer. */
export const gloryFrame = (
  fov: number,
): { eye: Vec3; look: number; pitch: number; roll: number; fov: number } => {
  if (!st.me || !st.foe || !st.own) {
    throw new Error('a glory camera needs cfg.glory');
  }
  if (feasting()) {
    return feastFrame(fov);
  }
  staged();
  const { me, foe } = st;
  glory?.frame(me, [foe], st.dt);
  st.own.lay?.(glory?.laid());
  const still = glory?.armed ? hands.stilled(me) : me;
  st.own.update(glory?.bare ? hands.disarmed(me) : still, st.dt, 0, w / h);
  for (const [id, pose, curls, trophy] of glory?.pins() ?? []) {
    rd.pin?.(id, pose, curls, trophy);
  }
  glory?.bleed?.((at, n, speed, dir, _, near) =>
    boss === 'dread'
      ? sparks(at, n)
      : st.tracer.gore(at, n, speed, dir, foeRole === ROLE.XENO, near),
  );
  st.tracer.update(st.dt);
  const own = {
    at: [me.x, me.y + eyeHeight(me), me.z] as Vec3,
    yaw: me.yaw,
    pitch: me.pitch,
    roll: 0,
    fov: 0,
  };
  const v = glory?.led ? glory.view(own) : own;
  return { eye: v.at, look: v.yaw, pitch: v.pitch, roll: v.roll, fov: fov + v.fov };
};
