// The man's close hair (the user, 2026-12-31): solid tapered locks laid along the way the hair is
// combed, each with a crest and two sides, their roots and edges sunk in the shell under them. No
// strand cards: at the character screen's size those read as speckle, and in classic as nothing.
import { cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { HAIR_ROOT, HAIR_SPAN } from '../../mesh';
import { along } from '../../shape/vec';
import { nape, section } from '../../skin/head';
import { MIDDLE } from '../data';
import { clamp, ease } from '../maths';
import { LIGHT, MATTE, SHADE } from './data';

/** A cut as the locks are laid on it. */
export interface Cut {
  /** Its lower edge at the angle `a` from the front. */
  low: (a: number) => number;
  /** How far off the skull it stands at the angle `a` and the height `y`, at the point `at`. */
  off: (a: number, y: number, at: Vec3) => number;
  /** The way it is combed at a point of the head, of any length. */
  way: (at: Vec3) => Vec3;
  size: {
    tries: number;
    long: number;
    wide: number;
    high: number;
    steps: number;
    stray: number;
    lift: number;
    uneven: number;
  };
}

/** The point of the skull the way `d` from MIDDLE, found by halving. */
const skullAt = (d: Vec3): Vec3 => {
  let [lo, hi] = [0.05, 0.14];
  for (let i = 0; i < 11; i++) {
    const r = (lo + hi) / 2;
    const [x, y, z] = along(MIDDLE, d, r);
    const [rx, zf, zb, cz] = section(Math.min(y, 1.802));
    const cs = -(z - cz) / (Math.hypot(x, z - cz) || 1);
    const e = cs > 0 ? 2.2 : 2.1;
    const over =
      y > 1.802 ||
      (Math.abs(x) / (rx * nape(y, cs))) ** e + (Math.abs(z - cz) / (cs > 0 ? zf : zb)) ** e > 1;
    [lo, hi] = over ? [lo, r] : [r, hi];
  }
  return along(MIDDLE, d, lo);
};
/** The way `v` along the head at the way out `n`. */
const flat = (v: Vec3, n: Vec3): Vec3 => unit(along(v, n, -dot(v, n)));

/**
 * The locks of `cut`, as cardsOf() gives a style's cards: place, normal, how light, how free (not
 * at all), the layer, and -1 for what the shader neither cuts in strands nor frays.
 */
export const locksOf = (cut: Cut, seed: number): Float32Array => {
  let s = Math.imul(seed, 0x9e3779b1);
  const rnd = () => {
    s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d);
    s = Math.imul(s ^ (s >>> 12), 0x297a2d39);
    return ((s ^= s >>> 15) >>> 0) / 4294967296;
  };
  const { tries, long, wide, high, steps, stray, lift, uneven } = cut.size;
  const layer = HAIR_ROOT - HAIR_SPAN * MATTE;
  const out: number[] = [];
  for (let i = 0; i < tries; i++) {
    // Evenly over the upper half and a little under it, each a little off its place.
    const up = 1 - (1.62 * (i + rnd())) / tries;
    const turn = i * 2.39996 + rnd() * 0.12;
    const round = Math.sqrt(Math.max(1 - up * up, 0));
    let d: Vec3 = [round * Math.sin(turn), up, -round * Math.cos(turn)];
    const [bend, size, raise, lit] = [rnd() - 0.5, 0.7 + 0.6 * rnd(), rnd(), rnd() - 0.5];
    const length = long * (0.65 + 0.7 * rnd());
    const tilt = stray * 2 * (rnd() - 0.5);
    const rows: { p: Vec3; n: Vec3; side: Vec3; w: number; h: number; k: number }[] = [];
    for (let k = 0; k <= steps; k++) {
      const u = k / steps;
      const at = skullAt(d);
      const a = Math.atan2(at[0], MIDDLE[2] - at[2]);
      const over = at[1] - cut.low(a);
      if (!k && over < 0) {
        break;
      }
      const go = flat(cut.way(at), d);
      const across = cross(d, go);
      const turned = tilt + bend * stray * u;
      const to = unit(along(along([0, 0, 0], go, Math.cos(turned)), across, Math.sin(turned)));
      const off = cut.off(a, at[1], at);
      // Over the face a tip may pass the edge; at the sides and the nape it thins out on it.
      const kept = Math.max(ease(0.2, 0.6, Math.cos(a)), ease(-0.002, 0.016, over));
      // None stands over the painted hair where the cut has thinned into it.
      const thick = clamp((off - 0.003) / 0.008);
      const full = Math.min(1, 0.45 + u * 2.4) * (1 - ease(0.45, 1.05, u) * 0.93);
      const base = off + thick * (uneven * (raise - 0.4) + lift * u * u) * Math.min(1, u * 3);
      rows.push({
        p: along(at, d, base - 0.0012 * (1 - thick) - 0.01 * (1 - kept)),
        n: d,
        side: cross(d, to),
        w: wide * size * full * kept,
        h: high * size * thick * kept * Math.min(1, 0.15 + u * 2.5) * (1 - 0.75 * u ** 3),
        k: LIGHT * (0.86 + 0.14 * Math.min(1, u * 3) + SHADE.tip * u) * (1 + SHADE.vary * lit),
      });
      d = unit(along(d, to, length / steps / 0.095));
    }
    if (rows.length <= steps) {
      continue;
    }
    const ring = rows.map(({ p, n, side, w, h, k }) =>
      [-1, 0, 1].map(e => {
        const q = along(along(p, side, e * w), n, e ? -0.0022 : h);
        const m = e ? unit(along(n, side, e * 0.8)) : n;
        return [...q, ...m, k * (e ? SHADE.side : SHADE.crest), 0, layer, -1];
      }),
    );
    for (let k = 0; k < steps; k++) {
      for (const e of [0, 1]) {
        const [a, b, c, f] = [ring[k][e], ring[k][e + 1], ring[k + 1][e + 1], ring[k + 1][e]];
        const n = cross(sub(b as never, a as never), sub(c as never, a as never));
        const faces = dot(n, rows[k].n) >= 0;
        for (const v of faces ? [a, b, c, a, c, f] : [a, c, b, a, f, c]) {
          out.push(...v);
        }
      }
    }
  }
  return new Float32Array(out);
};
