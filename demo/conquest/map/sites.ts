// What stands on the ground, in the order it is laid: the river, the woods, then each
// region's site (city.ts, coast.ts, sky.ts, north.ts).
import { RIVER } from './data';
import { fbm, hash, matAt, noise, raise, shade, tone } from './pixels';
import { along } from './terrain';
import type { Land, Moving } from './world';
import { city } from './city';
import { coast } from './coast';
import { sky } from './sky';
import { north } from './north';

/** The river: dark water in a band, its banks a shade darker. */
const river = ({ p, at }: Land) => {
  for (const q of along(RIVER, 6, 51)) {
    for (let j = -2; j <= 2; j++) {
      for (let i = -2; i <= 2; i++) {
        const d = Math.hypot(i, j);
        const m = matAt(p, q.x + i, q.y + j);
        if (at(q.x + i, q.y + j) == 'sea') {
          continue;
        }
        if (d <= 1.3) {
          tone(p, q.x + i, q.y + j, 'water', 0.45 + (i + j) * 0.12 + noise(q.x, q.y, 4, 52) * 0.3);
        } else if (d <= 2.3 && m != 'water' && m != 'shallow' && m != 'sea' && m != 'foam') {
          shade(p, q.x + i, q.y + j, -1);
        }
      }
    }
  }
};

/** Where the woods grow: moist land. */
const wooded = ({ p, at }: Land, x: number, y: number) => {
  if (at(x, y) != 'land' || matAt(p, x, y) == 'rock' || matAt(p, x, y) == 'water') {
    return false;
  }
  const wood = fbm(x, y, 34, 11, 3) + (fbm(x, y, 46, 7, 3) - 0.5) * 0.5;
  return wood >= 0.6;
};

/**
 * Woods: a dark floor under round crowns packed on a jittered grid, each crown lit on its top
 * left as a small sphere; they stand 2 tall and shade the ground beside them.
 */
const woods = (land: Land) => {
  const { p, light } = land;
  const mask = new Uint8Array(p.w * p.h);
  for (let y = 0; y < p.h; y++) {
    for (let x = 0; x < p.w; x++) {
      if (wooded(land, x, y)) {
        mask[y * p.w + x] = 1;
        tone(p, x, y, 'forest', 0.12 + hash(x, y, 64) * 0.12);
        raise(p, x, y, 1);
      }
    }
  }
  const GRID = 4;
  for (let gy = 0; gy < p.h; gy += GRID) {
    for (let gx = 0; gx < p.w; gx += GRID) {
      const cx = gx + hash(gx, gy, 65) * GRID;
      const cy = gy + hash(gx, gy, 66) * GRID;
      if (!mask[Math.round(cy) * p.w + Math.round(cx)]) {
        continue;
      }
      const r = 1.6 + hash(gx, gy, 67) * 1.4;
      const tint = (hash(gx, gy, 68) - 0.5) * 0.2 + (light(cx, cy) - 0.5) * 0.5;
      for (let j = -3; j <= 3; j++) {
        for (let i = -3; i <= 3; i++) {
          const x = Math.round(cx + i);
          const y = Math.round(cy + j);
          const d = Math.hypot(x - cx, y - cy) / r;
          if (d > 1 || !mask[y * p.w + x]) {
            continue;
          }
          const z = Math.sqrt(1 - d * d);
          const v = ((cx - x + cy - y) / (r * 1.41)) * 0.55 + z * 0.55 + tint;
          tone(p, x, y, 'forest', v);
          raise(p, x, y, 2);
        }
      }
    }
  }
};

/** Lays every site; returns the spots the animation lights. */
export const sites = (land: Land): Moving => {
  river(land);
  woods(land);
  const town = city(land);
  coast(land);
  sky(land);
  const n = north(land);
  return {
    windows: [...town.windows, ...n.lights],
    beacons: [...town.beacons, ...n.beacons],
    lava: n.lava,
    embers: n.embers,
    swirl: n.swirl,
  };
};
