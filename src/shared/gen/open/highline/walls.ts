// The parapets of an open Highline: WALL_H high on every edge of its floors, `sheer` so that no
// body gets over one, on the ramps' sides collided only (the client draws those along the slope).
// No DOM, no Node API.
import { TEX } from '../../../types';
import type { Brush } from '../../../world';
import { WALL_H, WALL_T } from '../data';
import type { Vec3, Wall } from '../types';
import { FOOT, GROUND } from './data';

export const parapets = (walls: Wall[], tint: Vec3): Brush[] =>
  walls.map((w): Brush => {
    const [a0, a1] = w.up ? [w.at - WALL_T, w.at] : [w.at, w.at + WALL_T];
    const y0 = GROUND + w.h - (w.bridge ? 0 : FOOT);
    const y1 = GROUND + w.h + WALL_H;
    const tex = w.bridge ? TEX.STEEL : TEX.CONCRETE;
    return {
      min: w.axis === 0 ? [a0, y0, w.from] : [w.from, y0, a0],
      max: w.axis === 0 ? [a1, y1, w.to] : [w.to, y1, a1],
      top: tex,
      side: tex,
      tint,
      sheer: true,
      slick: true,
      ...(w.slope ? { ghost: true } : {}),
    };
  });
