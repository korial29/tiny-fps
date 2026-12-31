// The Dictator's guards with their halberd (guards/): the carry on every way, the two attacks, a parry's stumble, the fall.
import { DOWN_TICKS } from '../../../shared/constants/guns';
import { OPEN_KNOCK, OPEN_TICKS } from '../../../shared/constants/blade';
import { TICK_HZ } from '../../../shared/constants/core';
import { ATTACK } from '../../../shared/halberd';
import { ATTACKS } from '../../../shared/halberd/data';
import { stumble } from '../../../shared/physics';
import { KEY } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { SLAM, SPECIAL, WHIRL } from '../../../shared/caves/chief/data';
import { landed, leftTo, lengthOf } from '../../../shared/caves/chief/state';
import { beaten, comesRound } from '../../caves/cast/beaten';
import { VANISH } from '../../caves/cast/escape.data';
import { tellDuel } from '../../guards/specials/clock';
import { setParts } from '../../guards/stage';
import { setChief } from '../../guards/state';
import type { Move } from './moves';

const ARMED: Partial<PlayerState> = {
  ...{ halberd: true, blade: true, wield: true, ammo: -1, rifled: false, fists: false },
};
/** Ticks on guard before a blow. */
export const FROM = 30;

/** On guard, then the attack `cut` from FROM, again every `every` ticks when told; parried `parry` ticks into it, or put down at `falls`. */
export const striking =
  (
    cut?: number,
    { parry, falls, every }: { parry?: number; falls?: number; every?: number } = {},
  ) =>
  (k: number, p: PlayerState): void => {
    Object.assign(p, ARMED);
    tellDuel(undefined, 0);
    if (cut !== undefined) {
      const { ticks } = ATTACKS[cut];
      const since = every && k >= FROM ? (k - FROM) % every : k - FROM;
      const on =
        since >= 0 && since < ticks && since < (parry ?? Infinity) && k < (falls ?? Infinity);
      [p.cut, p.swing] = [cut, on ? ticks - since : 0];
      if (since === parry) {
        stumble(p, Math.sin(p.yaw), Math.cos(p.yaw), OPEN_TICKS, OPEN_KNOCK);
        p.zap = true;
      }
    }
    if (falls !== undefined && k >= falls) {
      [p.down, p.hp, p.wield, p.vx, p.vz] = [Math.max(1, DOWN_TICKS - (k - falls)), 0, false, 0, 0];
    }
  };

/** Their chief's special `act` from FROM, as the room has him do it (room/chief/specials.ts); struck out of it `parry` ticks in. */
export const special =
  (act: number, low = false, parry = Infinity) =>
  (k: number, p: PlayerState): void => {
    Object.assign(p, ARMED);
    setChief(p.id);
    const t = k - FROM;
    const on = t >= 0 && t < Math.min(parry, lengthOf(act, low));
    tellDuel(
      { hp: 1, of: 1, act: on ? act : 0, t: on ? t : 0, low, rings: [], blades: [] },
      1 / TICK_HZ,
    );
    const { warn, ticks, spin, pace } = WHIRL;
    if (act === SPECIAL.WHIRL) {
      const [up, gone] = [Math.min(warn, Math.max(0, t)), Math.min(ticks, Math.max(0, t - warn))];
      const turned = ((up * up) / (2 * warn) + gone) * (spin / TICK_HZ);
      p.yaw = turned + landed(t - warn - ticks, leftTo(turned, 0));
      const goes = gone > 0 && gone < ticks;
      [p.vx, p.vz] = goes ? [0, -pace] : [0, 0];
      p.z = 40 - (pace * gone) / TICK_HZ;
    } else if (act === SPECIAL.SLAM) {
      // His leap, as it is in the page's own (demo/shots-special.ts).
      const s = (t - SLAM.warn) / TICK_HZ;
      const h = Math.max(0, s > 0 ? 7 * s - 10 * s * s : 0);
      [p.y, p.vy, p.ground] = [h, h ? 7 - 20 * s : 0, !h];
    }
    if (t === parry) {
      stumble(p, Math.sin(p.yaw), Math.cos(p.yaw), OPEN_TICKS, OPEN_KNOCK);
      p.zap = true;
    }
  };

/** Their chief beaten as the scene `escape` has him (caves/cast/beaten.ts), from tick `from` on: struck out of what `before` had him in. */
export const beats =
  (before?: (k: number, p: PlayerState) => void, from = FROM, yaw = 0) =>
  (k: number, p: PlayerState): void => {
    Object.assign(p, ARMED);
    setChief(p.id);
    const t = (k - from) / TICK_HZ;
    if (t < 0) {
      setParts();
      before?.(k, p);
      yaw = p.yaw;
      return;
    }
    tellDuel(undefined, 0);
    Object.assign(p, { swing: 0, zap: false, vx: 0, vz: 0, vy: 0, y: 0, ground: true });
    p.yaw = comesRound(yaw, 0, t);
    setParts(new Map([[p.id, beaten(t, [p.x, p.y + 1.6, p.z - 3])]]));
  };

const EAST = (3 * Math.PI) / 2;
const stands: Move = { secs: 4, at: [0, 0, 40], yaw: 0, speed: 0, keys: () => 0 };
const goes = (keys: number, speed = 0, secs = 2): Move => ({
  ...{ secs, at: [-20, 0, 40], yaw: EAST, speed, keys: () => keys, host: striking() },
});
const blow = (cut: number, secs: number, o?: Parameters<typeof striking>[1]): Move => ({
  ...{ ...stands, secs, host: striking(cut, o), once: true },
});

export const GUARD_MOVES: Record<string, Move> = {
  poleidle: { ...stands, secs: 12, host: striking() },
  polerun: goes(KEY.FORWARD, 7),
  poleset: goes(KEY.FORWARD),
  poleback: goes(KEY.BACK),
  poleside: goes(KEY.RIGHT),
  polethrust: blow(ATTACK.THRUST, 1.9),
  poleswing: blow(ATTACK.SWING, 2.1),
  poleparry: blow(ATTACK.SWING, 2, { parry: ATTACKS[ATTACK.SWING].strike }),
  chiefslam: { ...stands, secs: 3.6, host: special(SPECIAL.SLAM), once: true },
  chiefslams: { ...stands, secs: 4.4, host: special(SPECIAL.SLAM, true), once: true },
  chiefcrescent: { ...stands, secs: 2.6, host: special(SPECIAL.CRESCENT), once: true },
  chiefcrescents: { ...stands, secs: 3.4, host: special(SPECIAL.CRESCENT, true), once: true },
  chiefwhirl: { ...stands, secs: 6, host: special(SPECIAL.WHIRL), once: true },
  chiefstopped: { ...stands, secs: 3, host: special(SPECIAL.CRESCENT, true, 122), once: true },
  chiefbeaten: { ...stands, secs: 0.5 + VANISH, host: beats(), once: true },
  chiefbeatenwhirl: {
    ...{ ...stands, secs: 2 + (FROM + WHIRL.warn) / TICK_HZ + VANISH, once: true },
    host: beats(special(SPECIAL.WHIRL), FROM + WHIRL.warn + 90),
  },
  polestopped: blow(ATTACK.THRUST, 2, { parry: ATTACKS[ATTACK.THRUST].strike }),
};
/** Put down on guard: the ragdoll has him, so only the harness plays it. */
export const GUARD_FALLS: Record<string, Move> = {
  polefall: { ...stands, secs: 2.5, host: striking(undefined, { falls: FROM }) },
};
