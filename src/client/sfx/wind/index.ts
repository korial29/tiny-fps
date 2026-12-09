// The wind past the own player's ears, louder, higher and more restless the faster he moves: a
// rush, a whistle over it at a dash or a fall, and a buffet that sways the rush along the path.
// No DOM, no allocation per frame.
import { clamp } from '../../../shared/maths/clamp';
import type { PlayerState } from '../../../shared/types';
import type { Audio } from '../audio';
import { SOUND } from '../sounds';
import { BUFFET, RUSH, WHISTLE } from './data';

/** The share of the way from `from` to `to` that `v` has gone, 0 to 1. */
const span = (v: number, from: number, to: number) => clamp((v - from) / (to - from));

/** The wind's two loops; the returned function sets them for the own player as drawn, each frame. */
export const createWind = (a: Audio) => {
  const rush = a.loop(SOUND.WIND);
  const whistle = a.loop(SOUND.WIND);
  /** How far he has gone (m), summed over the frames: the buffet's waves are laid along it. */
  let path = 0;
  /** Where he was at the last call (NaN before the first): copied, as the drawn state may be reused. */
  let lx = NaN;
  let ly = NaN;
  let lz = NaN;
  return (p: PlayerState) => {
    const v = Math.hypot(p.vx, p.vy, p.vz);
    // A respawn or a teleport is no path: only a step shorter than a fall's frame counts.
    const step = Math.hypot(p.x - lx, p.y - ly, p.z - lz);
    path += step < 2 ? step : 0;
    lx = p.x;
    ly = p.y;
    lz = p.z;
    const u = span(v, RUSH.FROM, RUSH.TO);
    const [k1, k2] = BUFFET.WAVES;
    const sway = 1 + BUFFET.DEPTH * u * 0.5 * (Math.sin(k1 * path) + Math.sin(k2 * path + 1));
    rush.set(
      RUSH.VOLUME * u ** RUSH.CURVE * sway,
      RUSH.RATE[0] + (RUSH.RATE[1] - RUSH.RATE[0]) * u,
    );
    const h = span(v, WHISTLE.FROM, WHISTLE.TO);
    whistle.set(WHISTLE.VOLUME * h * h, WHISTLE.RATE[0] + (WHISTLE.RATE[1] - WHISTLE.RATE[0]) * h);
  };
};
