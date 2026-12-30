// The marine's pistol and rifle heard (sfx/guns/; the user, 2026-12-30: serious and realistic): each
// shot another take, cutting the tail of the same shooter's last, and the three moments of a reload.
import type { Vec3 } from '../mesh';
import type { Audio } from '../sfx/audio';
import { db } from '../sfx/audio';
import { DRIFT, READY_DB, RELOAD_DB, SHOT_DB, TAKES } from '../sfx/guns/data/levels';
import { SOUND } from '../sfx/sounds';
import { arms } from '../weapons/kit';

type Gun = keyof typeof SHOT_DB;

const SHOT: Record<Gun, number> = { pistol: SOUND.PISTOL_SHOT, rifle: SOUND.RIFLE_SHOT };
const OUT: Record<Gun, number> = { pistol: SOUND.PISTOL_OUT, rifle: SOUND.RIFLE_OUT };
/** The click of the gun ready again, after the reload's three parts. */
const READY = 3;

/** The golden ratio's share of 1: its multiples fall evenly, never twice at the same place. */
const EVEN = 0.618;

export const createGunfire = (audio: Pick<Audio, 'play'>) => {
  /** Of each shooter: his shots so far, the last take, and what cuts it short. */
  const last = new Map<number, { n: number; take: number; cut?: (() => void) | void }>();
  return {
    /** Player `id` fires at `at` (the own, centred); a charged shot (`power` over 1) deeper and louder. */
    shot(id: number, gun: Gun, at?: Vec3, power = 1) {
      const was = last.get(id) ?? { n: 0, take: 0 };
      was.cut?.();
      const at0 = (was.n * EVEN) % 1;
      // One, two or three takes on: never the same twice running.
      const take = (was.take + 1 + Math.floor(at0 * (TAKES - 1))) % TAKES;
      const deep = power - 1;
      const cut = audio.play(
        SHOT[gun] + take,
        at,
        SHOT_DB[gun][at ? 1 : 0] + db(1 + 0.15 * deep),
        (1 + DRIFT * (2 * at0 - 1)) * (1 - 0.1 * deep),
      );
      last.set(id, { n: was.n + 1, take, cut });
    },
    /** His reload gone from `a` to `b` of itself (swapOf()): the magazine out, in, and slapped home. */
    reload(gun: Gun, a: number, b: number, at?: Vec3) {
      arms.GUN_CUES[gun].forEach(
        (c, i) => a < c && b >= c && audio.play(OUT[gun] + i, at, RELOAD_DB[gun]),
      );
    },
    /** The reload over, the gun still in his hand. */
    ready(gun: Gun, at?: Vec3) {
      audio.play(OUT[gun] + READY, at, READY_DB[gun]);
    },
  };
};
