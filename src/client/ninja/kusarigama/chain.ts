// The kusarigama's chain (the user, 2026-12-03), from one point to another with some sag: links one
// can see close by, flat bars for links at mid range, and past that a thin line whose width follows
// the distance, so that it never falls under a pixel and shimmers. The links are counted from the
// weight's end: flying out they come out of the hand, they do not slide along the chain.
import { SHINE, STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import type { Lod } from '../../shape/cache';

/** Metres a link takes along the chain, its own length, its width and its wire's radius. */
const LINK = { pitch: 0.027, long: 0.037, wide: 0.0215, wire: 0.0034 };
/** Within these metres of the eye a link is whole, then a flat bar, then the line takes over. */
const [RINGS, BARS] = [0.95, 3.6];
/** The whole links and the bars a chain in flight has at most: past them the cheaper kind takes over. */
const MOST = [9, 24];
/** The same for one that goes past the eye: the whole ones where it does. */
export const PAST = [18, 0];
/** The whole links of a chain in hand at most. */
const HAND = 20;
/** From a link's middle to what its end hangs on. */
const END = LINK.long / 2 - LINK.wire;
/**
 * In flight the links are larger the further they are from the eye, from `from` metres on, `per` a
 * metre, up to `most` times: at their true size the own chain, nearly end on, was lost against the roof.
 */
const GROW = { from: 0.6, per: 0.9, most: 2.6 };
/** Another's chain, seen from the side, grows no more than this: as wide as the line it runs into. */
const ASIDE = 1.3;
/** The line: a segment's length (m), and its radius: this much a metre of distance, never under the wire. */
const LINE = { long: 0.6, per: 0.0028, least: 0.0055 };
/** A link's steel, and the line's: darker, as the light between the links is lost in it. */
const STEEL = [0.5, 0.52, 0.56];
const DULL = [0.32, 0.33, 0.36];

/** The pieces its curve is measured in, and the scratch for their lengths. */
const PIECES = 12;
const upTo = new Float64Array(PIECES + 1);

/** Scratch: a bar's steel `d` metres away, from the links' to the line's. */
const grey = [0, 0, 0];
const darker = (d: number) => {
  const k = Math.min(Math.max((d - RINGS) / (BARS - RINGS), 0), 1);
  for (let i = 0; i < 3; i++) {
    grey[i] = STEEL[i] + (DULL[i] - STEEL[i]) * k;
  }
  return grey;
};

/** A shape's corners: position (across, up, along) and normal, six numbers each. */
const ringLink = (() => {
  const v: number[] = [];
  const [round, sides] = [6, 3];
  const { long, wide, wire } = LINK;
  const at = (i: number, j: number) => {
    const a = (i * 2 * Math.PI) / round;
    const b = (j * 2 * Math.PI) / sides;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const r = wire * Math.cos(b);
    v.push(
      (wide / 2 - wire + r) * c,
      wire * Math.sin(b),
      (long / 2 - wire + r) * s,
      Math.cos(b) * c,
      Math.sin(b),
      Math.cos(b) * s,
    );
  };
  for (let i = 0; i < round; i++) {
    for (let j = 0; j < sides; j++) {
      for (const [a, b] of [
        [0, 0],
        [0, 1],
        [1, 1],
        [0, 0],
        [1, 1],
        [1, 0],
      ]) {
        at(i + a, j + b);
      }
    }
  }
  return v;
})();

/** A bar near as wide and as thick as a link, thickest at its middle: each a quarter turn from the last, they read as links. */
const barLink = (() => {
  const v: number[] = [];
  const [x, y, z] = [LINK.wide * 0.38, LINK.wire * 1.5, LINK.long / 2 - LINK.wire];
  const l = Math.hypot(1 / x, 1 / y);
  for (let k = 0; k < 4; k++) {
    const [a, b] = [k & 1 ? 1 : -1, k & 2 ? 1 : -1];
    const n = [a / x / l, b / y / l, 0];
    const quad = [
      [a * x, 0, -z],
      [0, b * y, -z],
      [0, b * y, z],
      [a * x, 0, -z],
      [0, b * y, z],
      [a * x, 0, z],
    ];
    for (const p of a * b > 0 ? quad : quad.reverse()) {
      v.push(...p, ...n);
    }
  }
  return v;
})();

/** Writes `src` at (px, py, pz), `k` times its size, along t, its width along s and its height along n, in `rgb`. */
const put = (
  out: Out,
  src: number[],
  px: number,
  py: number,
  pz: number,
  t: Vec3,
  s: Vec3,
  n: Vec3,
  rgb: number[],
  k: number,
) => {
  const a = room(out, (src.length / 6) * STRIDE);
  let w = out.length;
  for (let i = 0; i < src.length; i += 6) {
    const x = src[i] * k;
    const y = src[i + 1] * k;
    const z = src[i + 2] * k;
    const u = src[i + 3];
    const v = src[i + 4];
    const q = src[i + 5];
    a[w++] = px + s[0] * x + n[0] * y + t[0] * z;
    a[w++] = py + s[1] * x + n[1] * y + t[1] * z;
    a[w++] = pz + s[2] * x + n[2] * y + t[2] * z;
    a[w++] = s[0] * u + n[0] * v + t[0] * q;
    a[w++] = s[1] * u + n[1] * v + t[1] * q;
    a[w++] = s[2] * u + n[2] * v + t[2] * q;
    a[w++] = rgb[0];
    a[w++] = rgb[1];
    a[w++] = SHINE;
    a[w++] = rgb[2];
  }
  out.length = w;
};

/** The line's section: three sides of a prism. */
const COS = [1, -0.5, -0.5];
const SIN = [0, Math.sqrt(3) / 2, -Math.sqrt(3) / 2];

/** A prism from a to b, its radius `ra` to `rb`, round the axes s and n. */
const prism = (out: Out, a: Vec3, b: Vec3, ra: number, rb: number, s: Vec3, n: Vec3) => {
  const v = room(out, 18 * STRIDE);
  let w = out.length;
  for (let k = 0; k < 18; k++) {
    // Each side's two triangles: near, near next, far next; near, far next, far.
    const j = Math.floor(k / 6);
    const c = k % 6;
    const far = c == 2 || c > 3;
    const i = (j + +(c == 1 || c == 2 || c == 4)) % 3;
    const p = far ? b : a;
    const r = far ? rb : ra;
    const x = s[0] * COS[i] + n[0] * SIN[i];
    const y = s[1] * COS[i] + n[1] * SIN[i];
    const z = s[2] * COS[i] + n[2] * SIN[i];
    v[w++] = p[0] + x * r;
    v[w++] = p[1] + y * r;
    v[w++] = p[2] + z * r;
    v[w++] = x;
    v[w++] = y;
    v[w++] = z;
    v[w++] = DULL[0];
    v[w++] = DULL[1];
    v[w++] = SHINE;
    v[w++] = DULL[2];
  }
  out.length = w;
};

/**
 * Appends the chain from `a` to `b` (its weight's end), hanging `sag` metres under the straight line
 * at its middle. `eye` picks each link's detail by its distance, or a level of detail for all of it
 * (0 the line, 1 the bars, 2 the links). `most`: the whole links and the bars it has at most when `eye` picks.
 */
export const chain = (out: Out, a: Vec3, b: Vec3, sag: number, eye: Vec3 | Lod, most = MOST) => {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(dx, dy, dz);
  if (l < 0.01) {
    return;
  }
  // The curve's length up to each of its pieces: the links are as far apart on its steep ends.
  for (let i = 1; i <= PIECES; i++) {
    const dip = (4 * sag * (1 - (2 * i - 1) / PIECES)) / PIECES;
    upTo[i] = upTo[i - 1] + Math.hypot(dx / PIECES, dy / PIECES - dip, dz / PIECES);
  }
  const long = upTo[PIECES];
  const lod = typeof eye === 'number' ? eye : -1;
  const e = typeof eye === 'number' ? a : eye;
  let [rings, bars] = lod < 0 ? most : [HAND, 99];
  // The last link's end is on `b`, and the first one reaches `a`.
  const last = Math.max(long - END, 0);
  let s = last % LINK.pitch;
  s -= s > END ? LINK.pitch : 0;
  // The links turn a quarter each; the first's turn keeps the last's the same.
  let turn = Math.round((last - s) / LINK.pitch) & 1;
  /** The share of the way from `a` to `b` at `d` metres along it. */
  const share = (d: number) => {
    let i = 1;
    while (i < PIECES && upTo[i] < d) {
      i++;
    }
    return Math.min((i - 1 + (d - upTo[i - 1]) / (upTo[i] - upTo[i - 1])) / PIECES, 1);
  };
  const point = (d: number): Vec3 => {
    const x = share(d);
    return [a[0] + dx * x, a[1] + dy * x - 4 * sag * x * (1 - x), a[2] + dz * x];
  };
  const t: Vec3 = [0, 0, 0];
  const side: Vec3 = [0, 0, 0];
  const up: Vec3 = [0, 0, 0];
  /** The frame along the chain at the share x of it. */
  const face = (x: number) => {
    t[0] = dx;
    t[1] = dy - 4 * sag * (1 - 2 * x);
    t[2] = dz;
    const n = Math.hypot(t[0], t[1], t[2]);
    t[0] /= n;
    t[1] /= n;
    t[2] /= n;
    // Square to it: across the vertical, or across x for a chain that hangs.
    const flat = Math.abs(t[1]) < 0.95;
    side[0] = flat ? -t[2] : 0;
    side[1] = flat ? 0 : t[2];
    side[2] = flat ? t[0] : -t[1];
    const m = Math.hypot(side[0], side[1], side[2]);
    side[0] /= m;
    side[1] /= m;
    side[2] /= m;
    up[0] = side[1] * t[2] - side[2] * t[1];
    up[1] = side[2] * t[0] - side[0] * t[2];
    up[2] = side[0] * t[1] - side[1] * t[0];
  };
  const grown = Math.hypot(a[0] - e[0], a[1] - e[1], a[2] - e[2]) < RINGS ? GROW.most : ASIDE;
  const stop = lod > 0 ? last + 1e-6 : long - 1e-6;
  // How far back the line starts to be in the last link.
  let tied = 0;
  while (s < stop) {
    const p = point(s);
    const d = Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]);
    face(share(s));
    const k = lod < 0 ? Math.min(Math.max(1, 1 + (d - GROW.from) * GROW.per), grown) : 1;
    const whole = (lod < 0 ? d < RINGS : lod == 2) && rings > 0;
    if (whole || ((lod < 0 ? d < BARS : lod > 0) && bars > 0)) {
      // Each link on its edge to the last.
      put(
        out,
        whole ? ringLink : barLink,
        p[0],
        p[1],
        p[2],
        t,
        turn ? up : side,
        turn ? side : up,
        // Dark in flight, against a pale roof or the sky.
        whole || lod >= 0 ? STEEL : darker(d),
        k,
      );
      if (whole) {
        rings--;
      } else {
        bars--;
      }
      turn ^= 1;
      s += LINK.pitch * k;
      tied = (LINK.pitch * k) / 2;
      continue;
    }
    const next = Math.min(s + LINE.long, long);
    const q = point(next);
    const far = Math.hypot(q[0] - e[0], q[1] - e[1], q[2] - e[2]);
    const r = (x: number) => Math.max(LINE.least, lod < 0 ? x * LINE.per : LINE.least * 1.6);
    prism(out, tied ? point(s - tied) : p, q, r(d), r(far), side, up);
    tied = 0;
    s = next;
  }
};
