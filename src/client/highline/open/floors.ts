// An open map's floors by surface and the walls under their edges, drawn only: the bodies stand on
// the few boxes under them (OpenDef.slabs), which are not drawn.
import type { OpenDef, Wall } from '../../../shared/gen/open/types';
import { TEX } from '../../../shared/types';
import { STREET } from '../../city/data';
import type { Vec3 } from '../../mesh';
import { CORNERS } from '../../render/level';
import type { Out } from '../parts';
import { DECK_T } from './data';

/** A flat rectangle on axis `a` facing `up`, textured in the world's metres as the brushes are (render/level.ts). */
const plane = (out: Out, a: 0 | 1 | 2, up: 0 | 1, min: Vec3, max: Vec3, tex: number, w: number) => {
  const [p, q] = [(a + 1) % 3, (a + 2) % 3];
  const [du, dv] = a === 0 ? [2, 1] : a === 1 ? [0, 2] : [0, 1];
  const n: Vec3 = [0, 0, 0];
  n[a] = up ? 1 : -1;
  for (const [i, j] of CORNERS) {
    const v: Vec3 = [0, 0, 0];
    [v[a], v[p], v[q]] = [max[a], (i ? max : min)[p], (j ? max : min)[q]];
    out.push(...v, ...n, v[du], v[dv], tex, w);
  }
};

/** The face under a run of edge, from the floor down to the street, the ground or a bridge's underside. */
const side = (open: OpenDef, w: Wall, out: Out, light: number) => {
  const y = open.ground + w.h;
  const low = w.bridge ? y - DECK_T : w.deep ? STREET : open.ground;
  const at = (s: number, h: number): Vec3 => (w.axis === 0 ? [w.at, h, s] : [s, h, w.at]);
  plane(
    out,
    w.axis,
    w.up,
    at(w.from, low),
    at(w.to, y),
    w.bridge ? TEX.STEEL : TEX.CONCRETE,
    light,
  );
};

/** The floors and the walls under them into `out`, `code` a tint's light code. */
export const floors = (open: OpenDef, out: Out, code: (tint: Vec3) => number, wall: number) => {
  for (const { q, h, top, tint } of open.floors) {
    const y = open.ground + h;
    plane(out, 1, 1, [q[0], y, q[1]], [q[2], y, q[3]], top, code(tint) + 1);
    if (top === TEX.STEEL) {
      plane(out, 1, 0, [q[0], y - DECK_T, q[1]], [q[2], y - DECK_T, q[3]], top, code(tint) + 0.6);
    }
  }
  for (const w of open.walls) {
    // A ramp's sides are its own (ramps.ts).
    if (!w.slope) {
      side(open, w, out, wall + 1);
    }
  }
};
