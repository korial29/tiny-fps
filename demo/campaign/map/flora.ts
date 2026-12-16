// The planet's grass lands: round-topped trees in woods, and grassy hills, all clear of the paths
// and the nodes.
import { H, PAL, W } from './data';
import { hash, set, stamp } from './pixels';
import type { Pixels } from './pixels';
import { clearance } from './terrain';
import type { Ground } from './terrain';
import type { Sprite } from './sprites';

const TREE: Sprite = {
  legend: { k: PAL.outline, L: PAL.treeLight, l: PAL.tree, d: PAL.treeDark, t: PAL.trunk },
  rows: ['..kkk..', '.kLLlk.', 'kLLlllk', 'kLllldk', 'kllddk.', '.kkdkk.', '..ktk..', '...k...'],
};

/** Hills: their centre's foot and half width. */
const HILLS: readonly [number, number, number][] = [
  [128, 100, 9],
  [146, 92, 7],
  [222, 92, 8],
  [114, 82, 6],
  [236, 74, 6],
  [200, 104, 7],
];

/** Where no tree grows: round Landfall's palms and the launch pad. */
const CLEARINGS: readonly [x: number, y: number, w: number, h: number][] = [
  [104, 118, 96, 30],
  [218, 104, 40, 34],
];

const inClearing = (x: number, y: number) =>
  CLEARINGS.some(([cx, cy, w, h]) => x + 7 > cx && x < cx + w && y + 8 > cy && y < cy + h) ||
  HILLS.some(
    ([cx, foot, half]) =>
      x + 7 > cx - half - 2 && x < cx + half + 2 && y + 8 > foot - half - 3 && y < foot + 2,
  );

/** Whether every pixel of a w x h box at (x, y) is grass. */
const onGrass = (
  at: (x: number, y: number) => Ground,
  x: number,
  y: number,
  w: number,
  h: number,
) => {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      if (at(x + i, y + j) != 'grass') {
        return false;
      }
    }
  }
  return true;
};

/** A grassy hill seen from the south: a dome, lit on its left, a shade along its right. */
const hill = (p: Pixels, cx: number, foot: number, half: number) => {
  const h = Math.round(half * 1.1);
  for (let y = foot - h - 1; y <= foot; y++) {
    for (let x = cx - half - 1; x <= cx + half + 1; x++) {
      const dx = (x - cx) / (half + 0.5);
      const dy = (foot - y) / (h + 0.5);
      const d = dx * dx + dy * dy;
      if (d > 1.18 || y > foot) {
        continue;
      }
      const edge = d > 0.86 || y == foot;
      const c = edge
        ? PAL.outline
        : dx < -0.1 && dy > 0.45 && d < 0.6
          ? PAL.hillLight
          : dx > 0.35 || dy < 0.2
            ? PAL.hillDark
            : PAL.hill;
      set(p, x, y, c);
    }
  }
};

/** Paints the hills and the woods on the grass. */
export const flora = (p: Pixels, at: (x: number, y: number) => Ground) => {
  for (const [cx, foot, half] of HILLS) {
    const c = clearance({ x: cx, y: foot - half / 2 });
    if (
      c.path > half + 3 &&
      c.node > 16 &&
      onGrass(at, cx - half - 1, foot - half - 2, 2 * half + 3, half + 3)
    ) {
      hill(p, cx, foot, half);
    }
  }
  // Woods: trees on a jittered grid where a slow noise says so, back rows first.
  for (let y = 0; y < H; y += 5) {
    for (let x = (y / 5) % 2 ? 3 : 0; x < W; x += 6) {
      const tx = x + Math.floor(hash(x, y, 21) * 3);
      const ty = y + Math.floor(hash(x, y, 22) * 2);
      const wood = Math.sin(tx / 19 + 1.3) + Math.sin(ty / 14 + tx / 31) + hash(tx, ty, 23) * 0.6;
      if (wood < 1.05) {
        continue;
      }
      const c = clearance({ x: tx + 3, y: ty + 4 });
      if (c.path > 8 && c.node > 15 && !inClearing(tx, ty) && onGrass(at, tx - 1, ty - 1, 9, 10)) {
        stamp(p, TREE, TREE.rows, tx, ty);
      }
    }
  }
};
