// The rank insignia (the user, 2026-12-16): a small pixel-art badge drawn on a canvas, one per rank
// and cached, in two designs: the full one (the bar, the banner, the panels) and a mini one of
// 7 by 11 pixels, shown at twice its size beside a name (the tags, the boards). Rank 1 a plain bar,
// 2 to 4 one to three gold chevrons, 5 three chevrons over a bar, 6 and 7 one and two silver bars,
// 8 a gold star, 9 two, 10 three over a laurel. A dark outline runs round each so that it reads on
// any ground.
import { RANK_MAX } from '../../shared/rank/data';
import { INSIGNIA, INSIGNIA_H, INSIGNIA_W, MINI_H, MINI_W } from './data';

type Grid = string[][];

const grid = (w: number, h: number): Grid =>
  Array.from({ length: h }, () => Array<string>(w).fill('.'));

const put = (g: Grid, x: number, y: number, c: string) => {
  if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) {
    g[y][x] = c;
  }
};

/** A five-point star of 5 by 5 pixels, 'a' lit; the bottom two rows are shaded. */
const STAR5 = ['..a..', '.aaa.', 'aaaaa', '.aaa.', '.a.a.'];
/** The big one of 7 by 7. */
const STAR7 = ['...a...', '...a...', 'aaaaaaa', '.aaaaa.', '..aaa..', '.aa.aa.', '.a...a.'];

/** A star with its middle column at `x` and its top row at `y`. */
const star = (g: Grid, art: string[], x: number, y: number) => {
  const half = art[0].length >> 1;
  art.forEach((row, j) =>
    [...row].forEach(
      (ch, i) => ch == 'a' && put(g, x - half + i, y + j, j >= art.length - 2 ? 'b' : 'a'),
    ),
  );
};

// The full design: 15 by 15.
const MID = (INSIGNIA_W - 1) >> 1;

/** A chevron, apex up, its apex at row `y`: arms of 5 pixels, each two rows thick. */
const chevron = (g: Grid, y: number) => {
  for (let d = 0; d < 5; d++) {
    for (const x of [MID - d, MID + d]) {
      put(g, x, y + d, 'a');
      put(g, x, y + d + 1, 'b');
    }
  }
};

/** A bar 9 pixels wide, two rows high, its top row at `y`. */
const bar = (g: Grid, y: number) => {
  for (let x = MID - 4; x <= MID + 4; x++) {
    put(g, x, y, 'a');
    put(g, x, y + 1, 'b');
  }
};

/** Two sprays of laurel leaves round the stars: a continuous arc each side. */
const LAUREL: [x: number, y: number][] = [
  [3, 2],
  [2, 3],
  [1, 4],
  [2, 4],
  [1, 5],
  [0, 6],
  [1, 6],
  [0, 7],
  [0, 8],
  [0, 9],
  [1, 9],
  [1, 10],
  [1, 11],
  [2, 11],
  [2, 12],
  [3, 12],
  [3, 13],
  [4, 13],
  [5, 14],
];

const full = (rank: number): Grid => {
  const g = grid(INSIGNIA_W, INSIGNIA_H);
  if (rank <= 1) {
    for (let x = MID - 3; x <= MID + 3; x++) {
      put(g, x, 6, 'a');
      put(g, x, 7, 'a');
      put(g, x, 8, 'b');
    }
  } else if (rank <= 5) {
    // Stacked chevrons three rows apart; the fifth rank's three sit over a bar, as a rocker.
    const n = Math.min(3, rank - 1);
    const top = rank == 5 ? 0 : (INSIGNIA_H - (3 * (n - 1) + 6)) >> 1;
    for (let i = 0; i < n; i++) {
      chevron(g, top + 3 * i);
    }
    if (rank == 5) {
      bar(g, 13);
    }
  } else if (rank <= 7) {
    const n = rank - 5;
    for (let i = 0; i < n; i++) {
      bar(g, 7 - 2 * n + 1 + 4 * i + (n == 1 ? 1 : 0));
    }
  } else if (rank == 8) {
    star(g, STAR7, MID, 4);
  } else if (rank == 9) {
    star(g, STAR7, MID - 4, 4);
    star(g, STAR7, MID + 4, 4);
  } else {
    LAUREL.forEach(([x, y]) => {
      put(g, x, y, 'l');
      put(g, INSIGNIA_W - 1 - x, y, 'l');
    });
    star(g, STAR5, MID, 1);
    star(g, STAR5, MID - 3, 6);
    star(g, STAR5, MID + 3, 6);
  }
  return g;
};

// The mini design: 7 by 11, for beside a name.
const mini = (rank: number): Grid => {
  const g = grid(MINI_W, MINI_H);
  // Two rows each, one empty row between: the outline would fill a closer gap into a lattice.
  const chev = (y: number) => {
    for (let x = 2; x <= 4; x++) {
      put(g, x, y, 'a');
    }
    put(g, 1, y + 1, 'a');
    put(g, 5, y + 1, 'a');
  };
  const bars = (y: number, n: number) => {
    for (let i = 0; i < n; i++) {
      for (let x = 1; x <= 5; x++) {
        put(g, x, y + 3 * i, 'a');
        put(g, x, y + 3 * i + 1, 'b');
      }
    }
  };
  const plus = (x: number, y: number) =>
    [
      [x, y],
      [x - 1, y + 1],
      [x, y + 1],
      [x + 1, y + 1],
      [x, y + 2],
    ].forEach(([i, j]) => put(g, i, j, 'a'));
  if (rank <= 1) {
    for (let x = 2; x <= 4; x++) {
      put(g, x, 5, 'a');
      put(g, x, 6, 'b');
    }
  } else if (rank <= 5) {
    const n = Math.min(3, rank - 1);
    const top = rank == 5 ? 0 : (MINI_H - (3 * (n - 1) + 2)) >> 1;
    for (let i = 0; i < n; i++) {
      chev(top + 3 * i);
    }
    if (rank == 5) {
      for (let x = 1; x <= 5; x++) {
        put(g, x, 9, 'a');
        put(g, x, 10, 'b');
      }
    }
  } else if (rank == 6) {
    bars(5, 1);
  } else if (rank == 7) {
    bars(3, 2);
  } else if (rank == 8) {
    star(g, STAR5, 3, 3);
  } else if (rank == 9) {
    star(g, STAR5, 3, 0);
    star(g, STAR5, 3, 6);
  } else {
    star(g, STAR5, 3, 0);
    plus(1, 5);
    plus(5, 5);
    for (const [x, y] of [
      [0, 9],
      [6, 9],
      [1, 10],
      [2, 10],
      [3, 10],
      [4, 10],
      [5, 10],
    ]) {
      put(g, x, y, 'l');
    }
  }
  return g;
};

/** The art of a rank: rows of characters, '.' empty, 'a' main, 'b' shade, 'l' laurel. `small`: the mini design. */
export const artOf = (rank: number, small = false): string[] =>
  (small ? mini : full)(Math.max(1, Math.min(RANK_MAX, rank))).map(r => r.join(''));

const SHADES: Record<string, (rank: number) => string> = {
  a: r => (r == 1 ? INSIGNIA.BRONZE : r <= 5 || r >= 8 ? INSIGNIA.GOLD : INSIGNIA.SILVER),
  b: r =>
    r == 1 ? INSIGNIA.BRONZE_DARK : r <= 5 || r >= 8 ? INSIGNIA.GOLD_DARK : INSIGNIA.SILVER_DARK,
  l: () => INSIGNIA.LAUREL,
};

/** The size of a picture in its own pixels: the art and an outline pixel all round. */
export const sizeOf = (small = false): [w: number, h: number] =>
  small ? [MINI_W + 2, MINI_H + 2] : [INSIGNIA_W + 2, INSIGNIA_H + 2];

const canvases = new Map<string, HTMLCanvasElement | undefined>();
const urls = new Map<string, string>();

const clamp = (rank: number) => Math.max(1, Math.min(RANK_MAX, Math.round(rank) || 1));

/** The insignia of `rank` on a canvas, cached: draw it, never write on it. Undefined without a 2D context. */
export const insigniaCanvas = (rank: number, small = false): HTMLCanvasElement | undefined => {
  const r = clamp(rank);
  const key = `${r}${small ? 'm' : ''}`;
  if (!canvases.has(key)) {
    const c = document.createElement('canvas');
    const [w, h] = sizeOf(small);
    [c.width, c.height] = [w, h];
    const g = c.getContext('2d');
    if (!g) {
      return undefined;
    }
    const art = artOf(r, small);
    const lit = (x: number, y: number) => (art[y]?.[x] ?? '.') != '.';
    // The outline first, a pixel round every lit one, then the art over it.
    g.fillStyle = INSIGNIA.OUTLINE;
    art.forEach((row, y) =>
      [...row].forEach((_, x) => {
        if (!lit(x, y)) {
          for (let j = -1; j <= 1; j++) {
            for (let i = -1; i <= 1; i++) {
              if (lit(x + i, y + j)) {
                g.fillRect(x + 1, y + 1, 1, 1);
              }
            }
          }
        }
      }),
    );
    art.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch != '.') {
          g.fillStyle = SHADES[ch](r);
          g.fillRect(x + 1, y + 1, 1, 1);
        }
      }),
    );
    canvases.set(key, c);
  }
  return canvases.get(key);
};

/** The insignia as a data URL, cached (an <img> or a CSS background shows it), '' without a canvas. */
export const insigniaUrl = (rank: number, small = false): string => {
  const key = `${clamp(rank)}${small ? 'm' : ''}`;
  if (!urls.has(key)) {
    urls.set(key, insigniaCanvas(rank, small)?.toDataURL() ?? '');
  }
  return urls.get(key)!;
};

/**
 * An <img> of the insignia `scale` times its pixels, crisp. The mini design is for beside a name:
 * its height does not push the line apart.
 */
export const insigniaImg = (rank: number, scale = 1, small = false): HTMLImageElement => {
  const img = document.createElement('img');
  const [w, h] = sizeOf(small);
  img.src = insigniaUrl(rank, small);
  img.alt = '';
  img.className = 'ins';
  img.style.cssText =
    `width:${w * scale}px;height:${h * scale}px;image-rendering:pixelated;vertical-align:middle` +
    (small ? `;margin:-${3 * scale}px ${2 * scale}px -${3 * scale}px 0` : '');
  return img;
};
