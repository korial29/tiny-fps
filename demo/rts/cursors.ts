// The tactics view's cursors (lot 1d, 2026-12-20): pixel art drawn in code, a marker pixel
// MARK_PX CSS pixels, outlined dark so that they read on a bright roof. Which one shows comes
// from the right click's own hit test (control.ts aim()): the cursor and the order always agree.

/** What the cursor is over, and so which cursor shows. */
export type CursorKind = 'arrow' | 'move' | 'attack' | 'select';

/** A shape in fill pixels ('1'), its outline added round it, and its hot spot in those pixels. */
interface Shape {
  rows: readonly string[];
  hot: [number, number];
  fill: string;
}

/** The plain arrow: nothing selected, or over nothing it can act on. Hot spot at its tip. */
const ARROW: Shape = {
  rows: [
    '1.......',
    '11......',
    '111.....',
    '1111....',
    '11111...',
    '111111..',
    '1111111.',
    '1111....',
    '11.11...',
    '1...11..',
    '....11..',
  ],
  hot: [0, 0],
  fill: '#f4f1e8',
};

/** Four chevrons pointing in at a spot on the ground: the selected squad goes there. */
const MOVE: Shape = {
  rows: [
    '11.......11',
    '111.....111',
    '.111...111.',
    '..11...11..',
    '...........',
    '.....1.....',
    '...........',
    '..11...11..',
    '.111...111.',
    '111.....111',
    '11.......11',
  ],
  hot: [5, 5],
  fill: '#7dff6a',
};

/** A ring and its ticks round the enemy under it: the selected squad goes for him. */
const ATTACK: Shape = {
  rows: [
    '...11111...',
    '..1.....1..',
    '.1...1...1.',
    '1....1....1',
    '1.........1',
    '1.11...11.1',
    '1.........1',
    '1....1....1',
    '.1...1...1.',
    '..1.....1..',
    '...11111...',
  ],
  hot: [5, 5],
  fill: '#ff4436',
};

/** Corner brackets round a fighter of ours: a click selects his squad. */
const SELECT: Shape = {
  rows: [
    '111.....111',
    '1.........1',
    '1.........1',
    '...........',
    '...........',
    '...........',
    '...........',
    '...........',
    '1.........1',
    '1.........1',
    '111.....111',
  ],
  hot: [5, 5],
  fill: '#ffffff',
};

export const SHAPES: Record<CursorKind, Shape> = {
  arrow: ARROW,
  move: MOVE,
  attack: ATTACK,
  select: SELECT,
};

/**
 * A shape's pixels with its outline: '1' fill, '2' outline on every pixel next to a fill one
 * (sides and corners), one pixel of margin round it; the hot spot moved with it.
 */
export const outlined = (s: Shape): { rows: string[]; hot: [number, number] } => {
  const [h, w] = [s.rows.length, s.rows[0].length];
  const filled = (i: number, j: number) => s.rows[j - 1]?.[i - 1] === '1';
  const rows: string[] = [];
  for (let j = 0; j < h + 2; j++) {
    let row = '';
    for (let i = 0; i < w + 2; i++) {
      let near = false;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          near ||= filled(i + di, j + dj);
        }
      }
      row += filled(i, j) ? '1' : near ? '2' : '.';
    }
    rows.push(row);
  }
  return { rows, hot: [s.hot[0] + 1, s.hot[1] + 1] };
};
