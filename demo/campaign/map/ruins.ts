// Seraphfall: a ruined gothic cathedral on a paved clearing, seen from high above and the south.
// Its south portal faces the node, its broken walls stand in relief with arched windows.
import { NODES } from './data';
import { hash, matAt, noise, raise, set, tone } from './pixels';
import type { Pixels } from './pixels';
import { arch, prism } from './relief';
import { blob, offPath, RUINS } from './terrain';

/** A box to draw: footprint x, y, w, d and height h. */
type Box = [x: number, y: number, w: number, d: number, h: number];

/** The cathedral's plan, round the node: its east-west nave, transept and apse. */
const CATHEDRAL = { west: -32, east: 34, north: -30, south: -12, crossW: -10, crossE: 8 };

/** A wall's height at a point: mostly standing, broken down in stretches. */
const height = (x: number, y: number, full: number) => {
  const n = noise(x, y, 7, 31);
  return n < 0.28 ? 1 : Math.round(full * (0.55 + n * 0.6));
};

/** The clearing: clean flagstones, a dark kerb round the edge, worn and mossy in places. */
const paving = (p: Pixels) => {
  for (let y = RUINS.y - RUINS.ry - 3; y <= RUINS.y + RUINS.ry + 3; y++) {
    for (let x = RUINS.x - RUINS.rx - 3; x <= RUINS.x + RUINS.rx + 3; x++) {
      const b = blob(x, y, RUINS, 4);
      if (b >= 1) {
        continue;
      }
      if (b > 0.9) {
        tone(p, x, y, 'rock', b > 0.95 ? 0.15 : 0.7);
        continue;
      }
      const row = Math.floor(y / 4);
      const joint = y % 4 == 0 || (x + (row % 2) * 3) % 7 == 0;
      const worn = noise(x, y, 6, 3) + b * 0.3 > 0.86;
      if (worn) {
        tone(p, x, y, noise(x, y, 3, 8) < 0.5 ? 'moss' : 'grass', 0.4 + hash(x, y, 2) * 0.3);
      } else if (joint) {
        tone(p, x, y, 'rock', 0.35);
      } else {
        tone(
          p,
          x,
          y,
          'rock',
          0.6 + (noise(x, y, 5, 5) - 0.5) * 0.18 + (hash(x, y, 6) - 0.5) * 0.08,
        );
      }
    }
  }
};

/** Paints Seraphfall. */
export const ruins = (p: Pixels) => {
  paving(p);
  const n = NODES[3];
  const c = CATHEDRAL;
  const ox = n.x;
  const oy = n.y;
  const boxes: Box[] = [];
  const wall = (x0: number, x1: number, y: number, full: number) => {
    for (let x = x0; x <= x1; x++) {
      boxes.push([x, y, 1, 3, height(x, y, full)]);
    }
  };
  const side = (x: number, y0: number, y1: number, full: number) => {
    for (let y = y0; y <= y1; y += 3) {
      boxes.push([x, y, 3, Math.min(3, y1 - y + 1), height(x, y, full)]);
    }
  };
  // The nave's floor: older, darker flagstones between the walls.
  for (let y = oy + c.north; y <= oy + c.south; y++) {
    for (let x = ox + c.west; x <= ox + c.east; x++) {
      if ((x + y * 3) % 5 != 0) {
        tone(p, x, y, 'stone', 0.25 + (noise(x, y, 4, 33) - 0.5) * 0.25);
      }
    }
  }
  // The transept's north arm and its end wall.
  side(ox + c.crossW, oy + c.north - 10, oy + c.north, 9);
  side(ox + c.crossE, oy + c.north - 10, oy + c.north, 9);
  wall(ox + c.crossW, ox + c.crossE + 2, oy + c.north - 12, 9);
  // The nave's north wall.
  wall(ox + c.west, ox + c.crossW - 1, oy + c.north, 10);
  wall(ox + c.crossE + 3, ox + c.east, oy + c.north, 10);
  // Two rows of pillars down the nave, some fallen.
  for (let x = ox + c.west + 5; x < ox + c.east - 2; x += 6) {
    for (const y of [oy + c.north + 5, oy + c.south - 5]) {
      if (hash(x, y, 13) < 0.22) {
        for (let k = 0; k < 5; k++) {
          tone(p, x + k, y + 1, 'stone', 0.8 - k * 0.05);
          raise(p, x + k, y + 1, 1);
        }
      } else {
        boxes.push([x, y, 2, 2, 6 + Math.floor(hash(x, y, 14) * 4)]);
      }
    }
  }
  // The apse: a half ring of wall at the east end.
  for (let a = -Math.PI / 2; a <= Math.PI / 2; a += 0.18) {
    const x = Math.round(ox + c.east + Math.cos(a) * 9);
    const y = Math.round(oy + (c.north + c.south) / 2 + Math.sin(a) * 9);
    boxes.push([x, y, 2, 2, height(x, y, 9)]);
  }
  // The west front: a thick wall between two towers, one still standing high.
  side(ox + c.west - 3, oy + c.north + 3, oy + c.south - 3, 11);
  boxes.push([ox + c.west - 8, oy + c.north - 3, 7, 7, 20]);
  boxes.push([ox + c.west - 8, oy + c.south - 3, 7, 7, 11]);
  // The south wall, open on the portal that faces the node.
  const south = oy + c.south;
  for (let x = ox + c.west; x <= ox + c.east; x++) {
    if (x < ox + c.crossW || x > ox + c.crossE + 2) {
      boxes.push([x, south, 1, 3, height(x, south, 10)]);
    }
  }
  // The portal's two piers.
  boxes.push([ox + c.crossW - 2, south - 1, 3, 4, 12]);
  boxes.push([ox + c.crossE + 1, south - 1, 3, 4, 12]);
  boxes.sort((a, b) => a[1] + a[3] - (b[1] + b[3]));
  for (const [x, y, w, d, h] of boxes) {
    prism(p, x, y, w, d, h, 'stone');
  }
  // Pointed windows in the south wall where it still stands high enough.
  for (let x = ox + c.west + 2; x < ox + c.east - 2; x += 6) {
    const h = Math.min(height(x, south, 10), height(x + 1, south, 10));
    if (h >= 6 && (x < ox + c.crossW - 2 || x > ox + c.crossE + 3)) {
      arch(p, x, south + 3, 2, h - 1, 'stone');
    }
  }
  // The west tower's windows.
  arch(p, ox + c.west - 6, oy + c.north + 4, 3, 8, 'stone');
  // Rubble at the foot of the walls.
  for (let k = 0; k < 90; k++) {
    const x = ox + c.west - 10 + Math.floor(hash(k, 1, 15) * (c.east - c.west + 22));
    const y = oy + c.north - 12 + Math.floor(hash(k, 2, 15) * (c.south - c.north + 20));
    if (matAt(p, x, y) == 'rock' && offPath({ x, y }, 3)) {
      set(p, x, y, 'stone', 6);
      set(p, x + 1, y + 1, 'rock', 1);
      raise(p, x, y, 1);
    }
  }
};
