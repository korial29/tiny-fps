// Highline from above: a grid of streets with their sidewalks, each block cut into lots, each
// lot a building of its own height. Its roof has a lit parapet and machines (vents, cooling
// units, tanks, antennas); its south face shows a band of windows, some lit; it casts its shadow.
import { NODES } from './data';
import type { Material } from './data';
import type { Pt } from './data';
import { hash, noise, raise, rect, set, tone } from './pixels';
import type { Pixels } from './pixels';
import { STREET, STREETS_X, STREETS_Y } from './terrain';
import type { Land } from './world';

const ROOFS: readonly Material[] = ['roof', 'roof', 'roof', 'brick', 'copper', 'concrete'];

const inBand = (v: number, centres: readonly number[]) =>
  centres.some(c => v >= c - STREET / 2 && v < c + STREET / 2);

/** The streets: asphalt with a faint centre line, sidewalks along the blocks. */
const streets = (p: Pixels) => {
  const x0 = STREETS_X[0] - 2;
  const x1 = STREETS_X[STREETS_X.length - 1] + 1;
  const y0 = STREETS_Y[0] - 2;
  const y1 = STREETS_Y[STREETS_Y.length - 1] + 1;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const sx = inBand(x, STREETS_X);
      const sy = inBand(y, STREETS_Y);
      if (sx || sy) {
        const line =
          (sy && !sx && STREETS_Y.includes(y) && x % 6 < 3) ||
          (sx && !sy && STREETS_X.includes(x) && y % 6 < 3);
        set(p, x, y, 'asphalt', line ? 4 : 2 + (hash(x, y, 81) < 0.15 ? 1 : 0));
      } else {
        set(p, x, y, 'walk', 2);
      }
    }
  }
};

/** One building on the lot [x, x + w) x [y, y + h), `tall` pixels high. */
const building = (
  p: Pixels,
  x: number,
  y: number,
  w: number,
  h: number,
  tall: number,
  seed: number,
  windows: Pt[],
) => {
  const roofM = ROOFS[Math.floor(hash(seed, 1) * ROOFS.length)];
  const face = Math.min(h - 3, Math.max(1, Math.round(tall / 3)));
  const roofH = h - face;
  const base = 0.4 + hash(seed, 2) * 0.25;
  for (let j = 0; j < roofH; j++) {
    for (let i = 0; i < w; i++) {
      // The parapet: lit on the top and left edges, in shade on the others.
      const edge = j == 0 || i == 0 ? 0.3 : j == roofH - 1 || i == w - 1 ? -0.25 : 0;
      tone(p, x + i, y + j, roofM, base + edge + (noise(x + i, y + j, 3, seed) - 0.5) * 0.12);
      raise(p, x + i, y + j, tall);
    }
  }
  // The south face: dark wall, rows of windows, some lit.
  for (let j = 0; j < face; j++) {
    for (let i = 0; i < w; i++) {
      const wx = x + i;
      const wy = y + roofH + j;
      raise(p, wx, wy, tall);
      if (tall > 4 && i % 2 == 1 && i < w - 1 && hash(wx, wy, seed) < 0.3) {
        set(p, wx, wy, 'light', 1 + Math.floor(hash(wx, wy, 5) * 3));
        windows.push({ x: wx, y: wy });
      } else {
        set(p, wx, wy, roofM, 0);
      }
    }
  }
  // Roof machines, placed by the lot's own numbers.
  const spots = Math.floor((w * roofH) / 30) + 1;
  for (let k = 0; k < spots; k++) {
    const ax = x + 1 + Math.floor(hash(seed, 10 + k) * Math.max(1, w - 4));
    const ay = y + 1 + Math.floor(hash(seed, 20 + k) * Math.max(1, roofH - 4));
    const kind = hash(seed, 30 + k);
    if (kind < 0.35) {
      // A cooling unit: a light box with its fan dark.
      rect(p, ax, ay, 3, 2, 'concrete', 5);
      set(p, ax + 1, ay, 'concrete', 1);
      raise(p, ax + 2, ay + 1, tall + 1);
    } else if (kind < 0.6) {
      set(p, ax, ay, 'asphalt', 0);
      set(p, ax + 1, ay, 'asphalt', 0);
    } else if (kind < 0.8 && w > 6 && roofH > 5) {
      // A water tank: a small lit disc.
      set(p, ax + 1, ay, 'concrete', 5);
      set(p, ax, ay + 1, 'concrete', 5);
      set(p, ax + 1, ay + 1, 'concrete', 4);
      set(p, ax + 2, ay + 1, 'concrete', 3);
      set(p, ax + 1, ay + 2, 'concrete', 2);
      raise(p, ax + 2, ay + 2, tall + 2);
    } else if (tall > 5) {
      // An antenna on a tall tower: a thin mast whose shadow runs long.
      set(p, ax, ay, 'white', 2);
      raise(p, ax, ay, tall + 5);
    }
  }
};

/** A city park: lawn, paths crossing it, round tree crowns. */
const park = (p: Pixels, x: number, y: number, w: number, h: number) => {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const path = i == Math.floor(w / 2) || j == Math.floor(h / 2);
      if (path) {
        set(p, x + i, y + j, 'walk', 2);
      } else {
        tone(p, x + i, y + j, 'grass', 0.55 + (hash(x + i, y + j, 8) - 0.5) * 0.25);
      }
    }
  }
  for (let k = 0; k < 9; k++) {
    const cx = x + 2 + hash(k, 1, 85) * (w - 4);
    const cy = y + 2 + hash(k, 2, 85) * (h - 4);
    for (let j = -2; j <= 2; j++) {
      for (let i = -2; i <= 2; i++) {
        const d = Math.hypot(i, j) / 2.2;
        if (d <= 1) {
          tone(p, cx + i, cy + j, 'forest', 0.35 + (-i - j) * 0.12 + (1 - d) * 0.3);
          raise(p, cx + i, cy + j, 2);
        }
      }
    }
  }
};

/** Highline; returns its lit windows. */
export const city = ({ p }: Land): Pt[] => {
  streets(p);
  const windows: Pt[] = [];
  const node = NODES[0];
  for (let j = 0; j + 1 < STREETS_Y.length; j++) {
    for (let i = 0; i + 1 < STREETS_X.length; i++) {
      const x0 = STREETS_X[i] + 4;
      const x1 = STREETS_X[i + 1] - 3;
      const y0 = STREETS_Y[j] + 4;
      const y1 = STREETS_Y[j + 1] - 3;
      // One block is a park: lawn and trees, no building.
      if (i == 3 && j == 0) {
        park(p, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
        continue;
      }
      // Each block in one to three lots across, one or two down, split by alleys.
      const cols = 1 + Math.floor(hash(i, j, 90) * 2.5);
      const rows = y1 - y0 > 12 && hash(i, j, 91) < 0.5 ? 2 : 1;
      const lw = (x1 - x0 + 1) / cols;
      const lh = (y1 - y0 + 1) / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const lx = Math.round(x0 + c * lw);
          const ly = Math.round(y0 + r * lh);
          const w = Math.round(x0 + (c + 1) * lw) - lx - 1;
          const h = Math.round(y0 + (r + 1) * lh) - ly - 1;
          const seed = i * 97 + j * 31 + r * 7 + c;
          // Towers rise in the middle of the city, lower blocks round it.
          const centre = Math.hypot(lx - node.x, ly - node.y);
          const tall = Math.round(2 + hash(seed, 3) * 4 + Math.max(0, 6 - centre / 12));
          building(p, lx, ly, w, h, tall, seed, windows);
        }
      }
    }
  }
  return windows;
};
