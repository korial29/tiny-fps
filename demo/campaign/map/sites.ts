// What stands on the ground, in the order it is laid: the river, the woods, the roads under the
// paths, then each stage's site (city.ts, coast.ts, sky.ts, north.ts).
import { LEGS, RIVER } from './data';
import type { Pt } from './data';
import { fbm, hash, matAt, noise, raise, set, shade, tone } from './pixels';
import { clearance } from './terrain';
import type { Land } from './world';
import { city } from './city';
import { coast } from './coast';
import { sky } from './sky';
import { north } from './north';

/** Points every half pixel along a polyline, bent a little by noise so it never runs ruler-straight. */
export const along = (path: readonly Pt[], wobble: number, seed: number): Pt[] => {
  const out: Pt[] = [];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2);
    for (let k = 0; k < n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n;
      const y = a.y + ((b.y - a.y) * k) / n;
      out.push({
        x: x + (noise(x, y, 11, seed) - 0.5) * wobble,
        y: y + (noise(x, y, 11, seed + 1) - 0.5) * wobble,
      });
    }
  }
  return out;
};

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

/** Where the woods grow: moist land, clear of the paths and the nodes. */
const wooded = ({ p, at }: Land, x: number, y: number) => {
  if (at(x, y) != 'land' || matAt(p, x, y) == 'rock' || matAt(p, x, y) == 'water') {
    return false;
  }
  const wood = fbm(x, y, 34, 11, 3) + (fbm(x, y, 46, 7, 3) - 0.5) * 0.5;
  if (wood < 0.6) {
    return false;
  }
  const c = clearance({ x, y });
  return c.path >= 7 && c.node >= 18;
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

/** Dirt roads under the paths on open ground, a bridge where they cross water. */
const roads = ({ p, at }: Land) => {
  LEGS.forEach((leg, l) => {
    for (const q of along(leg, 0, 70 + l)) {
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          const g = at(q.x + i, q.y + j);
          const m = matAt(p, q.x + i, q.y + j);
          if (g != 'land' && g != 'sand' && g != 'ash') {
            continue;
          }
          if (m == 'water') {
            set(p, q.x + i, q.y + j, 'concrete', Math.abs(i) + Math.abs(j) > 0 ? 2 : 4);
            raise(p, q.x + i, q.y + j, 1);
          } else if (g == 'sand') {
            // A duckboard track over the sand: dark planks, so the path's light dots read on it.
            const edge = Math.abs(j) == 1 || Math.abs(i) == 1;
            const seam = (q.x + i) % 3 == 0;
            tone(p, q.x + i, q.y + j, 'brick', edge ? 0.12 : seam ? 0.2 : 0.38);
          } else if (m != 'concrete') {
            const edge = Math.abs(i) + Math.abs(j) > 0;
            const mat = g == 'ash' ? 'rock' : 'soil';
            tone(
              p,
              q.x + i,
              q.y + j,
              mat,
              (edge ? 0.35 : 0.6) + (hash(q.x + i, q.y + j, 71) - 0.5) * 0.3,
            );
          }
        }
      }
    }
  });
};

/** Lays every site; returns the spots the animation lights. */
export const sites = (land: Land): { windows: Pt[]; lava: Pt[] } => {
  river(land);
  woods(land);
  roads(land);
  const windows = city(land);
  coast(land);
  sky(land);
  const lava = north(land);
  return { windows, lava };
};
