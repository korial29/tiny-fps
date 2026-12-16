// The planet's ground, painted once per page: each pixel's ground in its colours, the edges
// between grounds, and the spots the ambient animation lights (sea glints, stars). The landmarks
// go on top (landmarks.ts).
import { H, PAL, RIM_GLOW, SPACE, W } from './data';
import type { Pt } from './data';
import { hash, pixels, rect, set } from './pixels';
import type { Pixels } from './pixels';
import { coastY, groundAt, STREET, STREETS_X, STREETS_Y, VOLCANO } from './terrain';
import type { Ground } from './terrain';
import { landmarks } from './landmarks';

export interface World {
  /** The still map: ground and landmarks, no path, node or hero. */
  base: Pixels;
  /** Spots of open sea that glint in turn. */
  glints: Pt[];
  /** Stars that twinkle. */
  stars: Pt[];
  /** Highline's windows, lit in turn. */
  windows: Pt[];
  /** Lava pixels that flicker. */
  lava: Pt[];
}

const inStreet = (v: number, centres: readonly number[]) =>
  centres.some(c => v >= c - STREET / 2 && v < c + STREET / 2);

const paintSea = (p: Pixels, x: number, y: number) => {
  const depth = y - coastY(x);
  const checker = (x + y) & 1;
  let c: string = depth < 1 ? PAL.foam : depth < 3 ? PAL.seaLight : PAL.sea;
  if (depth >= 3 && depth < 5 && checker) {
    c = PAL.seaLight;
  } else if (depth >= 12 && (depth >= 15 || checker)) {
    c = PAL.seaDeep;
  }
  set(p, x, y, c);
};

const paintGrass = (p: Pixels, x: number, y: number) => {
  // Broad patches, light and dark, dithered at their edges.
  const n = Math.sin(x / 13 + Math.sin(y / 17)) + Math.sin(y / 9 + x / 23);
  const checker = (x + y) & 1;
  let c: string = PAL.grass;
  if (n > 1.25 || (n > 1.05 && checker)) {
    c = PAL.grassLight;
  } else if (n < -1.3 || (n < -1.1 && checker)) {
    c = PAL.grassDark;
  }
  set(p, x, y, c);
};

const paintRuin = (p: Pixels, x: number, y: number) => {
  const row = Math.floor(y / 4);
  const joint = y % 4 == 0 || (x + (row & 1) * 3) % 6 == 0;
  set(
    p,
    x,
    y,
    joint
      ? PAL.stoneDark
      : hash(x, y, 5) < 0.05
        ? PAL.moss
        : hash(x, y, 6) < 0.06
          ? PAL.stoneLight
          : PAL.stone,
  );
};

const paintCity = (p: Pixels, x: number, y: number) => {
  if (inStreet(x, STREETS_X) || inStreet(y, STREETS_Y)) {
    // A dashed centre line along each street, none at the crossings.
    const alongX = inStreet(y, STREETS_Y) && !inStreet(x, STREETS_X);
    const alongY = inStreet(x, STREETS_X) && !inStreet(y, STREETS_Y);
    const line =
      (alongX && STREETS_Y.some(c => y == c) && x % 4 < 2) ||
      (alongY && STREETS_X.some(c => x == c) && y % 4 < 2);
    set(p, x, y, line ? PAL.streetLine : PAL.street);
  } else {
    set(p, x, y, PAL.towerDark);
  }
};

const paintPad = (p: Pixels, x: number, y: number, edge: boolean) =>
  set(p, x, y, edge ? PAL.concreteDark : (x >> 2) % 2 == (y >> 2) % 2 ? PAL.concrete : '#7f8186');

const build = (): World => {
  const p = pixels(W, H);
  const glints: Pt[] = [];
  const stars: Pt[] = [];
  const grounds: Ground[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      grounds.push(groundAt(x, y));
    }
  }
  const at = (x: number, y: number): Ground =>
    grounds[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const g = at(x, y);
      if (g == 'space') {
        const r = hash(x, y, 1);
        set(p, x, y, r < 0.006 ? PAL.star : r < 0.02 ? PAL.starDim : PAL.space);
        if (r < 0.006) {
          stars.push({ x, y });
        }
      } else if (g == 'sea') {
        paintSea(p, x, y);
        if (y - coastY(x) > 6 && hash(x, y, 2) < 0.012) {
          glints.push({ x, y });
        }
      } else if (g == 'sand') {
        // The beach's top is the shade under the grass's lip.
        const lip = at(x, y - 1) != 'sand' && at(x, y - 1) != 'sea';
        set(p, x, y, lip ? PAL.sandDark : hash(x, y, 3) < 0.07 ? PAL.sandDark : PAL.sand);
      } else if (g == 'ash') {
        // Ridges running down from the palace, a few loose stones.
        const a = Math.atan2(y - VOLCANO.y, x - VOLCANO.x);
        const r = Math.hypot((x - VOLCANO.x) / VOLCANO.rx, (y - VOLCANO.y) / VOLCANO.ry);
        const ridge = Math.sin(a * 9 + r * 4) > 0.75 - ((x + y) & 1) * 0.12;
        set(
          p,
          x,
          y,
          ridge && r > 0.35 ? PAL.ashLight : hash(x, y, 4) < 0.04 ? PAL.ashLight : PAL.ash,
        );
      } else if (g == 'ruin') {
        paintRuin(p, x, y);
      } else if (g == 'city') {
        paintCity(p, x, y);
      } else if (g == 'pad') {
        paintPad(
          p,
          x,
          y,
          at(x - 1, y) != 'pad' ||
            at(x + 1, y) != 'pad' ||
            at(x, y - 1) != 'pad' ||
            at(x, y + 1) != 'pad',
        );
      } else {
        paintGrass(p, x, y);
        // A dark lip where grass meets another ground.
        const n = [at(x, y + 1), at(x, y - 1), at(x + 1, y), at(x - 1, y)];
        if (n.some(o => o == 'sand' || o == 'ash' || o == 'ruin' || o == 'city')) {
          set(p, x, y, PAL.grassDark);
        }
      }
    }
  }
  // The planet's limb: a bright edge, then a dithered glow onto the ground.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = Math.hypot(x - SPACE.x, y - SPACE.y) - SPACE.r;
      if (d >= 0 && d < 1) {
        set(p, x, y, PAL.rimHi);
      } else if (d >= 1 && d < 2) {
        set(p, x, y, PAL.rim);
      } else if (d >= 2 && d < RIM_GLOW && (x + y) & 1) {
        set(p, x, y, PAL.rim);
      }
    }
  }
  // Waves: short light dashes on the open sea.
  for (let y = 0; y < H; y += 3) {
    for (let x = 0; x < W; x += 7) {
      const wx = x + Math.floor(hash(x, y, 7) * 5);
      if (at(wx, y) == 'sea' && y - coastY(wx) > 5 && hash(x, y, 8) < 0.45) {
        rect(p, wx, y, 3, 1, PAL.seaLight);
      }
    }
  }
  const { windows, lava } = landmarks(p, at);
  return { base: p, glints, stars, windows, lava };
};

let built: World | undefined;

/** The world, built on first use and kept: it does not depend on the campaign. */
export const world = (): World => (built ??= build());
