// The Dictator's shell (docs/BOSS.md "SHELL"; the user, 2026-12-25: "a stone construction that
// assembles round him and protects him, a shell with stones turning round him"; "when you shoot it
// pieces break and cause damage"): where each stone is, and which one a shot breaks. Pure: the room
// breaks them by it, the client draws them by it.
import { turn } from '../bot/geometry';
import { norm } from '../physics/maths';

/** A row of stones: how many, its height over his feet and its distance round him (metres), its turns in 65,536 ticks. */
interface Row {
  n: number;
  y: number;
  r: number;
  turns: number;
}

/**
 * From his feet to over his head. Whole turns in 65,536 ticks: the snapshot's tick, a u16, wraps with no jump.
 * 64 of them are a turn in 17 s; two rows never turn alike.
 */
export const ROWS: readonly Row[] = [
  { n: 7, y: 0.3, r: 1.35, turns: 64 },
  { n: 9, y: 1.15, r: 1.7, turns: -48 },
  { n: 6, y: 2, r: 1.35, turns: 80 },
  { n: 2, y: 2.6, r: 0.5, turns: -100 },
];

/** The stones, one bit each of BossState.stones, all of them in place. */
export const STONES = ROWS.reduce((n, row) => n + row.n, 0);
export const WHOLE = 2 ** STONES - 1;

/** A stone's place: its row, the bearing from him (radians, a yaw), its distance from his axis and its height over his feet. */
export interface Stone {
  row: number;
  yaw: number;
  r: number;
  y: number;
}

/** Stone `k`'s place at the snapshots' `tick` (any fraction), its rows turning, into `out`. */
export const stoneAt = (
  k: number,
  tick = 0,
  out: Stone = { row: 0, yaw: 0, r: 0, y: 0 },
): Stone => {
  let [row, i] = [0, k];
  while (i >= ROWS[row].n) {
    i -= ROWS[row++].n;
  }
  const { n, r, y, turns } = ROWS[row];
  out.row = row;
  out.yaw = norm(2 * Math.PI * ((i + (row % 2) / 2) / n + (turns * tick) / 65536));
  [out.r, out.y] = [r, y];
  return out;
};

/** The stone of `stones` that a shot from the bearing `yaw` breaks at `tick`: the nearest it in its turn; -1 with none. */
export const struckStone = (stones: number, yaw: number, tick: number): number => {
  let [best, least] = [-1, Infinity];
  for (let k = 0; k < STONES; k++) {
    const off = stones & (1 << k) ? Math.abs(turn(yaw, stoneAt(k, tick).yaw)) : Infinity;
    if (off < least) {
      [best, least] = [k, off];
    }
  }
  return best;
};
