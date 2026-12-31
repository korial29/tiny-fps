// A strike's light on the scene (Decor.weather): the ambient, the sky and the haze lifted for a moment, capped, and
// where the bolt stands for the sky's own code (glsl.ts).
import type { WorldDef } from '../../shared/world';
import type { Programs } from '../render/programs';
import { daylight, fogOf } from '../render/scene';
import { FLASH, STRIKE } from './data';
import { flashOf, placed, strikeOf, unplace } from './strikes';
import type { Strike } from './strikes';

/** How much the strike `s` lights the scene at `now` (s), 0 to 1: a near one whole, a far one a share. */
export const lit = (s: Strike | undefined, now: number) =>
  s ? flashOf(s, now) * (FLASH.far + (FLASH.near - FLASH.far) * s.power) : 0;

export const createLight = (def: WorldDef, uni: Programs['uni']) => {
  const [H, F] = [daylight(def).flat(), fogOf(def)];
  // Sent as they are, filled again each frame there is a flash: no array a frame.
  const [h, f] = [new Float32Array(H), new Float32Array(F)];
  const [at, bolt] = [new Float32Array(4), new Float32Array(2)];
  let slot = NaN;
  let strike: Strike | undefined;
  let last = NaN;
  /** The clock last time, and whether the slot's strike has its place yet. */
  let then = -Infinity;
  let stands = false;
  return {
    /** On a restored context, or the first frame: everything is sent again. */
    reset: () => void (last = NaN),
    /** The light at `now` (s), the player looking along `yaw`; `still`: a picture's frame, no strike's. */
    set: (now: number, still: boolean, yaw: number) => {
      const id = Math.floor(now / STRIKE.slot);
      if (now < then) {
        unplace();
      }
      if (id !== slot || now < then) {
        slot = id;
        strike = strikeOf(id);
        stands = false;
      }
      then = now;
      if (strike && !stands && !still && now >= strike.at) {
        strike = placed(strike, [-Math.sin(yaw), -Math.cos(yaw)]);
        stands = true;
      }
      const a = still ? 0 : lit(strike, now);
      // Its tail, too faint to see, ends the sending.
      const k = a < 0.003 ? 0 : a;
      if (k === last) {
        return;
      }
      last = k;
      for (let i = 0; i < 15; i++) {
        h[i] = H[i] * (1 + k * (i < 9 ? FLASH.ambient : FLASH.sky));
      }
      for (let i = 0; i < 3; i++) {
        f[i] = F[i] * (1 + k * FLASH.sky);
      }
      if (strike) {
        at[0] = strike.dx;
        at[1] = strike.dz;
        at[3] = strike.seed;
        bolt[1] = strike.away;
      }
      at[2] = k;
      bolt[0] = k && strike ? flashOf(strike, now) : 0;
      uni('uniform3fv', 'H', h);
      uni('uniform4fv', 'F', f);
      uni('uniform4fv', 'Lg', at);
      uni('uniform2fv', 'Lh', bolt);
    },
  };
};
