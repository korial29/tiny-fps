// The insurgent city's scenery (shared/revolt/, docs/UPRISING.md), loaded with its own chunk: its brushes
// bevelled, its street lamps, the masts' red lights and a few lit windows round it. First playable
// version: plain volumes, no dressing.
import { FAR } from '../../shared/revolt/data';
import type { WorldDef } from '../../shared/world';
import { build } from '../../shared/world';
import { bulbOf, createLamps } from '../fort/lamps';
import { BULB } from '../fort/data';
import { chance } from '../fort/stuff';
import { bevel } from '../highline/bevel';
import { palette } from '../render/level';
import type { Decor } from '../render/scene';
import { lampBox } from '../yard/kit';
import { BEACON, BEACONS, LAMPS, WINDOW } from './data';

/** Lit windows on the faces of the far houses that look on the city. */
const windows = (out: number[]) => {
  const { w, h, every, of, rgb } = WINDOW;
  for (const [x0, x1, , top, z0, z1] of FAR) {
    for (let y = 3.2; y + h < top - 0.5; y += 2.6) {
      for (let x = x0 + 1.5; x + w < x1; x += every) {
        for (const z of [z0, z1]) {
          if (Math.abs(z) < 47 && Math.floor(chance(x, z, y) * of) === 0) {
            lampBox(out, [x, y, z - 0.03], [x + w, y + h, z + 0.03], rgb);
          }
        }
      }
      for (let z = z0 + 1.5; z + w < z1; z += every) {
        for (const x of [x0, x1]) {
          if (Math.abs(x) < 47 && Math.floor(chance(x, z, y) * of) === 0) {
            lampBox(out, [x - 0.03, y, z], [x + 0.03, y + h, z + w], rgb);
          }
        }
      }
    }
  }
};

export default (def: WorldDef): Decor => {
  const world = build(def);
  const land = bevel(world, palette(world));
  for (const l of LAMPS) {
    const [x, y, z] = bulbOf(l);
    lampBox(land, [x - 0.14, y - 0.08, z - 0.14], [x + 0.14, y + 0.08, z + 0.14], BULB);
  }
  const { rgb, half, high } = BEACON;
  for (const [x, y, z] of BEACONS) {
    lampBox(land, [x - half, y, z - half], [x + half, y + high, z + half], rgb);
  }
  windows(land);
  return { land, sky: [], lamps: createLamps(LAMPS) };
};
