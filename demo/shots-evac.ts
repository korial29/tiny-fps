// The evacuation ships of the caves' way out (src/client/caves/ship/), standing where a camera has them (Fly.evac),
// their rotors turning on the page's clock. A tree from before them draws nothing.
import type * as Ships from '../src/client/caves/ship';
import type { Out } from '../src/client/verts';
import { whole } from '../src/client/shape/slices';
import type { Config, Fly } from './shots-types';

const [load] = Object.values(import.meta.glob<typeof Ships>('../src/client/caves/ship/index.ts'));
let ships: typeof Ships | undefined;

export const evacReady = async (cfg: Config) => {
  ships = cfg.evac ? await load?.() : undefined;
};

/** Draws the camera's ships at `t` seconds; nothing to draw without any. */
export const evacDraw = (cam: Fly, t: number): ((v: Out) => void) | undefined => {
  const kit = ships;
  if (!kit || !cam.evac) {
    return undefined;
  }
  return v => {
    for (const { role, at, yaw, ramp = 1 } of cam.evac!) {
      const ship = whole(kit.buildShip(role));
      kit.placeShip(v, ship, { at, yaw });
      kit.placeMoving(v, ship, { at, yaw }, { ramp, turns: 0.9 * t + 0.04 });
    }
  };
};
