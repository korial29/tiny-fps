// A xeno's glory kill (cfg.glory with the runner a xeno): the fists' scene (glory.ts) with its lock, run down
// by the clock as a room runs it (shared/room/hunter.ts feast()), and the killer's own eyes as a match
// has them (src/client/xeno/feast/eyes/, play/frame/feel.ts and camera.ts).
import { DOWN_TICKS } from '../../src/shared/constants/guns';
import { GLORY_DASH, GLORY_TICKS } from '../../src/shared/constants/health';
import { TICK_HZ } from '../../src/shared/constants/core';
import { eyeHeight } from '../../src/shared/physics';
import { ROLE } from '../../src/shared/kit';
import { LIMB } from '../../src/shared/types';
import { kit } from '../../src/client/classes/kit';
import type { Vec3 } from '../shots-types';
import { cfg, foeRole, w, h } from './config';
import { st, foeId } from './state';
import { rd, world } from './scene';

/** Seconds from the reset to the lock: it stands before its prey, its claws up. */
export const FEAST_BEFORE = 0.5;
/** How far from its prey the lock holds it, metres (feast()). */
const NEAR = 1;

/** Whether the scene's killer is a xeno. */
export const feasting = () => st.role === ROLE.XENO;

/** A tree from before the first-person feast has none. */
const make = () =>
  (kit.xeno as Partial<typeof kit.xeno>).createEyes?.(world, id =>
    id === foeId ? foeRole : (st.role ?? ROLE.XENO),
  );
let eyes = make();
export const resetFeast = () => {
  eyes = make();
};

/** Whether the own xeno is posed among the runners this frame, unseen (Renderer.frame's `self`). */
export const posed = () => (eyes?.led ? st.me : undefined);

/** The two at `st.elapsed`: before the lock, in it, or past the kill. */
export const feastStaged = () => {
  const [me, foe] = [st.me!, st.foe!];
  const e = Math.round((st.elapsed - FEAST_BEFORE) * TICK_HZ);
  const from = cfg.glory!.from ?? 2.1;
  const d = from + (NEAR - from) * Math.min(Math.max(e / GLORY_DASH, 0), 1);
  const a = me.yaw - (cfg.glory!.aim ?? 0);
  [me.x, me.z] = [foe.x + Math.sin(a) * d, foe.z + Math.cos(a) * d];
  const on = e >= 0 && e < GLORY_TICKS;
  Object.assign(me, { lock: on ? GLORY_TICKS - e : 0, foe: foeId, exec: 0 });
  Object.assign(foe, { lock: on ? GLORY_TICKS - e : 0, foe: me.id, exec: 0 });
  foe.ammo = 30;
  if (e >= GLORY_TICKS) {
    Object.assign(foe, { hp: 0, down: DOWN_TICKS - (e - GLORY_TICKS), lost: LIMB.EATEN });
  }
};

/** A frame of the kill in the killer's eyes. */
export const feastFrame = (fov: number) => {
  feastStaged();
  const [me, foe] = [st.me!, st.foe!];
  eyes?.frame(me, [foe], st.dt);
  st.own!.lay(eyes?.laid());
  st.own!.update(me, st.dt, 0, w / h);
  for (const [id, pose, curls] of eyes?.pins?.() ?? []) {
    rd.pin?.(id, pose, curls);
  }
  eyes?.bleed((at, n, speed, dir, near) => st.tracer.gore(at, n, speed, dir, false, near));
  st.tracer.update(st.dt);
  const own = {
    at: [me.x, me.y + eyeHeight(me), me.z] as Vec3,
    yaw: me.yaw,
    pitch: me.pitch,
    roll: 0,
    fov: 0,
  };
  const v = eyes?.led ? eyes.view(own) : own;
  return { eye: v.at, look: v.yaw, pitch: v.pitch, roll: v.roll, fov: fov + v.fov };
};
