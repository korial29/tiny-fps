// The rank insignia (the user, 2026-12-16): a small pixel-art badge drawn on a canvas, one per rank
// and cached. Rank 1 a plain bar, 2 to 5 one to four gold chevrons, 6 and 7 one and two silver
// bars, 8 a gold star, 9 two, 10 three over a laurel. Every place that names a player or a rank
// (the bar, the banner, the preview, the end screen, the name tags) shares these pictures.
import { RANK_MAX } from '../../shared/rank/data';
import { INSIGNIA, INSIGNIA_H, INSIGNIA_W } from './data';

const MID = (INSIGNIA_W - 1) >> 1;

/** A star of 5 by 5 pixels, 'a' lit. */
const STAR = ['..a..', '.aaa.', 'aaaaa', '.aaa.', 'aa.aa'];

type Grid = string[][];

const put = (g: Grid, x: number, y: number, c: string) => {
  if (y >= 0 && y < INSIGNIA_H && x >= 0 && x < INSIGNIA_W) {
    g[y][x] = c;
  }
};

/** A chevron, apex up, its apex at row `y`: arms of 5 pixels, each two rows thick. */
const chevron = (g: Grid, y: number) => {
  for (let d = 0; d < 5; d++) {
    for (const x of [MID - d, MID + d]) {
      put(g, x, y + d, 'a');
      put(g, x, y + d + 1, 'b');
    }
  }
};

/** A star with its middle column at `x` and its top row at `y`. */
const star = (g: Grid, x: number, y: number) =>
  STAR.forEach((row, j) =>
    [...row].forEach((ch, i) => ch == 'a' && put(g, x - 2 + i, y + j, j > 2 ? 'b' : 'a')),
  );

/** A bar 9 pixels wide, two rows high, its top row at `y`. */
const bar = (g: Grid, y: number) => {
  for (let x = MID - 4; x <= MID + 4; x++) {
    put(g, x, y, 'a');
    put(g, x, y + 1, 'b');
  }
};

/** Two arcs of leaves rising each side, from the bottom corners to the shoulders. */
const laurel = (g: Grid) => {
  for (const [x, y] of [
    [1, 13],
    [0, 11],
    [0, 9],
    [0, 7],
    [1, 5],
    [2, 3],
    [2, 12],
    [1, 10],
    [1, 8],
    [2, 6],
  ]) {
    put(g, x, y, 'l');
    put(g, INSIGNIA_W - 1 - x, y, 'l');
  }
};

/** The art of a rank, INSIGNIA_H rows of INSIGNIA_W characters: '.' empty, 'a' main, 'b' shade, 'l' laurel. */
export const artOf = (rank: number): string[] => {
  const g: Grid = Array.from({ length: INSIGNIA_H }, () => Array<string>(INSIGNIA_W).fill('.'));
  if (rank <= 1) {
    for (let x = MID - 2; x <= MID + 2; x++) {
      put(g, x, 7, 'a');
      put(g, x, 8, 'b');
    }
  } else if (rank <= 5) {
    // Stacked chevrons, three rows apart, the pile centred.
    const n = rank - 1;
    const top = (INSIGNIA_H - (3 * (n - 1) + 6)) >> 1;
    for (let i = 0; i < n; i++) {
      chevron(g, top + 3 * i);
    }
  } else if (rank <= 7) {
    const n = rank - 5;
    for (let i = 0; i < n; i++) {
      bar(g, 7 - 2 * n + 1 + 4 * i + (n == 1 ? 1 : 0));
    }
  } else if (rank == 8) {
    star(g, MID, 5);
  } else if (rank == 9) {
    star(g, MID - 3, 5);
    star(g, MID + 3, 5);
  } else {
    laurel(g);
    star(g, MID, 2);
    star(g, MID - 3, 7);
    star(g, MID + 3, 7);
  }
  return g.map(r => r.join(''));
};

const SHADES: Record<string, (rank: number) => string> = {
  a: r => (r == 1 ? INSIGNIA.BRONZE : r <= 5 || r >= 8 ? INSIGNIA.GOLD : INSIGNIA.SILVER),
  b: r => (r == 1 ? INSIGNIA.BRONZE : r <= 5 || r >= 8 ? INSIGNIA.GOLD_DARK : INSIGNIA.SILVER_DARK),
  l: () => INSIGNIA.LAUREL,
};

const canvases: (HTMLCanvasElement | undefined)[] = [];
const urls: string[] = [];

/** The rank clamped to 1..RANK_MAX. */
const clamp = (rank: number) => Math.max(1, Math.min(RANK_MAX, Math.round(rank) || 1));

/** The insignia of `rank` on a canvas of INSIGNIA_W by INSIGNIA_H pixels, cached: draw it, never write on it. */
export const insigniaCanvas = (rank: number): HTMLCanvasElement | undefined => {
  const r = clamp(rank);
  if (!canvases[r]) {
    const c = document.createElement('canvas');
    [c.width, c.height] = [INSIGNIA_W, INSIGNIA_H];
    const g = c.getContext('2d');
    if (!g) {
      return undefined;
    }
    artOf(r).forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch != '.') {
          g.fillStyle = SHADES[ch](r);
          g.fillRect(x, y, 1, 1);
        }
      }),
    );
    canvases[r] = c;
  }
  return canvases[r];
};

/** The insignia as a data URL, cached (an <img> or a CSS background shows it), '' without a canvas. */
export const insigniaUrl = (rank: number): string => {
  const r = clamp(rank);
  return (urls[r] ??= insigniaCanvas(r)?.toDataURL() ?? '');
};

/** An <img> of the insignia `scale` times its pixels, crisp. */
export const insigniaImg = (rank: number, scale = 1): HTMLImageElement => {
  const img = document.createElement('img');
  img.src = insigniaUrl(rank);
  img.alt = '';
  img.className = 'ins';
  img.style.cssText = `width:${INSIGNIA_W * scale}px;height:${INSIGNIA_H * scale}px;image-rendering:pixelated;vertical-align:middle`;
  return img;
};
