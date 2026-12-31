// The man's cuts with a shape of their own (the user, 2026-12-31): the short crop and the full cut,
// after the woman's styles in SHELLS. The shaved head and the buzz are his painted scalp alone.
import { bell } from '../../shape/bell';
import { lerp } from '../../shape/vec';
import { curve, ease } from '../maths';
import type { Shell } from '../shells';
import {
  COMBED,
  CROWN,
  FRINGE,
  FULL,
  FULL_HEM,
  LIGHT,
  PART,
  RELIEF,
  UNDER,
  SHORT,
  SHORT_HEM,
} from './data';

/** Between the two of `v`, the share `k` of the way. */
const mix = ([p, q]: number[], k: number) => lerp(p, q, k);
const fringe = (a: number) => bell(-a - FRINGE.at, FRINGE.wide);

/** The crop: thick on top, cut square over the forehead, down to a fade over the ears; short clumps. */
const short: Shell = {
  low: a => curve(SHORT_HEM, Math.abs(a)),
  off: (a, t) => {
    const ahead = bell(a, SHORT.wide);
    const edge = mix([SHORT.edge, SHORT.front], ahead);
    return edge + (SHORT.top - edge) * (1 - t ** mix(SHORT.sharp, ahead));
  },
  loose: () => 1,
  tip: 0.15,
  clump: 0.42,
  cards: 0.7,
  broad: 1.25,
  fray: 0.3,
  give: 0.05,
  light: LIGHT,
  crown: CROWN,
  relief: RELIEF,
  under: UNDER,
};

/** The full cut: parted on his right, swept over to his left, a lock down his temple, down to the ears' tops and the nape. */
// Its turns are taken from his left (-a), where it is swept to.
const full: Shell = {
  low: a => curve(FULL_HEM, Math.abs(a)) - FRINGE.low * fringe(a),
  off: (a, t) => {
    const [cs, across] = [Math.cos(a), -Math.sin(a) * t];
    const run = ease(PART.back[0], PART.back[1], cs);
    const beyond = run * ease(PART.at + PART.wide, PART.at - PART.wide, across);
    const ahead = bell(-a - 0.15, FULL.wide);
    const edge = mix([FULL.edge - FULL.nape * Math.max(-cs, 0), FULL.front], ahead);
    const body =
      edge +
      (FULL.top - edge) * (1 - t ** mix(FULL.sharp, ahead)) +
      FULL.back * Math.max(-cs, 0) * Math.sin(Math.PI * t);
    return body * (1 - PART.flat * beyond) - PART.deep * run * bell(across - PART.at, PART.wide);
  },
  loose: () => 1,
  tip: 0.2,
  comb: a => -COMBED * Math.max(Math.cos(a), 0) * ease(-0.9, -0.3, -a),
  cards: 0.8,
  broad: 1.15,
  fray: 0.4,
  give: 0.15,
  light: LIGHT,
  crown: CROWN,
  relief: RELIEF,
  under: UNDER,
};

export const MEN: Shell[] = [short, full];
