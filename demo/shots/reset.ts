// Putting the runner back at his start, and dressing the roster.
import { resetBolts } from '../shots-bolts';
import { spawn, STILL } from '../../src/shared/physics';
import { KITS, ROLE } from '../../src/shared/kit';
import type { PlayerState } from '../../src/shared/types';
import { arms } from '../../src/client/weapons/kit';
import { RANK_MAX } from '../../src/shared/rank/data';
import { phaseOf } from '../../src/shared/assault';
import { TICK_HZ } from '../../src/shared/constants/core';
import { createSway } from '../../src/client/play/sway/sway';
import { createEffects } from '../../src/client/play/effects';
import { createTracer } from '../../src/client/beams';
import { KILLER, fought } from '../shots-boss';
import { fightReset } from '../shots-gladius-motion';
import type { Fly } from '../shots-types';
import { cfg, foeRole } from './config';
import { resetGlory } from './glory';
import { st, id, foeId, RISER } from './state';
import { played, world, squad, rd, kitOf, champ, champion } from './scene';

/** The landing's round tick a camera draws the barges at: its own, run on by the clock with `sail`. */
export const landingOf = (cam: Fly) =>
  cam.landing === undefined ? undefined : cam.landing + (cam.sail ? st.elapsed * TICK_HZ : 0);

/** The first barges' run as the round's tick it starts at (shared/assault LEAD_TICKS, which an older tree has not). */
export const LEAD = 540;
/** The ticks into its run of the barge a camera shows at the round's tick `t`. */
export const ticksOf = (cam: Fly, t: number) => (cam.first ? t - LEAD : phaseOf(t));

export const reset = (set: Record<string, number | boolean> = {}, speed = 0) => {
  st.shipFrom = st.now;
  st.last = [set, speed];
  [st.turnedYaw, st.turnedPitch, st.since, st.sway, st.elapsed, st.ola] = [
    0,
    0,
    0,
    createSway(),
    0,
    undefined,
  ];
  [st.feel, st.stunned, st.swung] = [createEffects(), 0, 0];
  if (st.role === undefined) {
    // A map's own fighters wear their classes (Config.squad's role) with no runner beside them.
    if (squad.some(p => p.role)) {
      dress();
    }
    return;
  }
  // High over the map, as the menu's pictures: the sky behind him and no roof to clip the camera.
  st.me = {
    ...STILL,
    ...spawn(id, world, 0, 0, kitOf()),
    id,
    y: 500,
    yaw: 0,
    pitch: 0,
    ...{ vx: 0, vy: 0, vz: -speed, ammo: -1, wield: false, railed: false, blade: false },
    ...(speed ? { ground: true } : {}),
    // Down on his spawn's floor, which his body falls onto.
    ...(cfg.rise ? { down: 400, hp: 0, y: spawn(id, world, 0, 0, kitOf()).y, ground: true } : {}),
    ...(cfg.floor ? { y: spawn(id, world, 0, 0, kitOf()).y, ground: true } : {}),
    ...set,
  } as PlayerState;
  if (played) {
    // At the move's start in the yard, at its own speed along its way.
    const [x, y, z] = played.at;
    Object.assign(st.me, { x, y, z, yaw: played.yaw, ground: true, vy: 0 });
    st.me.vx = Math.fround(-Math.sin(played.yaw) * played.speed);
    st.me.vz = Math.fround(-Math.cos(played.yaw) * played.speed);
    [st.tick, st.frames] = [0, 0];
    st.fight =
      played.acts || played.jarl || played.killer ? fought(played, st.me, world) : undefined;
  }
  fightReset(cfg.gladius ? played : undefined, st.me);
  if (cfg.keys) {
    [st.tick, st.frames] = [0, 0];
  }
  [st.tracer, st.zapped] = [createTracer(), 0];
  resetBolts();
  resetGlory();
  const apart = cfg.duel?.apart ?? cfg.zap?.foe ?? (cfg.glory && (cfg.glory.from ?? 2.1));
  st.foe =
    apart !== undefined
      ? ({
          ...STILL,
          ...spawn(foeId, world, 1, 0, KITS[foeRole]),
          id: foeId,
          x: st.me.x - Math.sin(st.me.yaw) * apart,
          y: st.me.y,
          z: st.me.z - Math.cos(st.me.yaw) * apart,
          yaw: st.me.yaw + Math.PI,
          pitch: 0,
          ...{ vx: 0, vy: 0, vz: 0, ammo: -1, wield: false, railed: false, blade: false },
          ground: true,
          ...(cfg.duel && { wield: true, blade: true }),
          ...(champion && { hp: Math.round(champion.max * champ!.hp) }),
        } as PlayerState)
      : undefined;
  dress();
};
/** The runner's and the others' looks, and his own body, as a match's roster wears them. */
export const dress = () => {
  rd.wear(
    new Map([
      [id, st.body],
      [foeId, 0],
      [RISER, st.body],
      ...squad.map((p): [number, number] => [p.id, 0]),
    ]),
    new Map([
      [
        id,
        // The Dictator wears the whole armour, whatever the camera's rank (net.ts armourRank()).
        {
          role: st.role,
          body: st.body,
          ...(cfg.boss !== undefined
            ? { rank: RANK_MAX }
            : st.rank !== undefined && { rank: st.rank }),
          ...(st.hair !== undefined && { hair: st.hair }),
          ...(st.tone !== undefined && { tone: st.tone }),
          ...(st.bare && { bare: true }),
        },
      ],
      [
        foeId,
        {
          role: foeRole,
          body: 0, // Wearing all his armour, as a match's gilded runner does (armourRank(), net.ts).
          ...(champ && { rank: RANK_MAX }),
        },
      ],
      [RISER, { role: st.role, body: st.body }],
      ...(st.fight ? [[KILLER, { role: st.fight.role ?? ROLE.MARINE, body: 0 }] as const] : []),
      // The crawler a xeno, as a match's roster has it (shared/survival/crawler/zombie.ts).
      ...(cfg.feast || cfg.latch ? [[id + 1, { role: ROLE.XENO, body: 0 }] as const] : []),
      ...squad.map((p): [number, { role: number; body: number }] => [
        p.id,
        { role: p.role, body: 0 },
      ]),
    ]),
  );
  // A fresh body per reset, worn as net.ts wears the player's own (his build, ninja, xeno, hunter):
  // otherwise a first-person view draws the marine's hands and gun whatever the role and set ask.
  st.own = arms.createBody(world);
  st.own.wear(
    st.body,
    undefined,
    st.role === ROLE.NINJA,
    st.role === ROLE.XENO,
    st.role === ROLE.HUNTER,
    st.rank,
  );
};
