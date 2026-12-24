// The mounted guns heard (the user, 2026-12-24: "the sound is not punchy enough and there is almost no
// feedback"): a shot with each kick drawn, so that the gunner hears his own as he fires and not a round
// trip later; the boom rolling off as a burst ends; the steam as the own gun overheats.
import type { Vec3 } from '../mesh';
import type { Audio } from '../sfx/audio';
import { GUN_SOUNDS, gunSamples } from '../sfx/gunshot/render';
import { SOUND } from '../sfx/sounds';
import { REPORT } from './data';

export interface Report {
  /** Gun `k` this frame, `dt` s after the last: whether a bolt left it, its muzzle `at` (undefined the own), and whether it is overheated. */
  gun(k: number, shot: boolean, dt: number, at?: Vec3, hot?: boolean): void;
}

export const createReport = (audio: Pick<Audio, 'play' | 'bank'>, random = Math.random): Report => {
  for (const id of GUN_SOUNDS) {
    audio.bank(id, gunSamples(id));
  }
  /** Seconds since each gun's last bolt, Infinity once its tail was heard; and whether it was hot. */
  const since: number[] = [];
  const was: boolean[] = [];
  return {
    gun(k, shot, dt, at, hot = false) {
      const [near, far] = REPORT.db;
      const db = at ? far : near;
      if (shot) {
        since[k] = 0;
        audio.play(SOUND.MOUNTED_SHOT, at, db, 1 + REPORT.drift * (2 * random() - 1));
      } else {
        since[k] = (since[k] ?? Infinity) + dt;
        if (since[k] < Infinity && since[k] > REPORT.over) {
          since[k] = Infinity;
          audio.play(SOUND.MOUNTED_TAIL, at, db);
        }
      }
      if (hot && !was[k] && !at) {
        audio.play(SOUND.HISS, undefined, REPORT.steam);
      }
      was[k] = hot;
    },
  };
};
