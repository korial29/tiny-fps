// Kazehime's crescents and feathers (docs/KAZEHIME.md): her model's blade at the rule's own place (reachOf(), footOf()),
// told on the floor by the way it takes: rungs as wide as a flat one, to be jumped, or chevrons that part to both sides
// of an upright one. A cover cuts out of it what the rule stops.
import { FEATHERS, GALE, THICK } from '../../../shared/boss/kaze/data';
import { cutOf, footOf, reachOf } from '../../../shared/boss/kaze/gales';
import { TICK_HZ } from '../../../shared/constants/core';
import { hash } from '../../../shared/maths/hash';
import type { World } from '../../../shared/world';
import { kazeKit } from '../../kaze/kit';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Pieces } from '../../render/store';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { RIBBON, ribbon } from '../storm/ribbon';
import { chevron, strip } from '../storm/shapes';
import { POINT } from '../storm/write';
import { BLADES, GALES, ICE, ICE_DIM, ROSE, ROSE_DIM, STEP, WHITE } from './data';
import type { Motes } from './data';
import { FLAT, GROUND, QUAD, bar, clear } from './place';
import { round } from './track';
import type { Throw, Track } from './track';

const WAYS = FEATHERS.n;
const N = BLADES.slices;
/** Numbers a blade's marks and wind take at most. */
const MOST =
  2 * QUAD + BLADES.most * 2 * QUAD + BLADES.most * 24 * POINT + (4 + 2 * BLADES.streaks) * RIBBON;

export const createBlades = (world: World, motes: Motes) => {
  /** Which slices of each blade fly, a bit each; the throw they are of. */
  const flies = new Int32Array(GALES * WAYS).fill(-1);
  const of = new Int32Array(GALES).fill(-1);
  /** How far each way is open along its middle. */
  const open = new Float64Array(GALES * WAYS);

  /** The slices of the blade along (fx, fz), `r` out, that no box has stopped; what is lost bursts on it. */
  const cut = (
    g: Throw,
    o: number,
    fx: number,
    fz: number,
    r: number,
    half: number,
    now: number,
  ): number => {
    const flat = g.kind === GALE.FLAT;
    const n = flat ? N : 1;
    let bits = 0;
    for (let i = 0; i < n; i++) {
      const s = n > 1 ? half * ((2 * i + 1) / n - 1) : 0;
      const [dx, dz] = [fx * r - fz * s, fz * r + fx * s];
      const d = Math.hypot(dx, dz);
      const far = clear(world, g.x, g.z, dx / d, dz / d, flat ? 0.35 : 1, d);
      if (far >= d - 1e-3) {
        bits |= 1 << i;
      } else if (flies[o] & (1 << i)) {
        const [x, z] = [g.x + (dx / d) * (far - 0.1), g.z + (dz / d) * (far - 0.1)];
        const up = flat ? 0.3 : 0.4 + 1.6 * hash(i, g.n, 71);
        motes.burst('air', flat ? 1 : 7, x, GROUND + up, z, 2.4, 1.8, GROUND, now, -fx, -fz);
        motes.burst('spark', flat ? 1 : 5, x, GROUND + up, z, 3, 3, GROUND, now, -fx * 2, -fz * 2);
      }
    }
    flies[o] = bits;
    return bits;
  };

  /** The way of a blade on the floor from `from` to `to` metres, `k` of it laid. */
  const way = (
    a: Parameters<typeof bar>[0],
    w: number,
    g: Throw,
    fx: number,
    fz: number,
    from: number,
    to: number,
    half: number,
    y: number,
    eye: Vec3,
  ): number => {
    if (to - from < 0.3) {
      return w;
    }
    const at = (d: number, s: number) => [g.x + fx * d - fz * s, g.z + fz * d + fx * s] as const;
    if (g.kind === GALE.FLAT) {
      // Hurdles on the floor, as wide as it hurts: over it.
      for (
        let i = 0, d = Math.ceil(from / BLADES.rung) * BLADES.rung;
        d < to && i < BLADES.most;
        i++
      ) {
        const [p, q] = [at(d, -half), at(d, half)];
        w = strip(a, w, p[0], y, p[1], q[0], q[1], BLADES.rail, ICE_DIM, eye);
        d += BLADES.rung;
      }
      return w;
    }
    const [p, q] = [at(from, 0), at(to, 0)];
    w = strip(a, w, p[0], y, p[1], q[0], q[1], BLADES.core, ROSE_DIM, eye);
    if (g.kind === GALE.EDGE) {
      // Out of its way, to one side or the other.
      for (
        let i = 0, d = Math.ceil(from / BLADES.part) * BLADES.part;
        d < to && i < BLADES.most;
        i++
      ) {
        for (let s = -1; s <= 1; s += 2) {
          const [x, z] = at(d, s * (half + 0.35));
          const [gx, gz] = [-fz * s * 0.4, fx * s * 0.4];
          w = chevron(a, w, x, y, z, gx, gz, fx * 0.26, fz * 0.26, ROSE_DIM);
        }
        d += BLADES.part;
      }
    }
    return w;
  };

  /** The wind a blade drags, along (fx, fz) from (x, foot, z), and the light of its kind along its edge; `k` of it. */
  const wind = (
    a: Parameters<typeof bar>[0],
    w: number,
    g: Throw,
    x: number,
    foot: number,
    z: number,
    fx: number,
    fz: number,
    k: number,
    bits: number,
    eye: Vec3,
    now: number,
  ): number => {
    const { half, h } = cutOf(g.kind);
    const flat = g.kind === GALE.FLAT;
    const [rgb, dim] = flat ? [ICE, ICE_DIM] : [ROSE, ROSE_DIM];
    // One that goes by whoever looks thins, or it would cover the view.
    const near = Math.min(1, Math.hypot(x - eye[0], z - eye[2]) / 5);
    const n = g.kind === GALE.FAN ? 2 : BLADES.streaks;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      if (flat && !(bits & (1 << Math.floor(u * N)))) {
        continue;
      }
      const s = flat ? (2 * u - 1) * half : 0.12 * Math.sin(i * 2.4 + now * 9);
      const y = foot + (flat ? 0.12 + 0.3 * hash(i, 3, 72) : u * h);
      // Drawn back where a crescent's horns are.
      const back = flat ? 0.55 * (2 * u - 1) ** 2 : 0.6 * (2 * u - 1) ** 2;
      const long = BLADES.trails * k * (0.45 + 0.55 * hash(i, Math.floor(now * 14) + g.n, 73));
      const [px, pz] = [x - fz * s - fx * (back + 0.1), z + fx * s - fz * (back + 0.1)];
      const [qx, qz] = [px - fx * long, pz - fz * long];
      w = ribbon(a, w, px, y, pz, qx, y + 0.05, qz, BLADES.half * 2.6 * near, 0, rgb, dim, eye);
      w = ribbon(a, w, px, y, pz, qx, y + 0.05, qz, BLADES.half, 0, WHITE, rgb, eye, 0.05);
    }
    if (!flat) {
      // How high it stands, read from far: a mast of its colour in it.
      const [bx, bz] = [x - fx * 0.12, z - fz * 0.12];
      const t = BLADES.halo * near * (g.kind === GALE.FAN ? 0.7 : 1);
      const mid = foot + h * 0.5;
      const [ex, ez] = [bx - fx * 0.4, bz - fz * 0.4];
      w = ribbon(a, w, ex, foot + 0.04, ez, bx, mid, bz, 0.02, t, dim, rgb, eye);
      w = ribbon(a, w, bx, mid, bz, ex, foot + h, ez, t, 0.02, rgb, dim, eye);
    }
    return w;
  };

  /** What of a flat blade no cover has stopped: its own triangles, slice by slice. */
  const part = (
    out: Out,
    g: Throw,
    x: number,
    y: number,
    z: number,
    yaw: number,
    lod: number,
    half: number,
    bits: number,
  ) => {
    const v = kazeKit.cut?.(g.kind, lod);
    if (!v) {
      return;
    }
    const a = room(out, v.length);
    let w = out.length;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    for (let i = 0; i < v.length; i += 3 * STRIDE) {
      const across = (v[i] + v[i + STRIDE] + v[i + 2 * STRIDE]) / 3;
      const slice = Math.max(0, Math.min(N - 1, Math.floor(((across / half + 1) / 2) * N)));
      if (!(bits & (1 << slice))) {
        continue;
      }
      for (let j = i; j < i + 3 * STRIDE; j += STRIDE) {
        a[w] = x + v[j] * c + v[j + 2] * s;
        a[w + 1] = y + v[j + 1];
        a[w + 2] = z - v[j] * s + v[j + 2] * c;
        a[w + 3] = v[j + 3] * c + v[j + 5] * s;
        a[w + 4] = v[j + 4];
        a[w + 5] = -v[j + 3] * s + v[j + 5] * c;
        for (let k = 6; k < STRIDE; k++) {
          a[w + k] = v[j + k];
        }
        w += STRIDE;
      }
    }
    out.length = w;
  };

  return (out: Out, pieces: Pieces | undefined, T: Track, eye: Vec3, now: number): void => {
    for (let n = 0; n < T.gales.length; n++) {
      const g = T.gales[n];
      if (!g.on || round(g)) {
        continue;
      }
      const { wind: winds, half, range } = cutOf(g.kind);
      const t = Math.max(0, (now - g.at) * TICK_HZ);
      const r = reachOf(g.kind, t);
      const all = g.kind === GALE.FLAT ? (1 << N) - 1 : 1;
      if (of[n] !== g.n) {
        of[n] = g.n;
        for (let i = 0; i < g.ways.length; i++) {
          const [fx, fz] = [-Math.sin(g.ways[i]), -Math.cos(g.ways[i])];
          open[n * WAYS + i] = clear(
            world,
            g.x,
            g.z,
            fx,
            fz,
            g.kind === GALE.FLAT ? 0.35 : 1,
            range,
          );
          flies[n * WAYS + i] = all;
        }
      }
      if (r > range) {
        continue;
      }
      // It gathers before her as it is told, and thins away at its end.
      const told = Math.min(1, t / winds);
      const k = Math.min(0.25 + 0.75 * told, (range - r) / BLADES.goes);
      const laid = Math.min(1, t / TICK_HZ / BLADES.runs);
      const foot = footOf(g.y, GROUND, r);
      for (let i = 0; i < g.ways.length; i++) {
        const o = n * WAYS + i;
        const [fx, fz] = [-Math.sin(g.ways[i]), -Math.cos(g.ways[i])];
        const [x, z] = [g.x + fx * r, g.z + fz * r];
        const a = room(out, MOST);
        let w = out.length;
        w = way(
          a,
          w,
          g,
          fx,
          fz,
          Math.max(2, r + 0.5),
          open[o] * laid,
          half,
          FLAT + n * STEP * 0.4,
          eye,
        );
        const bits = t < winds ? all : cut(g, o, fx, fz, r, half, now);
        if (!bits) {
          out.length = w;
          continue;
        }
        if (t >= winds) {
          w = wind(a, w, g, x, foot, z, fx, fz, Math.min(1, (r - 1) / 2), bits, eye, now);
          if (g.kind !== GALE.FLAT && r > 2.5) {
            // The floor it holds.
            const y = FLAT + STEP * 5;
            const tail = g.kind === GALE.FAN ? 0.6 : 1.4;
            w = bar(
              a,
              w,
              x + fx * THICK,
              z + fz * THICK,
              x - fx * tail,
              z - fz * tail,
              y,
              half,
              ROSE,
              ROSE_DIM,
            );
          }
        }
        out.length = w;
        const d = Math.hypot(x - eye[0], z - eye[2]);
        const lod = d < 9 ? 3 : +(d < 24);
        if (bits === all && pieces && kazeKit.blade) {
          kazeKit.blade(pieces, g.kind, [x, foot, z], g.ways[i], lod, k);
        } else {
          part(out, g, x, foot, z, g.ways[i], lod, half, bits);
        }
      }
    }
  };
};
