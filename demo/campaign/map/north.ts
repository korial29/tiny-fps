// The north of the map: Seraphfall's ruined cathedral seen from above, and the dictator's palace
// on its volcano, lava running down the gullies away from the roads.
import { NODES } from './data';
import type { Material, Pt } from './data';
import { hash, matAt, noise, raise, set, shade, tone } from './pixels';
import type { Pixels } from './pixels';
import { blob, heightAt, offPath, RUINS, VOLCANO } from './terrain';
import type { Land } from './world';

/** A wall or a pillar's top, `tall` high: lit on its top left edge, shaded on its bottom right. */
const block = (
  p: Pixels,
  x: number,
  y: number,
  w: number,
  h: number,
  m: Material,
  base: number,
  tall: number,
) => {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const edge = i == 0 || j == 0 ? 0.25 : i == w - 1 || j == h - 1 ? -0.2 : 0;
      tone(p, x + i, y + j, m, base + edge + (hash(x + i, y + j, 9) - 0.5) * 0.12);
      raise(p, x + i, y + j, tall);
    }
  }
};

/** Seraphfall: worn paving, then a cathedral's broken walls, its pillars, apse and west tower. */
const ruins = ({ p }: Land) => {
  for (let y = RUINS.y - RUINS.ry - 3; y <= RUINS.y + RUINS.ry + 3; y++) {
    for (let x = RUINS.x - RUINS.rx - 3; x <= RUINS.x + RUINS.rx + 3; x++) {
      const b = blob(x, y, RUINS, 4);
      if (b >= 1) {
        continue;
      }
      // Flagstones in courses, grass in the joints, worn to soil towards the edge.
      const row = Math.floor(y / 4);
      const joint = (y % 4 == 0 || (x + (row % 2) * 3) % 6 == 0) && hash(x, y, 7) < 0.6;
      const worn = noise(x, y, 7, 3) + b * 0.6 > 0.92;
      if (worn) {
        tone(p, x, y, noise(x, y, 4, 8) < 0.5 ? 'grass' : 'soil', 0.35 + hash(x, y, 2) * 0.3);
      } else if (joint) {
        set(p, x, y, hash(x, y, 4) < 0.5 ? 'moss' : 'stone', hash(x, y, 4) < 0.5 ? 1 : 3);
      } else {
        tone(
          p,
          x,
          y,
          'stone',
          0.55 + (noise(x, y, 5, 5) - 0.5) * 0.25 + (hash(x, y, 6) - 0.5) * 0.08,
        );
      }
    }
  }
  const cx = NODES[3].x;
  const cy = RUINS.y - 8;
  const broken = (x: number, y: number) => noise(x, y, 6, 12) < 0.33;
  // The nave's walls, west to east, and the transept's, broken in places.
  for (let x = cx - 30; x <= cx + 26; x++) {
    for (const y of [cy - 9, cy + 7]) {
      if (!broken(x, y) && (x < cx - 6 || x > cx + 6)) {
        block(
          p,
          x,
          y,
          1,
          3,
          'stone',
          0.6 + hash(x, y, 16) * 0.2,
          3 + Math.floor(noise(x, y, 5, 17) * 5),
        );
      }
    }
  }
  for (let y = cy - 18; y <= cy + 16; y++) {
    for (const x of [cx - 7, cx + 5]) {
      if (!broken(x, y) && (y < cy - 9 || y > cy + 9)) {
        block(
          p,
          x,
          y,
          3,
          1,
          'stone',
          0.6 + hash(x, y, 16) * 0.2,
          3 + Math.floor(noise(x, y, 5, 17) * 5),
        );
      }
    }
  }
  // The apse: a half ring at the east end.
  for (let a = -Math.PI / 2; a <= Math.PI / 2; a += 0.06) {
    const x = cx + 26 + Math.cos(a) * 8;
    const y = cy + Math.sin(a) * 7.5;
    if (!broken(x, y)) {
      block(p, Math.round(x), Math.round(y), 2, 2, 'stone', 0.65, 4);
    }
  }
  // Pillars in two rows down the nave, some fallen and lying across it.
  for (let x = cx - 26; x <= cx + 20; x += 6) {
    for (const y of [cy - 4, cy + 3]) {
      if (hash(x, y, 13) < 0.25) {
        for (let k = 0; k < 5; k++) {
          set(p, x + k, y + (k >> 1) * (y < cy ? 1 : -1), 'stone', 5);
          raise(p, x + k, y + (k >> 1) * (y < cy ? 1 : -1), 1);
        }
      } else if (Math.abs(x - cx) > 6) {
        block(p, x, y, 2, 2, 'stone', 0.75, 3 + Math.floor(hash(x, y, 14) * 4));
      }
    }
  }
  // The west tower, still standing: its long shadow falls across the paving.
  block(p, cx - 38, cy - 4, 7, 7, 'stone', 0.9, 16);
  set(p, cx - 34, cy - 2, 'stone', 1);
  // Rubble.
  for (let k = 0; k < 40; k++) {
    const x = cx - 40 + Math.floor(hash(k, 1, 15) * 84);
    const y = cy - 20 + Math.floor(hash(k, 2, 15) * 40);
    if (matAt(p, x, y) == 'stone' && offPath({ x, y }, 3)) {
      set(p, x, y, 'stone', 6);
      raise(p, x, y, 1);
    }
  }
};

/** Lava from a vent down the steepest way, till the slope eases: the lit core and its glow. */
const flow = (p: Pixels, start: Pt, seed: number, lava: Pt[]) => {
  let { x, y } = start;
  for (let step = 0; step < 160; step++) {
    const gx = heightAt(x + 1, y) - heightAt(x - 1, y);
    const gy = heightAt(x, y + 1) - heightAt(x, y - 1);
    const g = Math.hypot(gx, gy);
    if (g < 0.002 || blob(x, y, VOLCANO, 1) > 0.92) {
      break;
    }
    const wob = (noise(x, y, 8, seed) - 0.5) * 1.2;
    x -= (gx / g) * 0.7 + wob * (gy / g) * 0.7;
    y -= (gy / g) * 0.7 - wob * (gx / g) * 0.7;
    for (let j = -2; j <= 2; j++) {
      for (let i = -2; i <= 2; i++) {
        const d = Math.hypot(i, j);
        const m = matAt(p, x + i, y + j);
        if (d < 0.6) {
          tone(p, x + i, y + j, 'lava', 0.5 + hash(Math.round(x), Math.round(y), 3) * 0.35);
          lava.push({ x: Math.round(x + i), y: Math.round(y + j) });
        } else if (d < 1.5 && m != 'lava') {
          set(
            p,
            x + i,
            y + j,
            'ember',
            1 + (hash(Math.round(x + i), Math.round(y + j), 4) < 0.5 ? 1 : 0),
          );
        } else if (d < 2.3 && m != 'lava' && m != 'ember') {
          shade(p, x + i, y + j, -1);
        }
      }
    }
  }
};

/** The dictator's palace from above: a curtain wall with round towers, the keep under a bronze dome. */
const palace = (p: Pixels) => {
  const n = NODES[4];
  const cx = n.x;
  const cy = n.y - 18;
  // The courtyard: dark paving, a parade ground lit by braziers.
  block(p, cx - 19, cy - 12, 38, 26, 'stone', 0.28, 0);
  for (const [bx, by] of [
    [cx - 14, cy + 9],
    [cx + 13, cy + 9],
    [cx - 14, cy - 8],
    [cx + 13, cy - 8],
  ]) {
    set(p, bx, by, 'lava', 4);
    set(p, bx + 1, by, 'ember', 2);
    set(p, bx, by + 1, 'ember', 2);
  }
  // The curtain wall, open at the gate on the south side.
  for (let x = cx - 20; x <= cx + 19; x++) {
    block(p, x, cy - 13, 1, 2, 'basalt', 0.75, 5);
    if (Math.abs(x - cx) > 3) {
      block(p, x, cy + 13, 1, 2, 'basalt', 0.6, 5);
    }
  }
  for (let y = cy - 13; y <= cy + 14; y++) {
    block(p, cx - 21, y, 2, 1, 'basalt', 0.75, 5);
    block(p, cx + 19, y, 2, 1, 'basalt', 0.55, 5);
  }
  // The gate: bronze doors, banners either side.
  for (let i = -3; i <= 3; i++) {
    tone(p, cx + i, cy + 14, 'bronze', 0.35 + (i < 0 ? 0.2 : 0));
  }
  for (const bx of [cx - 7, cx + 6]) {
    for (let j = 0; j < 5; j++) {
      set(p, bx, cy + 15 + j, 'steel', j == 0 ? 3 : 2);
      set(p, bx + 1, cy + 15 + j, 'steel', 1);
    }
  }
  // Round towers at the corners, bronze cones on top.
  for (const [tx, ty] of [
    [cx - 20, cy - 12],
    [cx + 19, cy - 12],
    [cx - 20, cy + 14],
    [cx + 19, cy + 14],
  ]) {
    cone(p, tx, ty, 3, 9, false, 'basalt');
  }
  // The keep and its dome, the tallest thing on the planet.
  block(p, cx - 9, cy - 7, 18, 14, 'basalt', 0.6, 12);
  // Battlements round the keep's roof.
  for (let i = 0; i < 18; i += 2) {
    set(p, cx - 9 + i, cy - 7, 'basalt', 6);
    set(p, cx - 9 + i, cy + 6, 'basalt', 2);
  }
  for (let j = 0; j < 14; j += 2) {
    set(p, cx - 9, cy - 7 + j, 'basalt', 6);
    set(p, cx + 8, cy - 7 + j, 'basalt', 2);
  }
  cone(p, cx, cy - 1, 5, 16, true, 'bronze');
};

/** A round tower's roof or the keep's dome: a disc shaded as a cone or a sphere. */
const cone = (
  p: Pixels,
  cx: number,
  cy: number,
  r: number,
  tall: number,
  dome: boolean,
  m: Material,
) => {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y) / (r + 0.3);
      if (d > 1) {
        continue;
      }
      const z = dome ? Math.sqrt(1 - d * d) : 1 - d;
      const v = d == 0 ? 1 : ((-x - y) / (Math.hypot(x, y) * 1.414)) * (dome ? d : 0.8) + z * 0.6;
      tone(p, cx + x, cy + y, m, v * 0.8 + 0.15);
      raise(p, cx + x, cy + y, Math.round(tall * (dome ? z : 1 - d * 0.5)));
    }
  }
};

/** Paints the ruins, the lava and the palace; returns the lava's core pixels, which flicker. */
export const north = (land: Land): Pt[] => {
  ruins(land);
  const p = land.p;
  const lava: Pt[] = [];
  // Vents round the palace's west, north and south west, so the lava runs clear of the roads.
  for (const a of [-2.75, -1.6, 2.35]) {
    const start = { x: VOLCANO.x + 4 + Math.cos(a) * 26, y: VOLCANO.y - 6 + Math.sin(a) * 18 };
    flow(p, start, Math.round(a * 100), lava);
  }
  palace(p);
  // A dark scar of old flows on the slopes.
  for (let k = 0; k < 400; k++) {
    const x = VOLCANO.x - 70 + hash(k, 1, 77) * 140;
    const y = VOLCANO.y - 45 + hash(k, 2, 77) * 90;
    if (matAt(p, x, y) == 'ash' && noise(x, y, 5, 78) > 0.7) {
      shade(p, x, y, -1);
    }
  }
  return lava.filter((_, i) => hash(i, 11) < 0.4);
};
