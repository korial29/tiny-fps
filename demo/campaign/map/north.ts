// The north of the map: Seraphfall's gothic ruins, and the dictator's palace on its volcano with
// its rivers of lava.
import { NODES, PAL } from './data';
import type { Pt } from './data';
import { hash, rect, set, stamp } from './pixels';
import type { Pixels } from './pixels';
import { box, line, roof } from './shapes';
import { PADLOCK } from './sprites';
import { clearance } from './terrain';

const OPENING = '#221e2c';

/** A pointed gothic arch over [a, b], its tip at `top`, its sides down to `base`: dark inside. */
const arch = (p: Pixels, a: number, b: number, top: number, base: number) => {
  const mid = (a + b) / 2;
  const half = (b - a) / 2;
  for (let x = a; x <= b; x++) {
    // A pointed top: the sides rise straight and meet at the tip.
    const y = Math.round(top + 2 * half * (Math.abs(x - mid) / half) ** 1.5);
    set(p, x, y - 1, PAL.stoneLight);
    for (let j = y; j < base; j++) {
      set(p, x, j, OPENING);
    }
  }
};

/** Seraphfall: a ruined nave of lancet arches, a broken spire, columns fallen round it. */
const ruins = (p: Pixels) => {
  const n = NODES[3];
  const base = n.y - 6;
  // The wall: four bays, the third one fallen to a stump.
  const x0 = n.x - 20;
  const tops = [10, 12, 5, 11];
  for (let i = 0; i < 4; i++) {
    const x = x0 + i * 10;
    const h = tops[i];
    box(p, x, base - h, 9, h, PAL.stone, PAL.stoneLight, PAL.stoneDark);
    if (h > 8) {
      arch(p, x + 2, x + 6, base - h + 3, base);
    }
    // Broken tops: a jagged edge.
    for (let j = 0; j < 9; j++) {
      if (hash(x + j, h, 3) < 0.35) {
        set(p, x + j, base - h - 1, PAL.stoneDark);
      }
    }
  }
  // The spire over the middle bay, its tip broken off.
  const sx = n.x - 2;
  box(p, sx, base - 20, 5, 9, PAL.stone, PAL.stoneLight, PAL.stoneDark);
  roof(p, sx, 5, base - 20, 6, PAL.stone, PAL.stoneLight);
  rect(p, sx + 3, base - 26, 2, 3, OPENING);
  set(p, sx + 2, base - 16, OPENING);
  set(p, sx + 2, base - 15, OPENING);
  // Fallen columns, clear of the paths.
  for (const [x, y] of [
    [146, 46],
    [204, 46],
    [198, 66],
    [156, 66],
    [140, 60],
  ]) {
    if (clearance({ x: x + 1, y: y + 2 }).path > 4) {
      box(p, x, y, 2, 4, PAL.stone, PAL.stoneLight, PAL.stoneDark);
      set(p, x + 2, y + 4, PAL.moss);
    }
  }
};

/** The palace's lava rivers, flowing away from the paths. */
const RIVERS: readonly (readonly Pt[])[] = [
  [
    { x: 44, y: 34 },
    { x: 32, y: 28 },
    { x: 18, y: 24 },
  ],
  [
    { x: 46, y: 44 },
    { x: 38, y: 54 },
    { x: 30, y: 61 },
  ],
  [
    { x: 84, y: 30 },
    { x: 92, y: 24 },
    { x: 98, y: 22 },
  ],
];

/** The dictator's palace: towers with red banners, a keep under a gold dome, the gate locked. */
const palace = (p: Pixels) => {
  const n = NODES[4];
  const base = n.y - 4;
  const cx = n.x;
  // The keep and its dome.
  box(p, cx - 8, base - 24, 17, 16, PAL.palace, PAL.palaceLight, PAL.palaceDark);
  for (let y = -6; y <= 0; y++) {
    for (let x = -6; x <= 6; x++) {
      const d = Math.hypot(x, y);
      if (d <= 6) {
        set(p, cx + x, base - 25 + y, d > 5.2 ? PAL.outline : x < -1 ? '#ffe08a' : PAL.gold);
      }
    }
  }
  rect(p, cx, base - 36, 1, 5, PAL.gold);
  set(p, cx, base - 37, PAL.lavaHi);
  for (const x of [cx - 4, cx + 3]) {
    rect(p, x, base - 21, 2, 4, PAL.lava);
  }
  // The towers, their roofs and banners.
  for (const tx of [cx - 21, cx + 14]) {
    box(p, tx, base - 22, 8, 22, PAL.palace, PAL.palaceLight, PAL.palaceDark);
    roof(p, tx - 1, 10, base - 22, 8, PAL.palaceDark, PAL.palaceLight);
    rect(p, tx + 3, base - 21, 2, 6, PAL.banner);
    set(p, tx + 3, base - 15, PAL.banner);
    set(p, tx + 4, base - 19, PAL.gold);
    rect(p, tx + 3, base - 11, 2, 2, PAL.lava);
  }
  // The front wall, its battlements, and the gate.
  box(p, cx - 13, base - 10, 27, 10, PAL.palace, PAL.palaceLight, PAL.palaceDark);
  for (let x = cx - 13; x < cx + 14; x += 3) {
    rect(p, x, base - 12, 2, 2, PAL.palace);
    rect(p, x, base - 13, 2, 1, PAL.outline);
    set(p, x + 2, base - 12, PAL.outline);
    set(p, x + 2, base - 11, PAL.outline);
  }
  rect(p, cx - 13, base - 10, 27, 1, PAL.palaceLight);
  rect(p, cx - 4, base - 7, 9, 7, PAL.gold);
  rect(p, cx - 3, base - 6, 7, 6, PAL.palaceDark);
  stamp(p, PADLOCK, PADLOCK.rows, cx - 2, base - 6);
};

/** Paints the ruins, the lava and the palace; returns the lava's pixels, which flicker. */
export const north = (p: Pixels): Pt[] => {
  ruins(p);
  const lava: Pt[] = [];
  for (const river of RIVERS) {
    line(p, river, PAL.outline, 4);
    line(
      p,
      river.map(q => ({ x: q.x + 1, y: q.y })),
      PAL.lava,
      2,
      lava,
    );
  }
  palace(p);
  return lava.filter((_, i) => hash(i, 11) < 0.5);
};
