// Seraphfall's plates (docs/SERAPH.md): the walls a runner goes along (a feather on edge, a rib,
// the crest), each a thin box whose two flanks are touched. The flanks are drawn flat on the box's
// faces; the outline is where the shape is: it arches past the top and the foot, rounds off past
// both ends, and its rim is a soft half round.
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { grid, soften, tube } from './mesh';
import type { Style, Vert } from './types';

/**
 * How far past each end of its box a plate's outline rounds off, metres, and the steps of that
 * round. Short: a floor often starts where a wall ends, and nothing drawn may stand on it.
 */
const CAP = 0.25;
const CAPS = [0.45, 0.75, 0.93, 1];
/** How far the outline stands off the box at its corners, and how far the rim bulges past it. */
const OFF = 0.35;
const RIM = 0.45;

/**
 * The plate over the box of `p`, thin across x or z. `tip` is the way its bands lean along its
 * length (1 or -1). `flat` keeps its foot on the box's (the crest stands on the skull).
 */
export const plate = (o: number[], p: Piece, st: Style, tip: number, flat = false) => {
  const t = p.max[0] - p.min[0] < p.max[2] - p.min[2] ? 0 : 2;
  const l = 2 - t;
  const [l0, l1] = [p.min[l], p.max[l]];
  const [y0, y1] = [p.min[1], p.max[1]];
  const hw = (p.max[t] - p.min[t]) / 2;
  const ct = (p.max[t] + p.min[t]) / 2;
  const mid = flat ? y0 : (y0 + y1) / 2;
  const at = (a: number, y: number, c: number): Vec3 => {
    const v: Vec3 = [0, y, 0];
    [v[l], v[t]] = [a, ct + c];
    return v;
  };
  const n = Math.max(2, Math.round((l1 - l0) / st.band));
  // Stations along the plate: where, how far along (0 to 1 over the box) and how much of the height is left (the caps).
  const rows: number[][] = [];
  for (const f of [...CAPS].reverse()) {
    rows.push([l0 - CAP * f, 0, Math.sqrt(1 - f * f)]);
  }
  for (let i = 0; i <= n; i++) {
    rows.push([l0 + ((l1 - l0) * i) / n, i / n, 1]);
  }
  for (const f of CAPS) {
    rows.push([l1 + CAP * f, 1, Math.sqrt(1 - f * f)]);
  }
  // The arch is highest nearer the root: the outline falls away toward the tip.
  const arc = (u: number) => Math.sin(Math.PI * (tip > 0 ? u : 1 - u) ** 0.7) ** 0.8;
  const top = (r: number[]) => mid + (y1 + OFF + st.arch[0] * arc(r[1]) - mid) * r[2];
  const foot = (r: number[]) =>
    flat ? y0 : mid - (mid - y0 + OFF + st.arch[1] * arc(r[1])) * r[2];
  const spans = st.across ?? 4;
  const fs = Array.from({ length: spans + 1 }, (_, j) => (flat ? j / spans : (2 * j) / spans - 1));
  /** How much of its thickness the plate keeps at `y`: all of it over its box's foot. */
  const thick = (y: number) =>
    1 - (st.taper ?? 0) * Math.min(1, Math.max(0, (y0 - y) / 2.4)) ** 1.5;
  /** The point of the station i at `f` across the plate (-1 the foot, 1 the top), on the plane `c` off the middle. */
  const point = (i: number, f: number, c: number): Vec3 => {
    const r = rows[i];
    const y = f >= 0 ? mid + f * (top(r) - mid) : mid + f * (mid - foot(r));
    return at(r[0] + tip * st.slant * Math.abs(f) * Math.sin(Math.PI * r[1]), y, c);
  };
  for (const s of [-1, 1]) {
    grid(
      o,
      rows.length - 1,
      fs.length - 1,
      (i, j): Vert => {
        const m: Vec3 = [0, (st.ridge ?? 0) * (j % 2 ? 1 : -1), 0];
        [m[t], m[l]] = [s, i % 2 ? st.groove : -st.groove];
        const q = point(i, fs[j], s * hw);
        if (st.taper) {
          q[t] = ct + (q[t] - ct) * thick(q[1]);
        }
        return [q, unit(m), st.paint(rows[i][1], fs[j], i)];
      },
      st.layer,
    );
    if (st.shaft) {
      const path = [0, 0.25, 0.5, 0.75, 1].map(u => at(l0 + (l1 - l0) * u, mid, s * hw));
      tube(
        o,
        path,
        () => [0.12],
        6,
        () => st.shaft!,
        [0, 1, 0],
        false,
        st.layer,
      );
    }
  }
  if (st.shaft) {
    // The quill: the shaft bare out of the root's end, at the middle of the plate's thickness.
    const root = tip > 0 ? l0 : l1;
    const path = [0.4, -1.5, -3.2, -5].map((d, i) => at(root + tip * d, mid - 0.06 * i * i, 0));
    tube(
      o,
      path,
      i => [0.42 - 0.09 * i],
      6,
      () => st.shaft!,
      [0, 1, 0],
      false,
      st.layer,
    );
  }
  // The rim: a half round from one flank's outline to the other's, bulging out of the outline.
  for (const f of flat ? [1] : [-1, 1]) {
    const from = o.length;
    grid(
      o,
      rows.length - 1,
      3,
      (i, j): Vert => {
        const e = point(i, f, 0);
        // Out of the middle line; past an end of the box, out of that end's middle: the cap closes round it.
        const c = at(Math.min(Math.max(rows[i][0], l0), l1), mid, 0);
        const out = unit([e[0] - c[0], e[1] - c[1] + f * 1e-3, e[2] - c[2]]);
        const a = (j / 3) * Math.PI;
        const q: Vec3 = [0, 0, 0];
        q[t] = -Math.cos(a) * hw * thick(e[1]);
        const w = RIM * Math.sin(a) * rows[i][2];
        return [
          [e[0] + q[0] + out[0] * w, e[1] + out[1] * w, e[2] + q[2] + out[2] * w],
          out,
          st.paint(rows[i][1], f * 1.2, i),
        ];
      },
      st.layer,
    );
    soften(o, from, 0.2);
  }
};
