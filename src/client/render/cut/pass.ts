// What a page's overhead camera (overhead.ts) changes in a frame, before its draws (moved out of
// render.ts with the cut-away, 2026-12-20): the sun's shadow window where it looks, the fog's
// share, and the cut-away of the scenery over the runners (render/cut/).
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { sunAt, sunProj } from '../camera';
import { overhead } from '../overhead';
import { CUT } from '../programs';
import type { Programs } from '../programs';
import { fogOf } from '../scene';

/** The frame's overhead work for `world`'s programs `P`, the sun along `sunDir`: each call gives the sun's matrix for the eye and its yaw. */
export const createOverheadPass = (world: World, P: Programs, sunDir: Vec3) => {
  const { uni } = P;
  /** The fog's share the programs have (overhead.ts): undefined, the map's own. */
  let fogK: number | undefined;
  /** Whether the cut-away's programs were linked ahead (Programs.prime): once a page asks for it. */
  let primed = false;
  return (eye: Vec3, yaw: number) => {
    // A page's overhead camera (overhead.ts): the shadows where it looks, a thinner fog.
    const sunM = sunProj(sunDir, overhead.at ?? sunAt(eye, yaw), overhead.area);
    if (overhead.fog !== fogK) {
      fogK = overhead.fog;
      const f = fogOf(world.def);
      uni('uniform4fv', 'F', [f[0], f[1], f[2], f[3] * (fogK ?? 1)]);
    }
    // The cut-away: its twins of the map's programs on while spots are filled, linked ahead the
    // first frame the page asks for it. Never asked for (the game's camera): nothing changes.
    const { cut } = overhead;
    if (cut || primed) {
      if (cut && !primed) {
        primed = true;
        P.prime(CUT);
      }
      P.flag(CUT, !!cut?.n);
      if (cut?.n) {
        uni('uniform4fv', 'Cu', cut.at);
      }
    }
    return sunM;
  };
};
