// Seraphfall's plates (docs/SERAPH.md): the walls a runner goes along (a feather on edge, a rib,
// the crest), each a thin box whose two flanks are touched. The flanks are drawn on the box's faces,
// fluted along the run within SKIN; the outline is where the shape is: it arches past the top and
// the foot, runs on past each end into a round blade that bends away from the lane (short where a
// floor or a face is near), and its rim is a soft half round.
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { LAYOUT } from '../../shared/seraph/level';
import { blend, grid, noise, rnd, sm, soften, tone, tube } from './mesh';
import type { Style, Vert } from './types';

/** The rows past each end of the box, as a share of the way out to the outline (the outline is the last's: the others only carry the bend): three where the blade is long enough to bend, two on a short one. */
const CAPS = [0.3, 0.62, 1];
const SHORT = [0.55, 1];
/** How long a blade past an end has its three rows, metres. */
const LONG = 2.5;
/** How far the outline stands off the box at its top and foot, and how far the rim bulges past it. */
const OFF = 0.35;
const RIM = 0.36;
/**
 * Over a floor, from UNDER under its top (a lip seen as its edge, reach.test.ts) to HEAD over it (the
 * head of a runner at the top of a second jump), no blade stands past an end.
 */
const UNDER = 1.3;
const HEAD = 4.2;
const EDGE_PAD = 1.5;
/** Metres between two stations up a flank over the box: a flute every two. */
const FLUTE = 1;
/** How deep a flute's groove is sunk into the flank (under SKIN), and how far the normals lean up and down across it. */
const SINK = 0.09;
const LEAN = 0.34;
/** Stations over the outline above the box and below it. */
const EDGE = 5;
/** The same below the box's foot, which a runner sees less. */
const KEEL = 3;
/** How far the blade past an end bends away from the lane: metres at a metre out, growing with the square. */
const BEND = 0.12;

const flat = (b: Piece) => b.max[1] - b.min[1] <= 2;

/** The floor a runner on this plate comes from: the middle of its lane across the plate (`t`) and the height of a hand over it. */
const lane = (p: Piece, t: number, l: number): [number, number] => {
  let best = Infinity;
  let at: [number, number] = [(p.min[t] + p.max[t]) / 2, (p.min[1] + p.max[1]) / 2];
  for (const b of LAYOUT) {
    if (b === p || !flat(b)) {
      continue;
    }
    const dl = Math.max(b.min[l] - p.max[l], 0, p.min[l] - b.max[l]);
    const dt = Math.max(b.min[t] - p.max[t], 0, p.min[t] - b.max[t]);
    const dy = Math.max(p.min[1] - 1 - b.max[1], 0, b.max[1] - p.max[1]);
    const d = dl * dl + dt * dt + 4 * dy * dy;
    if (d < best) {
      best = d;
      at = [(b.min[t] + b.max[t]) / 2, b.max[1] + 1.3];
    }
  }
  return at;
};

/**
 * How far past its end `e` (the way `s` along `l`) the outline may stand at the height `y`, metres,
 * up to `most`: nothing drawn over a floor up to a head's height over it, nor before another face.
 */
const room = (
  p: Piece,
  t: number,
  l: number,
  e: number,
  s: number,
  y: number,
  most: number,
  flush = false,
) => {
  const [t0, t1] = [p.min[t] - 0.3, p.max[t] + 0.3];
  let ok = most;
  for (const b of LAYOUT) {
    // A plate whose top is flush with its box's is a floor past its own ends too.
    if (b === p && !flush) {
      continue;
    }
    // A floor: a slab, a bone (the skull and the lintel are tall ones), or this plate's own flush top.
    const fl = flat(b) || b.kind == 'bone' || b === p;
    // Out of that height the blade may stand out as far as it is from it: never a cliff.
    const [lo, hi] = fl
      ? [Math.min(b === p ? Infinity : b.min[1] - 0.6, b.max[1] - UNDER), b.max[1] + HEAD]
      : [b.min[1] - 0.6, b.max[1] + 0.6];
    const dy = Math.max(lo - y, 0, y - hi);
    if (dy >= most) {
      continue;
    }
    // Clear of a floor's edge by as far as a runner sees it as that floor's (reach.test.ts).
    const pad = fl ? EDGE_PAD : 0.6;
    if (b.max[t] + pad < t0 || b.min[t] - pad > t1) {
      continue;
    }
    if (s > 0 ? b.max[l] + pad <= e : b.min[l] - pad >= e) {
      continue;
    }
    // Short of the face by the rim's bulge, so that the rim stays behind it.
    const gap = s > 0 ? b.min[l] - pad - e : e - b.max[l] - pad;
    ok = Math.min(ok, dy + Math.max(0, gap) - RIM);
  }
  return ok;
};

/**
 * The plate over the box of `p`, thin across x or z. `tip` is the way its bands lean along its
 * length (1 or -1). `flat` keeps its foot on the box's (the crest stands on the skull).
 */
export const plate = (o: number[], p: Piece, st: Style, tip: number, standing = false) => {
  const t = p.max[0] - p.min[0] < p.max[2] - p.min[2] ? 0 : 2;
  const l = 2 - t;
  const [l0, l1] = [p.min[l], p.max[l]];
  const [y0, y1] = [p.min[1], p.max[1]];
  const hw = (p.max[t] - p.min[t]) / 2;
  const ct = (p.max[t] + p.min[t]) / 2;
  const mid = standing ? y0 : (y0 + y1) / 2;
  const [middle, hand] = lane(p, t, l);
  const away = Math.sign(ct - middle) || tip;
  const at = (a: number, y: number, c: number): Vec3 => {
    const v: Vec3 = [0, y, 0];
    [v[l], v[t]] = [a, ct + c];
    return v;
  };
  // The arch is highest nearer the root: the outline falls away toward the tip.
  const arc = (u: number) => Math.sin(Math.PI * (tip > 0 ? u : 1 - u) ** 0.7) ** 0.8;
  // A flush top: the rim's round on the box's top, not over it.
  const top = (u: number) => y1 + (st.flush ? -RIM : OFF) + st.arch[0] * arc(u);
  const foot = (u: number) => (standing ? y0 : y0 - OFF - st.arch[1] * arc(u));
  // Stations up a flank: over the outline below the box, the flutes over it, the outline above.
  const flutes = Math.max(2, 2 * Math.round((y1 - y0) / FLUTE / 2));
  const below = standing ? 0 : KEEL;
  // On a flush top the flutes end where the rim's round starts, and no outline arches over it.
  const [fy, edge] = st.flush ? [y1 - RIM, 0] : [y1, EDGE];
  const stations = below + flutes + 1 + edge;
  const ys = (u: number): number[] => {
    const out: number[] = [];
    for (let k = 0; k < below; k++) {
      // Closer toward the outline, where it turns.
      out.push(foot(u) + (y0 - foot(u)) * (k / below) ** 0.7);
    }
    // A little uneven, like growth: each inner station off its place by up to a fifth of a step.
    for (let m = 0; m <= flutes; m++) {
      const jitter = m && m < flutes ? 0.4 * (rnd(m, y0 + l0) - 0.5) : 0;
      out.push(y0 + ((fy - y0) * (m + jitter)) / flutes);
    }
    for (let k = 1; k <= edge; k++) {
      out.push(y1 + (top(u) - y1) * (1 - (1 - k / edge) ** 1.4));
    }
    return out;
  };
  /** Over the flutes, a station sunk into a groove (1) or on a crest (-1); 0 over the outline. */
  const groove = (j: number) =>
    j < below || j > below + flutes
      ? 0
      : ((j - below) % 2 ? 1 : -1) * (0.6 + 0.6 * rnd(j - below, l0 + ct));
  const ends = [ys(0), ys(1)];
  // How far the outline runs on past each end at each station: a round blade, its tip a little over
  // the middle at the tip's end, no nearer a floor or a face than `room` and never a cliff.
  const reach = st.end ?? [0.4, 0.4];
  const ext = [-1, 1].map(s => {
    const y = ends[s > 0 ? 1 : 0];
    const most = reach[s > 0 == tip > 0 ? 1 : 0];
    const [yf, yt] = [y[0], y[y.length - 1]];
    // The tip's round is a little over the middle; the root's is a shoulder under the top.
    const c = yf + (yt - yf) * (s > 0 == tip > 0 ? 0.58 : 0.78);
    const free = y.map(v => room(p, t, l, s > 0 ? l1 : l0, s, v, most, st.flush));
    return y.map((v, j) => {
      const h = Math.abs(v - c) / (v > c ? yt - c : c - yf);
      // A full round (a superellipse), not a point: no chamfer where it meets the top.
      let e = most * Math.max(0, 1 - h ** 2.6) ** (1 / 2.6);
      for (let k = 0; k < y.length; k++) {
        e = Math.min(e, free[k] + Math.abs(v - y[k]));
      }
      return j == 0 || j == y.length - 1 ? 0 : e;
    });
  });
  const n = Math.max(2, Math.round((l1 - l0) / st.band));
  type Row = { a: number; u: number; g: number; s: number };
  const rows: Row[] = [];
  const caps = (s: number) => (reach[s > 0 == tip > 0 ? 1 : 0] >= LONG ? CAPS : SHORT);
  for (const g of [...caps(-1)].reverse()) {
    rows.push({ a: l0, u: 0, g, s: -1 });
  }
  for (let i = 0; i <= n; i++) {
    rows.push({ a: l0 + ((l1 - l0) * i) / n, u: i / n, g: 0, s: 0 });
  }
  for (const g of caps(1)) {
    rows.push({ a: l1, u: 1, g, s: 1 });
  }
  const yrow = rows.map(r => (r.s ? ends[r.s > 0 ? 1 : 0] : ys(r.u)));
  /** How much of its thickness the plate keeps at `y`: all of it over its box's foot. */
  const thick = (y: number) =>
    1 - (st.taper ?? 0) * Math.min(1, Math.max(0, (y0 - y) / 2.4)) ** 1.5;
  /** How far across `f` (-1 the foot, 0 the middle, 1 the top) the height `y` is at `u` along. */
  const across = (u: number, y: number) =>
    standing
      ? (y - y0) / (top(u) - y0)
      : y >= mid
        ? (y - mid) / (top(u) - mid)
        : (y - mid) / (mid - foot(u));
  /** The point of row `i` at station `j`, on the plane `c` off the middle (before the flutes), and how far its blade bends there per metre along. */
  const point = (i: number, j: number, c: number): [Vec3, number] => {
    const r = rows[i];
    const y = yrow[i][j];
    const out = r.s ? ext[r.s > 0 ? 1 : 0][j] * r.g : 0;
    const f = Math.abs(across(r.u, y));
    const q = at(r.a + r.s * out + tip * st.slant * f * Math.sin(Math.PI * r.u), y, c);
    q[t] += away * BEND * out * out;
    return [q, away * 2 * BEND * out * r.s];
  };
  /** The flank's colour: the style's, a bump at two scales, worn pale at hand height. */
  const shade = (i: number, q: Vec3) => {
    const r = rows[i];
    const col = st.paint(r.u, Math.max(-1.2, Math.min(1.2, across(r.u, q[1]))), i);
    const w = sm(1 - Math.abs(q[1] - hand) / 1.1) * (r.s ? 1 - r.g : 1);
    // The flutes are relief alone (their normals): no band of tone along them.
    const k = (0.88 + 0.24 * noise(q, 0.6)) * (0.9 + 0.2 * noise(q, 0.13)) * (1 + 0.28 * w);
    return tone(col, k);
  };
  for (const s of [-1, 1]) {
    grid(
      o,
      rows.length - 1,
      stations - 1,
      (i, j): Vert => {
        // The flutes fade out over the blade past each end, so they never fan out round it.
        const g = groove(j) * (st.flute ?? 1) * (rows[i].s ? 1 - sm(rows[i].g / 0.65) : 1);
        const [q, slope] = point(i, j, s * (hw - SINK * Math.max(0, g)));
        if (st.taper) {
          const off = q[t] - ct;
          q[t] = ct + off * thick(q[1]);
        }
        const m: Vec3 = [0, -LEAN * g + (st.ridge ?? 0) * (j % 2 ? 1 : -1) * (g ? 0 : 1), 0];
        m[t] = s;
        m[l] = (rows[i].s ? 0 : i % 2 ? st.groove : -st.groove) - s * slope;
        return [q, unit(m), shade(i, q)];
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
        st.horn ?? st.layer,
      );
    }
  }
  if (st.shaft) {
    // The quill: the shaft bare out of the root's end, at the middle of the plate's thickness.
    // As long as there is room past the root at its height, up to 5 m.
    const root = tip > 0 ? l0 : l1;
    const free = Math.max(0, room(p, t, l, root, -tip, mid, 5, st.flush));
    const path = [0.4, -1.5, -3.2, -5]
      .filter((d, i) => i < 2 || -d <= free)
      .map((d, i) => {
        const e = Math.max(d, -free);
        return at(root + tip * e, mid - 0.06 * i * i, away * BEND * Math.max(0, -e) ** 2 * 0.5);
      });
    tube(
      o,
      path,
      i => [0.42 - 0.09 * i],
      6,
      () => st.shaft!,
      [0, 1, 0],
      false,
      st.horn ?? st.layer,
    );
  }
  // The rim: a half round from one flank to the other all round the outline (foot, the far end,
  // the top, the near end), bulging out of it.
  const last = rows.length - 1;
  const top1 = stations - 1;
  const loop: [number, number][] = [];
  if (!standing) {
    for (let i = 0; i < last; i++) {
      loop.push([i, 0]);
    }
  }
  for (let j = 0; j < top1; j++) {
    loop.push([last, j]);
  }
  for (let i = last; i > 0; i--) {
    loop.push([i, top1]);
  }
  for (let j = top1; j >= (standing ? 0 : 1); j--) {
    loop.push([0, j]);
  }
  const pts = loop.map(([i, j]) => point(i, j, 0)[0]);
  // Points the caps fold onto one place are one point of the rim.
  const keep = pts.filter((q, k) => {
    const b = pts[(k + pts.length - 1) % pts.length];
    return Math.hypot(q[0] - b[0], q[1] - b[1], q[2] - b[2]) > 0.05;
  });
  const shades = keep.map(q => {
    const k = pts.indexOf(q);
    return shade(loop[k][0], q);
  });
  const nk = keep.length;
  const from = o.length;
  grid(
    o,
    standing ? nk - 1 : nk,
    3,
    (i, j): Vert => {
      const k = i % nk;
      const e = keep[k];
      const [b, c] = [keep[(k + nk - 1) % nk], keep[(k + 1) % nk]];
      // Out of the outline in the plate's plane: the tangent turned a quarter (the loop runs foot first, so outward is to its right).
      const da = c[l] - b[l];
      const dy = c[1] - b[1];
      const len = Math.hypot(da, dy) || 1;
      const out: Vec3 = [0, -da / len, 0];
      out[l] = dy / len;
      const a = (j / 3) * Math.PI;
      const half = hw * thick(e[1]);
      const q: Vec3 = [e[0] + out[0] * RIM * Math.sin(a), e[1] + out[1] * RIM * Math.sin(a), e[2]];
      q[l] = e[l] + out[l] * RIM * Math.sin(a);
      q[t] = e[t] - Math.cos(a) * half;
      const m: Vec3 = [out[0] * Math.sin(a), out[1] * Math.sin(a), 0];
      m[l] = out[l] * Math.sin(a);
      m[t] = -Math.cos(a);
      return [q, unit(m), blend(shades[k], st.paint(0.5, 1.2, k), 0.35)];
    },
    st.horn ?? st.layer,
  );
  soften(o, from, 0.2);
};
