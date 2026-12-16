// Seraphfall: a black hole torn into the ground. Its rim burns as an accretion disc, violet and
// orange light swirling inward; inside, a dark abyss lit red from below, and on an island of
// cracked rock in a lake of lava, a ruined castle: a vision of hell. The path dives into it on a
// causeway of rock.
import { LEGS, NODES } from './data';
import type { Pt } from './data';
import { dither, fbm, hash, noise, raise, set, tone } from './pixels';
import type { Pixels } from './pixels';
import { arch, prism } from './relief';
import { along, blob, RIFT } from './terrain';

/** A point of the rim with its angle round the rift: the swirl's highlights run round it. */
export interface Swirl {
  x: number;
  y: number;
  a: number;
}

export interface Rift {
  lava: Pt[];
  embers: Pt[];
  swirl: Swirl[];
}

/** The rift's bands, by the blob's value: the glow on the ground, the disc, the abyss. */
const GLOW = 1.18;
const DISC = 0.8;
/** The castle's island and its lava lake, ellipses round the node. */
const ISLAND = { x: RIFT.x, y: RIFT.y - 2, rx: RIFT.rx * 0.36, ry: RIFT.ry * 0.42 };
const LAKE = 1.45;

const paint = (p: Pixels, x: number, y: number, out: Rift) => {
  const b = blob(x, y, RIFT, 4);
  if (b >= GLOW) {
    return;
  }
  const a = Math.atan2((y - RIFT.y) / RIFT.ry, (x - RIFT.x) / RIFT.rx);
  if (b >= 1) {
    // Scorched, cracked ground, tinted by the disc's light.
    const v = (GLOW - b) / (GLOW - 1);
    tone(p, x, y, 'hell', 0.25 + noise(x, y, 4, 101) * 0.3);
    if (dither(v * 0.8, 8, x, y) > 3) {
      set(p, x, y, 'rift', 2 + Math.round(v * 2));
    }
    return;
  }
  if (b >= DISC) {
    // The accretion disc: bands wound into a spiral, hottest at the inner edge.
    const k = (b - DISC) / (1 - DISC);
    const band = 0.5 + 0.5 * Math.sin(a * 3 + (1 - b) * 30 + fbm(x, y, 9, 102) * 4);
    tone(p, x, y, 'rift', band * (1 - k * 0.55) + (1 - k) * 0.25);
    if (hash(x, y, 103) < 0.18) {
      out.swirl.push({ x, y, a: a - (1 - b) * 8 });
    }
    return;
  }
  const i = blob(x, y, ISLAND, 9);
  if (i < 1) {
    // The island: cracked black rock, lava glowing in its cracks.
    const crack = Math.abs(noise(x, y, 6, 104) - 0.5) < 0.015;
    if (crack) {
      tone(p, x, y, 'lava', 0.3 + hash(x, y, 105) * 0.4);
      out.lava.push({ x, y });
    } else {
      // Lit by the lava below: the rim of the island glows warmer.
      tone(p, x, y, 'hell', 0.15 + noise(x, y, 3, 106) * 0.25 + Math.max(0, i - 0.8) * 1.5);
    }
    return;
  }
  if (i < LAKE) {
    // The lava lake round the island.
    tone(p, x, y, 'lava', 0.85 - (i - 1) * 1.3 + (noise(x, y, 3, 107) - 0.5) * 0.5);
    if (hash(x, y, 108) < 0.3) {
      out.lava.push({ x, y });
    }
    return;
  }
  // The abyss: black at the rim, a dark red light rising from the depths towards the centre.
  const t = Math.min(1, (b - 0.0) / DISC);
  const glow = Math.max(0, LAKE + 0.6 - i) * 0.5;
  tone(p, x, y, 'void', 0.05 + (1 - t) * 0.7 + glow + (noise(x, y, 5, 109) - 0.5) * 0.25);
};

/** The island's cliffs: a dark face below its south edge, over the lava. */
const cliffs = (p: Pixels) => {
  for (let y = ISLAND.y; y < ISLAND.y + ISLAND.ry * 1.6; y++) {
    for (let x = ISLAND.x - ISLAND.rx * 1.2; x < ISLAND.x + ISLAND.rx * 1.2; x++) {
      const i = blob(x, y, ISLAND, 9);
      const above = blob(x, y - 3, ISLAND, 9);
      if (i >= 1 && above < 1) {
        tone(p, x, y, 'hell', 0.15 + (blob(x, y - 1, ISLAND, 9) < 1 ? 0.2 : 0));
      }
    }
  }
};

/** The causeway: a rock bridge along the paths, over the abyss and the lava. */
const causeway = (p: Pixels) => {
  for (const leg of LEGS) {
    for (const q of along(leg, 0, 110)) {
      const b = blob(q.x, q.y, RIFT, 4);
      if (b >= DISC + 0.06 || blob(q.x, q.y, ISLAND, 9) < 0.95) {
        continue;
      }
      for (let j = -2; j <= 2; j++) {
        const x = Math.round(q.x);
        const y = Math.round(q.y + j);
        tone(p, x, y, 'hell', Math.abs(j) == 2 ? 0.15 : 0.55 + hash(x, y, 111) * 0.2);
        raise(p, x, y, 1);
      }
    }
  }
};

/** The ruined castle on the island, its windows full of fire. */
const castle = (p: Pixels, out: Rift) => {
  const n = NODES[3];
  const cx = n.x;
  const front = n.y - 8;
  const back = front - 14;
  const boxes: [number, number, number, number, number][] = [];
  const broken = (x: number, full: number) =>
    noise(x, back, 5, 112) < 0.3 ? 2 : Math.round(full * (0.6 + noise(x, front, 6, 113) * 0.5));
  for (let x = cx - 16; x <= cx + 16; x++) {
    boxes.push([x, back, 1, 2, broken(x, 8)]);
  }
  for (let y = back; y < front; y += 3) {
    boxes.push([cx - 18, y, 2, 3, broken(y, 7)]);
    boxes.push([cx + 17, y, 2, 3, broken(y + 9, 7)]);
  }
  boxes.push([cx - 6, back + 3, 12, 7, 16]);
  boxes.push([cx - 21, back - 3, 6, 6, 14]);
  boxes.push([cx + 15, back - 3, 6, 6, 9]);
  for (let x = cx - 16; x <= cx + 16; x++) {
    if (Math.abs(x - cx) > 3) {
      boxes.push([x, front, 1, 2, broken(x + 40, 7)]);
    }
  }
  boxes.push([cx - 21, front - 3, 6, 6, 11]);
  boxes.push([cx + 15, front - 3, 6, 6, 13]);
  boxes.sort((a, b) => a[1] + a[3] - (b[1] + b[3]));
  for (const [x, y, w, d, h] of boxes) {
    prism(p, x, y, w, d, h, 'basalt', 0.05, -0.05);
  }
  // Fire in the keep's and the towers' windows.
  for (const [x, y, h] of [
    [cx - 4, back + 10, 14],
    [cx + 1, back + 10, 14],
    [cx - 19, front + 3, 9],
    [cx + 17, front + 3, 11],
    [cx - 19, back + 3, 12],
  ]) {
    arch(p, x, y, 2, Math.min(h, 7), 'lava', 3);
    out.lava.push({ x, y: y - 3 });
  }
};

/** Paints Seraphfall's rift; returns the lava that flickers, the embers and the swirl. */
export const rift = (p: Pixels): Rift => {
  const out: Rift = { lava: [], embers: [], swirl: [] };
  const rx = Math.ceil(RIFT.rx * GLOW * 1.15);
  const ry = Math.ceil(RIFT.ry * GLOW * 1.15);
  for (let y = RIFT.y - ry; y <= RIFT.y + ry; y++) {
    for (let x = RIFT.x - rx; x <= RIFT.x + rx; x++) {
      paint(p, x, y, out);
    }
  }
  cliffs(p);
  causeway(p);
  castle(p, out);
  // Embers rising from the lava, scattered over the abyss.
  for (let k = 0; k < 70; k++) {
    const a = hash(k, 1, 114) * Math.PI * 2;
    const r = Math.sqrt(hash(k, 2, 114)) * 0.85;
    out.embers.push({
      x: Math.round(RIFT.x + Math.cos(a) * r * RIFT.rx),
      y: Math.round(RIFT.y + Math.sin(a) * r * RIFT.ry),
    });
  }
  return out;
};
