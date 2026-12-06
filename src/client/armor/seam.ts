// The split of the trunk's skin under a plate (the user, 2026-12-06: a jagged crack across the
// ninja's breastplate under the shoulder pad, read as a mesh fault). At the armpits (SPLIT,
// lofts.ts) two rings sit at one height, the torso's and the shoulders', with their own corners
// and their own counts of them: on the chest the strip between them has no width, and the plate
// cut from the skin under it and the one cut from the skin over it meet in T-junctions, each set
// off along its own corners' normals: up to 2 mm apart in a sawtooth, the suit dark through it.
// cooking() hangs a curtain of the plate under each edge along the split (onSplit) to close it.
import { SPLIT } from '../skin/lofts';
import type { Corner } from './types';

const EPS = 1e-5;

/** Whether a corner lies on the split, at rest. */
const at = (c: Corner) => Math.abs(c[1] - SPLIT) < EPS;

/** Whether a skin triangle (its corners at rest) is one of the strip's, wholly on the split. */
export const inSplit = (tri: Corner[]) => tri.every(at);

/**
 * Whether the edge p q of a piece of a skin triangle `tri` (its corners at rest) runs along one of
 * the triangle's edges on the split: not for a triangle of the strip itself, wholly on it.
 */
export const onSplit = (tri: Corner[], p: Corner, q: Corner) =>
  !inSplit(tri) && at(p) && at(q) && [0, 1, 2].some(e => p[3 + e] < EPS && q[3 + e] < EPS);
