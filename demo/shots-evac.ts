// The evacuation ships of the caves' way out (src/client/caves/ship/), standing where a camera has them (Fly.evac),
// their rotors turning on the page's clock. A tree from before them draws nothing.
import type * as Ships from '../src/client/caves/ship';
import type * as Stand from '../src/client/caves/ship/stand';
import { ROLE } from '../src/shared/kit';
import type { Out } from '../src/client/verts';
import { whole } from '../src/client/shape/slices';
import type { Config, Fly } from './shots-types';

const [load] = Object.values(import.meta.glob<typeof Ships>('../src/client/caves/ship/index.ts'));
/** The caves' own ship, in their clearing: its three factions' built before the first picture. */
const [stand] = Object.values(import.meta.glob<typeof Stand>('../src/client/caves/ship/stand.ts'));
let ships: typeof Ships | undefined;

export const evacReady = async (cfg: Config) => {
  ships = cfg.evac ? await load?.() : undefined;
  const kit = cfg.map === 'caves' && (await stand?.());
  for (const role of kit ? [ROLE.MARINE, ROLE.HUNTER, ROLE.NINJA] : []) {
    await (kit as typeof Stand).readyShip(role);
  }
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
