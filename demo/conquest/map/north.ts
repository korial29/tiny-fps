// The north of the map: Seraphfall's rift (rift.ts), and the dictator's palace on his volcano, a
// high-tech fortress in his colours: metal walls, towers under gold spires with red beacons, a
// keep under a tall spire, a landing pad, a lit gate with red banners. The place of power, cold
// and clean, not another inferno.
import { PALACE_SITE } from './data';
import type { Material, Pt } from './data';
import { hash, raise, set, tone } from './pixels';
import type { Pixels } from './pixels';
import { prism } from './relief';
import { rift } from './rift';
import type { Swirl } from './rift';
import type { Land } from './world';

/** What moves in the north: lava, embers, the rift's swirl, beacons and lights. */
export interface North {
  lava: Pt[];
  embers: Pt[];
  swirl: Swirl[];
  beacons: Pt[];
  lights: Pt[];
}

/**
 * A spire standing on (cx, base), r wide at its foot and h tall: its west half lit, its east half
 * shaded, so it reads as a cone and not a ball.
 */
const spire = (p: Pixels, cx: number, base: number, r: number, h: number, m: Material) => {
  for (let j = 0; j <= h; j++) {
    const half = (r * j) / h;
    for (let i = -Math.ceil(half); i <= Math.ceil(half); i++) {
      if (Math.abs(i) > half + 0.4) {
        continue;
      }
      const v = i < 0 ? 0.85 : i == 0 ? 0.65 : 0.3;
      tone(p, cx + i, base - h + j, m, v - (j / h) * 0.15 + (hash(cx + i, j, 121) - 0.5) * 0.08);
      raise(p, cx + i, base - h + j, Math.max(1, Math.round((h - j) * 0.8)));
    }
  }
};

/** The landing pad: a concrete disc, a lit ring and an H. */
const helipad = (p: Pixels, cx: number, cy: number, lights: Pt[]) => {
  for (let j = -6; j <= 6; j++) {
    for (let i = -6; i <= 6; i++) {
      const d = Math.hypot(i, j * 1.2);
      if (d <= 6.5) {
        tone(p, cx + i, cy + j, 'concrete', 0.65 + (i + j < 0 ? 0.1 : 0));
      }
      if (Math.abs(d - 5.3) < 0.5 && (i + j) % 2 == 0) {
        set(p, cx + i, cy + j, 'light', 3);
        lights.push({ x: cx + i, y: cy + j });
      }
    }
  }
  for (let j = -2; j <= 2; j++) {
    set(p, cx - 2, cy + j, 'white', 3);
    set(p, cx + 2, cy + j, 'white', 3);
  }
  set(p, cx - 1, cy, 'white', 3);
  set(p, cx, cy, 'white', 3);
  set(p, cx + 1, cy, 'white', 3);
};

type Part = [
  x: number,
  y: number,
  w: number,
  d: number,
  h: number,
  kind: 'wall' | 'tower' | 'keep',
];

/** The dictator's fortress, its gate at the node. */
const palace = (p: Pixels, out: North) => {
  const n = PALACE_SITE;
  const cx = n.x;
  const front = n.y - 10;
  const back = front - 40;
  const west = cx - 38;
  const east = cx + 36;
  // The courtyard: metal plates in a grid.
  for (let y = back; y < front; y++) {
    for (let x = west; x < east; x++) {
      const seam = (x - west) % 6 == 0 || (y - back) % 5 == 0;
      tone(p, x, y, 'metal', seam ? 0.3 : 0.5 + (hash(x, y, 122) - 0.5) * 0.08);
    }
  }
  helipad(p, east - 13, front - 18, out.lights);
  const parts: Part[] = [[west, back, east - west + 2, 3, 9, 'wall']];
  for (let y = back + 3; y < front; y += 4) {
    parts.push([west - 1, y, 3, 4, 9, 'wall'], [east - 1, y, 3, 4, 9, 'wall']);
  }
  parts.push([cx - 17, back + 8, 30, 15, 18, 'keep']);
  for (const [x, y] of [
    [west - 5, back - 5],
    [east - 5, back - 5],
    [west - 5, front - 6],
    [east - 5, front - 6],
  ]) {
    parts.push([x, y, 10, 10, 14, 'tower']);
  }
  parts.push(
    [west, front, cx - 6 - west, 3, 9, 'wall'],
    [cx + 6, front, east + 2 - cx - 6, 3, 9, 'wall'],
  );
  parts.sort((a, b) => a[1] + a[3] - (b[1] + b[3]));
  for (const [x, y, w, d, h, kind] of parts) {
    prism(p, x, y, w, d, h, 'metal', 0.05, 0.05, 1, 0.8);
    const top = y - h;
    if (kind == 'tower') {
      spire(p, x + 5, top + 6, 4, 13, 'bronze');
      out.beacons.push({ x: x + 5, y: top + 6 - 14 });
    } else if (kind == 'keep') {
      spire(p, cx - 2, top + 9, 7, 24, 'metal');
      set(p, cx - 2, top + 9 - 25, 'bronze', 5);
      out.beacons.push({ x: cx - 2, y: top + 9 - 26 });
      // A red band, the dictator's colour, round the keep's face.
      for (let i = 0; i < w; i++) {
        tone(p, x + i, y + d - Math.round(h * 0.6), 'steel', 0.7);
      }
    } else {
      // Lights along the wall tops.
      for (let i = 1; i < w; i += 5) {
        set(p, x + i, top + 1, 'light', 3);
        out.lights.push({ x: x + i, y: top + 1 });
      }
    }
  }
  // The gate, lit from within, under a gold lintel.
  for (let j = 0; j < 8; j++) {
    for (let i = -5; i <= 5; i++) {
      tone(p, cx + i, front + 2 - j, 'light', 0.95 - j * 0.06 - (Math.abs(i) == 5 ? 0.4 : 0));
    }
  }
  for (let i = -6; i <= 6; i++) {
    tone(p, cx + i, front - 6, 'bronze', 0.9);
  }
  // Red banners with a gold stripe down the front wall.
  for (const bx of [west + 6, west + 18, east - 20, east - 8]) {
    for (let j = 0; j < 8; j++) {
      set(p, bx, front - 6 + j, 'steel', j == 0 ? 3 : 2);
      set(p, bx + 1, front - 6 + j, 'bronze', 4);
      set(p, bx + 2, front - 6 + j, 'steel', j == 7 ? 0 : 1);
    }
  }
};

/** Paints the rift and the palace; returns what moves in them. */
export const north = (land: Land): North => {
  const out: North = { ...rift(land.p), beacons: [], lights: [] };
  palace(land.p, out);
  return out;
};
