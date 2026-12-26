// The Dreadnought's laser (docs/DREADNOUGHT.md "Turning laser"): told at its lens and by a thin line at the height it
// will have, then the beam at the rule's height, thickness and way, stopped by what stops it there; the line under it
// on the floor, from which its height is read, and what it burns into the walls and the covers.
import { ACT } from '../../../shared/boss/data';
import { BEAM } from '../../../shared/boss/dread/data';
import { hash } from '../../../shared/maths/hash';
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import { FLOOR } from '../../beams/floor';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Floats, Out } from '../../verts';
import { RIBBON, ribbon } from '../storm/ribbon';
import { POINT, point } from '../storm/write';
import { BURN, LASER, LENS, LIFT, STEP, TURNS } from './data';
import type { Motes } from './motes';
import { star, strip } from './shapes';
import { locate } from './spots';
import type { Track } from './track';

const WIND = BEAM.wind / 60;
const [O, D]: [Vec3, Vec3] = [
  [0, 0, 0],
  [0, 0, 0],
];

/** How far from its axis the beam goes along `line`: the wall or the cover the rule stops it at. */
export const reaches = (world: World, x: number, y: number, z: number, line: number): number => {
  [O[0], O[1], O[2]] = [x, y + BEAM.y, z];
  [D[0], D[1], D[2]] = [-Math.sin(line), 0, -Math.cos(line)];
  return ray(world, O, D, BEAM.range);
};

/** Of each moment of a burn: where, when. */
const KEPT = 4;

export const createBeam = (world: World, motes: Motes) => {
  const burns = [0, 1].map(() => new Float64Array(BURN.moments * KEPT).fill(-Infinity));
  const counts = [0, 0];
  let spat = 0;
  const rgb = [0, 0, 0];

  /** One beam along `line`, from its lens: `k` of its thickness. */
  const shines = (out: Out, T: Track, line: number, i: number, eye: Vec3, now: number): void => {
    const { x, y, z } = T;
    const far = reaches(world, x, y, z, line);
    const [fx, fz, h] = [D[0], D[2], y + BEAM.y];
    const from = Math.min(LASER.from, far);
    const [ax, az, bx, bz] = [x + fx * from, z + fz * from, x + fx * far, z + fz * far];
    const beats = 1 + LASER.beat[1] * Math.sin(2 * Math.PI * LASER.beat[0] * now + 2 * i);
    const age = now - T.since;
    const k = Math.min(1, 0.3 + age / 0.12) * beats;
    const a = room(out, LASER.layers.length * RIBBON + 12 * POINT);
    let w = out.length;
    // Under it, dark then hot.
    const f = LASER.floor;
    w = strip(a, w, ax, y + LIFT, az, bx, bz, f.half, f.dark, eye);
    w = strip(a, w, ax, y + LIFT + STEP, az, bx, bz, f.core * beats, f.rgb, eye);
    for (let j = 0; j < LASER.layers.length; j++) {
      const [r, c] = LASER.layers[j];
      w = ribbon(a, w, ax, h, az, bx, h, bz, r * k, r * k, c, c, eye, j * 0.03);
    }
    out.length = w;
    const lens = 0.24 * beats;
    star(out, ax, h, az, lens, lens, 10, LENS.hot, LENS.rim, now * 3, eye, 0.12);
    if (far < BEAM.range - 0.01) {
      const s = BURN.spot;
      star(
        out,
        bx - fx * 0.05,
        h,
        bz - fz * 0.05,
        s.r * beats,
        s.r * 0.6,
        9,
        s.rgb,
        s.rim,
        now * 7,
        eye,
        0.1,
      );
      keep(i, bx - fx * BURN.off, h, bz - fz * BURN.off, now);
      if (now - spat > BURN.every) {
        spat = now;
        const n = counts[i];
        // Back off the wall and up, some of it down.
        const [u, v] = [2 + 4 * hash(n, 1, 85), 4 * (hash(n, 2, 85) - 0.3)];
        const side = 5 * (hash(n, 3, 85) - 0.5);
        motes.add(
          'spark',
          bx - fx * 0.1,
          h,
          bz - fz * 0.1,
          -fx * u + fz * side,
          v,
          -fz * u - fx * side,
          y,
          now,
        );
        if (n % 5 === 0) {
          motes.add(
            'smoke',
            bx - fx * 0.2,
            h,
            bz - fz * 0.2,
            -fx * 0.5,
            0.9,
            -fz * 0.5,
            y,
            now - 0.25,
          );
        }
      }
    }
  };
  /** A moment of the burn of the beam `i`. */
  const keep = (i: number, x: number, y: number, z: number, now: number): void => {
    const o = (counts[i]++ % BURN.moments) * KEPT;
    [burns[i][o], burns[i][o + 1], burns[i][o + 2], burns[i][o + 3]] = [x, y, z, now];
  };
  const end = (
    a: Floats,
    w: number,
    v: Float64Array,
    o: number,
    up: number,
    now: number,
  ): number => {
    const u = Math.min(1, Math.max(0, (now - v[o + 3]) / BURN.life));
    const hot = Math.max(0, 1 - u * 5);
    const warm = Math.max(0, 1 - u * 1.6);
    for (let j = 0; j < 3; j++) {
      const c = BURN.cold[j] + (BURN.warm[j] - BURN.cold[j]) * warm;
      rgb[j] = c + (BURN.hot[j] - c) * hot;
    }
    const left = 1 - Math.max(0, (u - 0.6) / 0.4) ** 2;
    return point(a, w, v[o], v[o + 1] + up * left, v[o + 2], rgb);
  };
  /** What the beams have left on what stopped them. */
  const burnt = (out: Out, eye: Vec3, now: number): void => {
    for (let i = 0; i < 2; i++) {
      const v = burns[i];
      const n = Math.min(counts[i], BURN.moments) - 1;
      if (n < 1) {
        continue;
      }
      const a = room(out, n * RIBBON);
      let w = out.length;
      for (let j = 0; j < n; j++) {
        const o = ((counts[i] - 1 - j) % BURN.moments) * KEPT;
        const p = ((counts[i] - 2 - j) % BURN.moments) * KEPT;
        if (now - v[p + 3] > BURN.life) {
          break;
        }
        // From one wall to another there is none.
        if (v[o + 3] - v[p + 3] > 0.2 || Math.hypot(v[o] - v[p], v[o + 2] - v[p + 2]) > BURN.gap) {
          continue;
        }
        const h = Math.max(BURN.half, FLOOR.k * Math.hypot(v[o] - eye[0], v[o + 2] - eye[2]));
        w = end(a, w, v, o, -h, now);
        w = end(a, w, v, o, h, now);
        w = end(a, w, v, p, h, now);
        w = end(a, w, v, o, -h, now);
        w = end(a, w, v, p, h, now);
        w = end(a, w, v, p, -h, now);
      }
      out.length = w;
    }
  };

  /** Told: its lens draws light in, its line shows at its height, the floor says which way it will go round. */
  const winds = (out: Out, T: Track, line: number, i: number, eye: Vec3, now: number): void => {
    const { x, y, z } = T;
    const t = Math.min(1, (now - T.since) / WIND);
    const [lx, ly, lz] = locate(i ? 'lensBack' : 'lens', x, y, z, T.yaw);
    const r = LENS.r[0] + (LENS.r[1] - LENS.r[0]) * t * t;
    star(out, lx, ly, lz, r * 1.7, r, 8, LENS.hot, LENS.rim, now * 5, eye, 0.18);
    const a = room(out, (LENS.streaks + 1) * RIBBON);
    let w = out.length;
    for (let j = 0; j < LENS.streaks; j++) {
      const u = ((now / LENS.takes + hash(j, i, 86)) % 1) ** 0.7;
      const n = Math.floor(now / LENS.takes + hash(j, i, 86));
      const [p, q] = [2 * Math.PI * hash(j, n, 87), Math.PI * (hash(j, n, 88) - 0.5)];
      const [dx, dy, dz] = [Math.cos(p) * Math.cos(q), Math.sin(q), Math.sin(p) * Math.cos(q)];
      const [f, b] = [LENS.far * (1 - u), LENS.far * Math.min(1, 1.35 - u)];
      w = ribbon(
        a,
        w,
        lx + dx * b,
        ly + dy * b,
        lz + dz * b,
        lx + dx * f,
        ly + dy * f,
        lz + dz * f,
        0,
        0.03 * t,
        LENS.rim,
        LENS.hot,
        eye,
      );
    }
    out.length = w;
    if (t > LENS.shows) {
      const far = reaches(world, x, y, z, line);
      const to = LASER.from + (far - LASER.from) * Math.min(1, (t - LENS.shows) / 0.25);
      const [fx, fz, h] = [D[0], D[2], y + BEAM.y];
      const [ax, az, bx, bz] = [x + fx * LASER.from, z + fz * LASER.from, x + fx * to, z + fz * to];
      const b = room(out, RIBBON + 12 * POINT);
      w = out.length;
      const f = LASER.floor;
      w = strip(b, w, ax, y + LIFT, az, bx, bz, f.half * t, f.dark, eye);
      w = strip(b, w, ax, y + LIFT + STEP, az, bx, bz, f.core * t, f.rgb, eye);
      const half = LENS.half * (1 + t);
      out.length = ribbon(b, w, ax, h, az, bx, h, bz, half, half, LENS.rgb, LENS.rgb, eye);
    }
  };
  /** The way it goes round: chevrons on the floor run ahead of `line`. */
  const arrows = (out: Out, T: Track, line: number, now: number, k: number): void => {
    const way = Math.sign(T.arc) || 1;
    const a = room(out, TURNS.n * 12 * POINT);
    let w = out.length;
    for (let j = 0; j < TURNS.n; j++) {
      const u = (j + ((now * TURNS.pace) % 1)) / TURNS.n;
      const at = line + way * (0.12 + u * TURNS.n * TURNS.apart);
      const [s, c] = [Math.sin(at), Math.cos(at)];
      const size = TURNS.size * k * Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.9)) ** 0.5;
      const [px, pz] = [T.x - s * TURNS.r, T.z - c * TURNS.r];
      // Ahead, the way the line goes: left of its look for a positive turn.
      const [gx, gz, ox, oz] = [-c * way * size, s * way * size, -s * size, -c * size];
      w = chevron(a, w, px, T.y + LIFT + STEP, pz, gx, gz, ox, oz, TURNS.rgb);
    }
    out.length = w;
  };

  return (out: Out, T: Track, eye: Vec3, now: number): void => {
    if (T.act === ACT.BEAM_WIND) {
      const k = Math.min(1, (now - T.since) / 0.3);
      winds(out, T, T.line, 0, eye, now);
      arrows(out, T, T.line, now, k);
      if (T.twin) {
        winds(out, T, T.line + Math.PI, 1, eye, now);
        arrows(out, T, T.line + Math.PI, now, k);
      }
    } else if (T.act === ACT.BEAM) {
      const line = T.way(now);
      shines(out, T, line, 0, eye, now);
      if (T.twin) {
        shines(out, T, line + Math.PI, 1, eye, now);
      }
    }
    burnt(out, eye, now);
  };
};

/** Writes a chevron on the floor at (x, y, z): its point (gx, gz) ahead, its arms (ox, oz) aside and back; 12 vertices. */
export const chevron = (
  a: Floats,
  w: number,
  x: number,
  y: number,
  z: number,
  gx: number,
  gz: number,
  ox: number,
  oz: number,
  rgb: readonly number[],
): number => {
  for (let s = -1; s <= 1; s += 2) {
    const [ex, ez] = [x + ox * s - gx * 0.5, z + oz * s - gz * 0.5];
    const [tx, tz] = [gx * 0.62, gz * 0.62];
    w = point(a, w, x + gx * 0.5, y, z + gz * 0.5, rgb);
    w = point(a, w, ex, y, ez, rgb);
    w = point(a, w, ex - tx, y, ez - tz, rgb);
    w = point(a, w, x + gx * 0.5, y, z + gz * 0.5, rgb);
    w = point(a, w, ex - tx, y, ez - tz, rgb);
    w = point(a, w, x + gx * 0.5 - tx, y, z + gz * 0.5 - tz, rgb);
  }
  return w;
};
