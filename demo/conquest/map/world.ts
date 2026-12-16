// The planet, painted once per page: each pixel's ground lit by the relief from the top left, the
// sea by its depth, the stars and the air along the rim; then the sites and the woods on top
// (sites.ts), their cast shadows, and the spots the ambient animation lights.
import { H, RIM_GLOW, SPACE, W } from './data';
import type { Pt } from './data';
import { dither, fbm, hash, noise, pixels, set, shadows, tone } from './pixels';
import type { Pixels } from './pixels';
import { coastY, groundAt, heightAt } from './terrain';
import type { Ground } from './terrain';
import type { Swirl } from './rift';
import { sites } from './sites';

/** What the sites hand back for the ambient animation. */
export interface Moving {
  /** Lit windows and lights, going on and off. */
  windows: Pt[];
  /** Red beacons on the towers and the palace, blinking. */
  beacons: Pt[];
  /** Lava pixels that flicker. */
  lava: Pt[];
  /** Embers rising in the rift. */
  embers: Pt[];
  /** The rift's rim, its highlights swirling round. */
  swirl: Swirl[];
}

export interface World extends Moving {
  /** The still map: ground and sites, no path, node or hero. */
  base: Pixels;
  /** Spots of open sea that glint in turn. */
  glints: Pt[];
  /** Stars that twinkle. */
  stars: Pt[];
}

/** What the painters share: the buffer, each pixel's ground and height, its light. */
export interface Land {
  p: Pixels;
  at: (x: number, y: number) => Ground;
  /** The relief's light at a pixel, about 0 to 1, 0.5 on the flat. */
  light: (x: number, y: number) => number;
}

const paintSea = (p: Pixels, x: number, y: number) => {
  const depth = y - coastY(x);
  // Long swells, broken by noise: a faint wave texture over the depth bands.
  const swell = 0.12 * Math.sin(x / 3.1 + y * 1.3 + noise(x, y, 9, 21) * 5);
  if (depth < 1.2 + noise(x, y, 4, 22) * 1.5) {
    tone(p, x, y, 'foam', 0.4 + swell * 2 + noise(x, y, 3, 23) * 0.5);
  } else if (depth < 8) {
    tone(p, x, y, 'shallow', 0.85 - depth / 10 + swell);
  } else if (depth < 18) {
    tone(p, x, y, 'sea', 0.9 - (depth - 8) / 14 + swell);
  } else {
    tone(p, x, y, 'deep', 0.75 - (depth - 18) / 30 + swell);
  }
};

const paintLand = (p: Pixels, x: number, y: number, h: number, light: number) => {
  const grain = (hash(x, y, 31) - 0.5) * 0.18 + (noise(x, y, 3, 32) - 0.5) * 0.2;
  const moist = fbm(x, y, 46, 7, 3);
  if (h > 0.72 + noise(x, y, 6, 33) * 0.1) {
    tone(p, x, y, 'rock', light + grain);
  } else if (moist < 0.4 + noise(x, y, 5, 34) * 0.05) {
    tone(p, x, y, 'dry', light * 0.9 + grain);
  } else {
    tone(p, x, y, 'grass', light * 0.95 + grain);
  }
};

const build = (): World => {
  const p = pixels(W, H);
  const heights = new Float32Array(W * H);
  const grounds: Ground[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      grounds.push(groundAt(x, y));
      heights[y * W + x] = heightAt(x, y);
    }
  }
  const clampX = (x: number) => Math.min(W - 1, Math.max(0, Math.round(x)));
  const clampY = (y: number) => Math.min(H - 1, Math.max(0, Math.round(y)));
  const at = (x: number, y: number): Ground => grounds[clampY(y) * W + clampX(x)];
  const hAt = (x: number, y: number) => heights[clampY(y) * W + clampX(x)];
  // Ground rising towards the bottom right faces the light.
  const light = (x: number, y: number) =>
    0.55 + 10 * (hAt(x + 1, y) - hAt(x - 1, y) + hAt(x, y + 1) - hAt(x, y - 1));
  const glints: Pt[] = [];
  const stars: Pt[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const g = at(x, y);
      if (g == 'space') {
        // A faint band of the galaxy behind the stars.
        tone(p, x, y, 'space', fbm(x + y * 0.6, y - x * 0.3, 40, 41) * 1.1 - 0.15);
        const r = hash(x, y, 1);
        if (r < 0.004) {
          stars.push({ x, y });
        }
      } else if (g == 'sea') {
        paintSea(p, x, y);
        if (y - coastY(x) > 8 && hash(x, y, 2) < 0.005) {
          glints.push({ x, y });
        }
      } else if (g == 'sand') {
        const fromSea = coastY(x) - y;
        // Wet sand by the water, dry sand above it with wind ripples.
        if (fromSea < 3 + noise(x, y, 5, 24) * 2) {
          tone(p, x, y, 'wet', 0.4 + noise(x, y, 3, 25) * 0.5);
        } else {
          const ripple = 0.08 * Math.sin(x / 2 + noise(x, y, 8, 26) * 6);
          tone(
            p,
            x,
            y,
            'sand',
            0.25 + Math.min(1, fromSea / 10) * 0.45 + ripple + (hash(x, y, 27) - 0.5) * 0.15,
          );
        }
      } else if (g == 'ash') {
        tone(p, x, y, 'ash', light(x, y) * 1.05 - 0.05 + (hash(x, y, 4) - 0.5) * 0.2);
      } else if (g == 'land') {
        paintLand(p, x, y, hAt(x, y), light(x, y));
      } else {
        // The sites lay their own ground (sites.ts); a dark base till then.
        set(p, x, y, 'asphalt', 1);
      }
    }
  }
  const lit = sites({ p, at, light });
  shadows(p, 3);
  // The air along the planet's rim: bright at the edge, fading onto the ground and into space.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = Math.hypot(x - SPACE.x, y - SPACE.y) - SPACE.r;
      if (d >= -3 && d < RIM_GLOW) {
        const v = d < 0 ? 0.35 + d * 0.1 : 1 - d / RIM_GLOW;
        if (dither(v * 0.9 + 0.1, 8, x, y) > (d < 0 ? 2 : 3)) {
          tone(p, x, y, 'air', v);
        }
      }
    }
  }
  return { base: p, glints, stars, ...lit };
};

let built: World | undefined;

/** The world, built on first use and kept: it does not depend on the campaign. */
export const world = (): World => (built ??= build());
