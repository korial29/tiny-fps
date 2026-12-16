// The parapets round a generated Highline half's roofs (plan.ts): a low wall along every edge but
// where a crossing meets it (Block.open), so that a fight on a roof does not end in the street.
// A runner is stopped by one, never thrown over it (VAULT_DROP). No DOM, no Node API.
import { pad } from '../../highline/brushes';
import { RED, TEAL } from '../../highline/constants';
import type { Brush } from '../../world';
import { HIGH, PARAPET_H, RAIL } from './data';
import type { Block, Vec3 } from './types';

/** The stretches of [a, b] left once the openings are taken out, in order. */
const cut = (a: number, b: number, holes: [number, number][]): [number, number][] => {
  const out: [number, number][] = [];
  let at = a;
  for (const [h0, h1] of [...holes].sort((p, q) => p[0] - q[0])) {
    if (h0 > at) {
      out.push([at, Math.min(h0, b)]);
    }
    at = Math.max(at, h1);
  }
  if (b > at) {
    out.push([at, b]);
  }
  return out.filter(([p, q]) => q - p > 0.05);
};

/**
 * The parapets of one roof as painted trims: the tower's in its team's colour, the high route's
 * TEAL (dress.ts HIGH), the others in `trim`; none on the plaza's centre line.
 */
export const parapets = (b: Block, trim: Vec3): Brush[] => {
  const [x0, z0, x1, z1] = b.q;
  const [y0, y1] = [b.h, b.h + PARAPET_H];
  const tint = b.kind === 'tower' ? RED : b.kind === 'cell' && b.h >= HIGH ? TEAL : trim;
  const wall = (p: Vec3, q: Vec3) => pad(p[0], p[1], p[2], q[0], q[1], q[2], tint);
  const holes = (edge: number) =>
    b.open.filter(([e]) => e === edge).map(([, p, q]): [number, number] => [p, q]);
  const out: Brush[] = [];
  // The z edges run the whole width, corners included; the x edges between them.
  for (const [edge, z] of [
    [1, z0],
    [3, z1 - RAIL],
  ]) {
    if (edge === 1 && b.kind === 'plaza') {
      continue;
    }
    for (const [p, q] of cut(x0, x1, holes(edge))) {
      out.push(wall([p, y0, z], [q, y1, z + RAIL]));
    }
  }
  const [s0, s1] = [b.kind === 'plaza' ? z0 : z0 + RAIL, z1 - RAIL];
  for (const [edge, x] of [
    [0, x0],
    [2, x1 - RAIL],
  ]) {
    for (const [p, q] of cut(s0, s1, holes(edge))) {
      out.push(wall([x, y0, p], [x + RAIL, y1, q]));
    }
  }
  return out;
};
