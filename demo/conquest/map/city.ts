// Highline's megacity seen from above: a grid of avenues and streets with bridges over the river,
// an elevated highway across it, a downtown core of glass and steel towers with long shadows,
// mid-rise districts round it, then suburbs of small houses thinning out into the fields.
import type { Material, Pt } from './data';
import { NODES } from './data';
import { hash, matAt, noise, raise, set, tone } from './pixels';
import type { Pixels } from './pixels';
import { prism } from './relief';
import { along, density, offPath, toPath } from './terrain';
import type { Land } from './world';

/** Avenues run north-south every AVENUE pixels, streets east-west every STREET_GAP. */
const AVENUE = 24;
const AVENUE_W = 4;
const AVENUE_X = 12;
const STREET_GAP = 21;
const STREET_W = 3;
const STREET_Y = 213;

/** The elevated highway across the city and over the river, to the hills. */
const HIGHWAY: readonly Pt[] = [
  { x: 0, y: 178 },
  { x: 70, y: 172 },
  { x: 150, y: 182 },
  { x: 222, y: 168 },
  { x: 262, y: 160 },
  { x: 292, y: 162 },
];

const mod = (v: number, n: number) => ((v % n) + n) % n;
const onAvenue = (x: number) => mod(x - AVENUE_X, AVENUE) < AVENUE_W;
const onStreet = (y: number) => mod(y - STREET_Y, STREET_GAP) < STREET_W;

/** The streets, sidewalks, yards and bridges under the buildings. */
const ground = ({ p, at }: Land, lights: Pt[]) => {
  for (let y = 0; y < p.h; y++) {
    for (let x = 0; x < p.w; x++) {
      if (at(x, y) != 'city') {
        continue;
      }
      const water = matAt(p, x, y) == 'water';
      const road = onAvenue(x) || onStreet(y) || !offPath({ x, y }, 2.2);
      const d = density(x, y);
      if (road) {
        if (water) {
          // A bridge: a lit concrete deck, raised over the water.
          tone(p, x, y, 'concrete', 0.7);
          raise(p, x, y, 2);
          continue;
        }
        const centre = mod(x - AVENUE_X, AVENUE) == 1 || mod(y - STREET_Y, STREET_GAP) == 1;
        tone(p, x, y, 'asphalt', centre && (x + y) % 4 < 2 ? 0.75 : 0.35 + hash(x, y, 81) * 0.1);
        // Street lights along the kerbs.
        const kerb = mod(x - AVENUE_X, AVENUE) == 0 || mod(y - STREET_Y, STREET_GAP) == 0;
        if (kerb && (x + y) % 6 == 0 && d > 0.2) {
          set(p, x, y, 'light', 2);
          lights.push({ x, y });
        }
      } else if (!water) {
        if (d < 0.3) {
          tone(p, x, y, 'grass', 0.45 + noise(x, y, 4, 82) * 0.3);
        } else {
          tone(p, x, y, 'concrete', 0.62 + hash(x, y, 83) * 0.12);
        }
      }
    }
  }
};

/** The elevated highway: a concrete deck with lane marks, standing 3 high. */
const highway = ({ p, at }: Land) => {
  for (const q of along(HIGHWAY, 0, 90)) {
    for (let j = -2; j <= 2; j++) {
      const x = Math.round(q.x);
      const y = Math.round(q.y + j);
      const g = at(x, y);
      if (g != 'city' && g != 'land') {
        continue;
      }
      const edge = Math.abs(j) == 2;
      const lane = j == 0 && x % 5 < 3;
      tone(p, x, y, edge ? 'concrete' : 'asphalt', edge ? 0.85 : lane ? 0.9 : 0.5);
      raise(p, x, y, 3);
    }
  }
};

interface Building {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  roof: Material;
  face: Material;
}

/** Whether a lot is free to build on: in the city or the fields, dry, off the paths and the highway. */
const free = ({ p, at }: Land, b: Building) => {
  const want = b.h > 2 ? 'city' : at(b.x, b.y) == 'city' ? 'city' : 'land';
  for (const [i, j] of [
    [0, 0],
    [b.w - 1, 0],
    [0, b.d - 1],
    [b.w - 1, b.d - 1],
    [b.w >> 1, b.d >> 1],
  ]) {
    const q = { x: b.x + i, y: b.y + j };
    if (at(q.x, q.y) != want || matAt(p, q.x, q.y) == 'water' || !offPath(q, 3)) {
      return false;
    }
    if (toPath(q, HIGHWAY) < 4.5 || Math.hypot(q.x - NODES[0].x, q.y - NODES[0].y) < 9) {
      return false;
    }
  }
  return true;
};

/** Downtown: one to four towers a block, taller towards the core. */
const towers = (out: Building[], bx: number, by: number, bw: number, bd: number, d: number) => {
  const seed = hash(bx, by, 84);
  // The core: one great tower a block.
  const core = d > 0.85;
  const lw = Math.floor(bw / (core || seed < 0.3 ? 1 : 2));
  const ld = Math.floor(bd / (core || seed < 0.6 ? 1 : 2));
  for (let j = 0; j + ld <= bd; j += ld) {
    for (let i = 0; i + lw <= bw; i += lw) {
      const x = bx + i + 1;
      const y = by + j + 1;
      const r = hash(x, y, 85);
      const h = Math.round(16 + (d - 0.62) * 110 * (0.5 + r) + r * 10);
      const glass = r < 0.6;
      // Each tower stands back from its lot's edges, on a plaza its shadow falls across.
      out.push({
        x: x + 1,
        y: y + 1,
        w: lw - 4,
        d: ld - 4,
        h,
        roof: glass ? 'roof' : 'concrete',
        face: glass ? 'glass' : 'metal',
      });
    }
  }
};

/** Mid-rise districts: blocks of flats and offices. */
const flats = (out: Building[], bx: number, by: number, bw: number, bd: number, d: number) => {
  const lw = Math.floor(bw / (hash(bx, by, 84) < 0.5 ? 2 : 3));
  const ld = Math.floor(bd / 2);
  for (let j = 0; j + ld <= bd; j += ld) {
    for (let i = 0; i + lw <= bw; i += lw) {
      const x = bx + i + 1;
      const y = by + j + 1;
      const r = hash(x, y, 86);
      const roof: Material =
        r < 0.3 ? 'brick' : r < 0.55 ? 'roof' : r < 0.8 ? 'concrete' : 'copper';
      out.push({
        x,
        y,
        w: lw - 1,
        d: ld - 1,
        h: Math.round(4 + d * 14 * (0.4 + r)),
        roof,
        face: roof,
      });
    }
  }
};

/** Suburbs: small houses in their yards, fewer towards the edge. */
const suburb = (out: Building[], bx: number, by: number, bw: number, bd: number, d: number) => {
  for (let j = 1; j + 4 <= bd; j += 6) {
    for (let i = 1; i + 4 <= bw; i += 6) {
      const x = bx + i;
      const y = by + j;
      if (hash(x, y, 87) < d * 3) {
        const roof: Material = hash(x, y, 88) < 0.6 ? 'brick' : 'roof';
        out.push({ x, y, w: 4, d: 3, h: 2, roof, face: roof });
      }
    }
  }
};

/** Splits each block into lots by its density and picks a building for each. */
const plan = (land: Land): Building[] => {
  const out: Building[] = [];
  const bw = AVENUE - AVENUE_W;
  const bd = STREET_GAP - STREET_W;
  for (let by = STREET_Y + STREET_W - STREET_GAP * 5; by < land.p.h; by += STREET_GAP) {
    for (let bx = AVENUE_X + AVENUE_W - AVENUE; bx < land.p.w; bx += AVENUE) {
      const d = density(bx + bw / 2, by + bd / 2);
      if (d > 0.62) {
        towers(out, bx, by, bw, bd, d);
      } else if (d > 0.3) {
        flats(out, bx, by, bw, bd, d);
      } else if (d > 0.1) {
        suburb(out, bx, by, bw, bd, d);
      }
    }
  }
  // A few houses scattered past the suburbs, in the fields.
  for (let k = 0; k < 900; k++) {
    const x = Math.floor(hash(k, 1, 93) * land.p.w);
    const y = Math.floor(hash(k, 2, 93) * land.p.h);
    const d = density(x, y);
    if (d > 0.04 && d < 0.14) {
      const roof: Material = hash(k, 3, 93) < 0.6 ? 'brick' : 'roof';
      out.push({ x, y, w: 3, d: 2, h: 2, roof, face: roof });
    }
  }
  return out.filter(b => b.w > 1 && b.d > 1 && free(land, b));
};

/** A house: its roof lit on the north slope, shaded on the south. */
const house = (p: Pixels, b: Building) => {
  prism(p, b.x, b.y, b.w, b.d, b.h, b.roof, 0, 0, 1, 0.8);
  for (let i = 0; i < b.w; i++) {
    tone(p, b.x + i, b.y - b.h, b.roof, 0.95);
    tone(p, b.x + i, b.y - b.h + b.d - 1, b.roof, 0.45);
  }
};

/** A building: its volume, its south face's windows, roof machines, a beacon on the tallest. */
const building = (p: Pixels, b: Building, windows: Pt[], beacons: Pt[]) => {
  if (b.h <= 2) {
    house(p, b);
    return;
  }
  const tower = b.h > 12;
  const lean = tower ? 0.4 : 0.45;
  prism(p, b.x, b.y, b.w, b.d, b.h, b.roof, 0, 0, lean, tower ? 0.55 : 0.7);
  const fh = Math.round(b.h * lean);
  const top = b.y - fh;
  // The south face in its own material, with rows of windows.
  for (let j = 0; j < fh; j++) {
    for (let i = 0; i < b.w; i++) {
      const x = b.x + i;
      const y = b.y + b.d - fh + j;
      const window = j % 2 == 1 && i % 2 == 1 && i < b.w - 1 && j < fh - 1;
      if (!window) {
        tone(p, x, y, b.face, 0.32 + (i == 0 ? 0.08 : 0) - (j / fh) * 0.1);
      } else if (hash(x, y, 89) < (tower ? 0.4 : 0.28)) {
        set(p, x, y, 'light', 2 + (hash(x, y, 90) < 0.3 ? 1 : 0));
        windows.push({ x, y });
      } else {
        set(p, x, y, b.face, 1);
      }
    }
  }
  // A roof machine: an AC unit and its shadow.
  if (b.w > 4 && b.d > 3) {
    const ax = b.x + 1 + Math.floor(hash(b.x, b.y, 91) * (b.w - 3));
    const ay = top + 1 + Math.floor(hash(b.x, b.y, 92) * (b.d - 2));
    set(p, ax, ay, 'concrete', 6);
    set(p, ax + 1, ay, 'concrete', 3);
    set(p, ax + 1, ay + 1, 'asphalt', 0);
  }
  if (b.h > 30) {
    // The tallest carry a mast and a red beacon.
    const mx = b.x + (b.w >> 1);
    const my = top + (b.d >> 1);
    set(p, mx, my, 'metal', 7);
    set(p, mx, my - 1, 'metal', 5);
    beacons.push({ x: mx, y: my - 2 });
  }
};

/** Paints the megacity; returns its lit windows and street lights, and its towers' beacons. */
export const city = (land: Land): { windows: Pt[]; beacons: Pt[] } => {
  const windows: Pt[] = [];
  const beacons: Pt[] = [];
  ground(land, windows);
  highway(land);
  const buildings = plan(land);
  buildings.sort((a, b) => a.y + a.d - (b.y + b.d));
  for (const b of buildings) {
    building(land.p, b, windows, beacons);
  }
  return { windows, beacons };
};
