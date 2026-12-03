// The Hunter's armour in his player's colour in deathmatch (the user, 2026-12-03): his shoulder
// plates and his chest armour, nothing else. His model is in the store once for every colour, so
// the paint goes on as it is drawn: by the vertex shader (Sm 6) on a rigid piece, here on a band.
import { STRIDE } from '../mesh';
import { room } from '../verts';
import type { Out } from '../verts';
import { alloy } from './model/constants';

/** The parts painted, one after the other in the model: a piece's painted vertices are one run. */
export const PAINTED = new Set(['Shoulder plates', 'Rib guard']);

/** A run of painted vertices: its first one and the one past its last. */
export type Run = [from: number, to: number];

/** The run `run` with three more vertices, the ones from `at` on. */
export const runTo = (run: Run | undefined, at: number): Run => [run?.[0] ?? at, at + 3];

/** The paint's shade on a vertex whose colour's three parts make `sum`: whole on the plates' alloy, darker on their bevels and seams. */
export const SHADE = 1 / (alloy[0] + alloy[1] + alloy[2]);

/** Paints the vertices of the run `run` in `rgb`, counted from the float `start` of `out`. */
export const repaint = (out: Out, start: number, [from, to]: Run, rgb: number[]): void => {
  const a = room(out, 0);
  for (let i = start + from * STRIDE; i < start + to * STRIDE; i += STRIDE) {
    const k = (a[i + 6] + a[i + 7] + a[i + 9]) * SHADE;
    a[i + 6] = rgb[0] * k;
    a[i + 7] = rgb[1] * k;
    a[i + 9] = rgb[2] * k;
  }
};
