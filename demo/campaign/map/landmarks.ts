// The landmarks of the stages on the ground: Highline's rooftops, Landfall's beach, the launch
// pad and the moon; the north's ruins and palace are in north.ts, the woods in flora.ts. Each
// stands by its node and keeps the paths clear.
import { MOON, PAD, PAL } from './data';
import type { Pt } from './data';
import { hash, rect, set, stamp } from './pixels';
import type { Pixels } from './pixels';
import { box } from './shapes';
import { PALM, ROCKET } from './sprites';
import { STREETS_X, STREETS_Y } from './terrain';
import type { Ground } from './terrain';
import { north } from './north';
import { flora } from './flora';

/** The roofs' colours: concrete, verdigris, brick. */
const ROOFS: readonly [string, string][] = [
  [PAL.tower, PAL.towerLight],
  [PAL.tower, PAL.towerLight],
  [PAL.roofTeal, PAL.roofTealLight],
  [PAL.roofBrick, PAL.roofBrickLight],
];

/** One of Highline's buildings: its roof seen from above, its south face below it with windows. */
const building = (
  p: Pixels,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  windows: Pt[],
) => {
  const wall = 3 + Math.floor(hash(seed, 1) * 3);
  const roofH = h - wall;
  const [roofC, lightC] = ROOFS[Math.floor(hash(seed, 5) * ROOFS.length)];
  box(p, x, y, w, h, roofC, lightC, PAL.towerDark);
  // The roof's lit edge, its parapet line, and a machine or a water tank on it.
  rect(p, x, y, w, 1, lightC);
  rect(p, x, y + roofH, w, 1, PAL.outline);
  if (w > 5 && roofH > 4) {
    const ax = x + 1 + Math.floor(hash(seed, 2) * (w - 4));
    const ay = y + 1 + Math.floor(hash(seed, 3) * (roofH - 3));
    rect(p, ax, ay, 2, 2, hash(seed, 4) < 0.5 ? PAL.concreteDark : PAL.towerDark);
    set(p, ax, ay, PAL.concrete);
  }
  // The face: rows of windows, some lit.
  for (let j = y + roofH + 1; j < y + h; j += 2) {
    for (let i = x + 1; i < x + w - 1; i += 2) {
      const lit = hash(i, j, seed) < 0.45;
      set(p, i, j, lit ? PAL.window : PAL.windowOff);
      if (lit) {
        windows.push({ x: i, y: j });
      }
    }
  }
};

/** Highline: a block of buildings between each pair of streets. */
const city = (p: Pixels): Pt[] => {
  const windows: Pt[] = [];
  for (let j = 0; j + 1 < STREETS_Y.length; j++) {
    for (let i = 0; i + 1 < STREETS_X.length; i++) {
      const x0 = STREETS_X[i] + 3;
      const x1 = STREETS_X[i + 1] - 3;
      const y0 = STREETS_Y[j] + 3;
      const y1 = STREETS_Y[j + 1] - 3;
      const seed = i * 7 + j * 31;
      // Some blocks hold two buildings side by side.
      if (hash(seed, 9) < 0.5 && x1 - x0 > 12) {
        const cut = x0 + Math.floor((x1 - x0) / 2);
        building(p, x0, y0, cut - x0 - 1, y1 - y0, seed, windows);
        building(p, cut + 1, y0 + 1, x1 - cut - 1, y1 - y0 - 1, seed + 1, windows);
      } else {
        building(p, x0, y0, x1 - x0, y1 - y0, seed, windows);
      }
    }
  }
  return windows;
};

/** Landfall: palms behind the beach, sunshades on the sand, a landing craft off the shore. */
const beach = (p: Pixels) => {
  for (const [x, y] of [
    [124, 127],
    [162, 125],
    [186, 129],
    [110, 131],
  ]) {
    stamp(p, PALM, PALM.rows, x, y, hash(x, y) < 0.5);
  }
  for (const [x, y, c] of [
    [118, 149, PAL.banner],
    [170, 150, PAL.seaLight],
    [190, 149, PAL.gold],
  ] as const) {
    rect(p, x - 1, y - 1, 7, 1, PAL.outline);
    rect(p, x, y, 5, 1, c);
    rect(p, x - 1, y + 1, 7, 1, c);
    set(p, x + 1, y, PAL.rocket);
    set(p, x + 3, y + 1, PAL.rocket);
    rect(p, x + 2, y + 2, 1, 3, PAL.trunk);
  }
  // The landing craft, its ramp down towards the beach.
  box(p, 128, 164, 12, 5, PAL.concreteDark, PAL.concrete, PAL.towerDark);
  rect(p, 130, 165, 8, 2, PAL.towerDark);
  rect(p, 129, 161, 3, 3, PAL.concrete);
  set(p, 130, 162, PAL.window);
  rect(p, 126, 170, 16, 1, PAL.foam);
};

/** The launch pad: a ring for the landing, the rocket and its gantry. */
const pad = (p: Pixels) => {
  for (let y = PAD.y - 8; y <= PAD.y + 8; y++) {
    for (let x = PAD.x - 8; x <= PAD.x + 8; x++) {
      if (Math.abs(Math.hypot(x - PAD.x, y - PAD.y) - 6.5) < 0.6) {
        set(p, x, y, PAL.gold);
      }
    }
  }
  const rx = PAD.x - 11;
  const ry = PAD.y - 18;
  // The gantry: two red rails braced every other pixel, an arm to the rocket.
  for (let y = ry - 2; y < PAD.y - 2; y++) {
    set(p, rx + 8, y, PAL.outline);
    set(p, rx + 9, y, PAL.steel);
    set(p, rx + 10, y, y % 2 ? PAL.steel : PAL.outline);
    set(p, rx + 11, y, PAL.steel);
    set(p, rx + 12, y, PAL.outline);
  }
  rect(p, rx + 6, ry + 4, 3, 1, PAL.steel);
  stamp(p, ROCKET, ROCKET.rows, rx, ry);
};

/** The moon: lit from the top left, dithered at its terminator, with craters. */
const moon = (p: Pixels) => {
  const { x: cx, y: cy, r } = MOON;
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d > r) {
        continue;
      }
      const lit = (-(x - cx) - (y - cy)) / (r * 1.4);
      const checker = (x + y) & 1;
      let c: string = PAL.moon;
      if (d > r - 1) {
        c = PAL.moonDark;
      } else if (lit > 0.45 || (lit > 0.3 && checker)) {
        c = PAL.moonLight;
      } else if (lit < -0.45 || (lit < -0.3 && checker)) {
        c = PAL.moonDark;
      }
      set(p, x, y, c);
    }
  }
  // Craters: a dark bowl with a lit lower rim. None under the node.
  for (const [dx, dy, cr] of [
    [-9, -8, 3],
    [8, -11, 2],
    [-12, 6, 2.5],
    [10, 8, 3.5],
    [-2, 14, 2],
  ]) {
    for (let y = -cr - 1; y <= cr + 1; y++) {
      for (let x = -cr - 1; x <= cr + 1; x++) {
        const d = Math.hypot(x, y);
        if (d <= cr) {
          set(p, cx + dx + x, cy + dy + y, d > cr - 1 && x + y > 0 ? PAL.moonLight : PAL.crater);
        }
      }
    }
  }
};

/** Paints every landmark on the ground; returns the spots the animation lights. */
export const landmarks = (
  p: Pixels,
  at: (x: number, y: number) => Ground,
): { windows: Pt[]; lava: Pt[] } => {
  flora(p, at);
  const windows = city(p);
  beach(p);
  pad(p);
  moon(p);
  const lava = north(p);
  return { windows, lava };
};
