import type { Brush } from '../world';
import { box, line, mine, note } from './boxes';
import { PLAYER_H } from '../constants';
import { METAL, MID } from './constants';
import { HULL, SHIP, WING } from './frame';

// ---------------------------------------------------------------------------------------------
// A way up for the buggies (the user, 2026-11-30): a sheet of the hull's skin, torn off and fallen
// across from red's wing to the middle section's back. A buggy that comes up
// the wing climbs it onto the back and, fast, jumps across it to blue's sheet. Blue's is its twin.

/**
 * The sheet, red's half: x0 and x1 (between the flank's two tears, x 47.5..55 and the gallery's at
 * 64..71, east of the back's hole at 53..58: a buggy's wheels on the back pass it), its thickness
 * where a runner walks under it, and how much a row of it rises over the next at most. It lies in
 * straight lengths from the back's edge down to the wing: each one's length and fall a metre, the
 * last on to where it lies on the wing. Over the shoulder it clears the skin's steps. Steeper than
 * 0.36, a buggy driven up the wing at full speed hits it as a wall where it leaves the wing's slope
 * and goes on at a walk: 17.8 m long, the shortest it climbs at speed (the user, 2026-11-30, asked
 * for half as long).
 */
export const RAMP = {
  x: [58, 62.5],
  thick: 0.3,
  rise: 0.08,
  bends: [[99, 0.36]],
};

/** The middle section's back, and the wing's root (the fairing's lip). */
const BACK = HULL.axis[1] + HULL.r;
const ROOT = MID + HULL.r + SHIP[1].fair[1][2];
/** Where the sheet's upper edge lies on the back: its edge over the shoulder. */
export const RAMP_TOP = MID + HULL.spine;
/** Each bend's start, z and y, from the upper edge. */
const STARTS = RAMP.bends.reduce<number[][]>(
  (l, [len, fall]) => {
    const [z, y] = l.at(-1)!;
    return [...l, [z + len, y - fall * len]];
  },
  [[RAMP_TOP, BACK]],
);

/** The wing's top at z on its first piece: from 8.5 m at the root down to 6.4 m at its end. */
const wingTop = (z: number): number => {
  const [v0, v1, , y0, y1] = WING.pieces[0];
  return y0 + ((y1 - y0) * ((z - ROOT) / WING.span - v0)) / (v1 - v0);
};
/** The sheet's top at z, from its upper edge out to where it lies on the wing. */
export const rampTop = (z: number): number => {
  const k = Math.max(
    0,
    RAMP.bends.findIndex((_, i) => z <= STARTS[i + 1][0]),
  );
  return STARTS[k][1] - RAMP.bends[k][1] * (z - STARTS[k][0]);
};
/** Where its lower edge rests on the wing. */
export const RAMP_Z = (() => {
  let z = RAMP_TOP;
  while (rampTop(z) > wingTop(z)) {
    z += 0.01;
  }
  return Math.round(z * 100) / 100;
})();
/** The z of its bends, from its upper edge to its lower one. */
export const RAMP_BENDS = [...STARTS.map(e => e[0]).filter(z => z < RAMP_Z), RAMP_Z];

/**
 * The sheet's rows, from the back's edge down to the wing, each RAMP.rise under the last and at the
 * sheet's top at its upper end, so the shoulder's skin never stands through it. Where a runner
 * stands under it (the fairing's ledge, on the way from the wing to the gallery) a plank RAMP.thick
 * thick; elsewhere down to the highest of the wreck's boxes under it (the shoulder, the wing),
 * touching it and never in it, 2 m thick at most. A road (Brush.road): the bots on foot keep to
 * their own ways (nav.ts). Called after the hull and the wing are noted.
 */
export const ramp = (): Brush[] => {
  const drop = BACK - rampTop(RAMP_Z);
  const rows = Math.ceil(drop / RAMP.rise - 1e-9);
  const step = drop / rows;
  const [xa, xb] = RAMP.x;
  const wreck = [...line, ...mine];
  // Where the sheet is at the height y.
  const at = (y: number) => {
    const k = Math.max(
      0,
      RAMP.bends.findIndex((_, i) => y >= STARTS[i + 1][1]),
    );
    return STARTS[k][0] + (STARTS[k][1] - y) / RAMP.bends[k][1];
  };
  return Array.from({ length: rows }, (_, k) => {
    const y = BACK - step * k;
    const [za, zb] = [at(y), k == rows - 1 ? RAMP_Z : at(y - step)];
    const under = wreck
      .filter(p => p.min[0] < xb && p.max[0] > xa && p.min[2] < zb && p.max[2] > za)
      .map(p => p.max[1])
      .filter(t => t < y);
    const floor = Math.max(...under);
    const low = y - RAMP.thick - floor > PLAYER_H + 0.1 ? y - RAMP.thick : Math.max(y - 2, floor);
    const b = note(mine, 'ramp', box(xa, low, za, xb, y, zb, METAL));
    return { ...b, road: true };
  });
};
