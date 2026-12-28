// The watchtowers' searchlights drawn each frame from the rules' pools (Predictor.lamps(), CtfScene.pools):
// their yokes and heads turned to them as pieces of the store, and what the shader needs of each beam in
// view (glsl.ts), its shadow map's matrix among it. Nothing is allocated from one frame to the next.
import { LAMP_R } from '../../../shared/infiltration/data';
import { PLACES } from '../../../shared/fort/places';
import type { Searchlight } from '../../../shared/infiltration/types';
import type { Pool } from '../../../shared/infiltration/pools';
import type { Vec3 } from '../../mesh';
import type { Search } from '../../render/scene';
import { inView } from '../../render/camera';
import { mesh } from '../../render/store';
import type { Draw } from '../../render/store';
import { LAMP_AIM, LAMP_HEAD } from '../data';
import { stuffOf } from '../stuff';
import { lampHead, lampYoke } from '../towers';
import { BEAMS, GLASS_OUT, MAP_PAST, MAP_ROUND } from './data';

/** A piece's turn that looks along `yaw`, then down by `pitch`, as towers.ts aimed(). */
export const turned = (q: Draw['q'], yaw: number, pitch = 0) => {
  const [s, c] = [Math.sin(yaw / 2), Math.cos(yaw / 2)];
  const [u, v] = [Math.sin(-pitch / 2), Math.cos(-pitch / 2)];
  q[0] = c * u;
  q[1] = s * v;
  q[2] = -s * u;
  q[3] = c * v;
};

/** Whether the beam from `h` to the pool of `r` metres round `m` reaches into the view `vp`: not when its tip and its foot are all past one side. */
export const beamSeen = (vp: Float32Array, h: Vec3, m: Vec3, r: number): boolean => {
  for (let side = 0; side < 5; side++) {
    const [row, k] = [side >> 1, side & 1 ? -1 : 1];
    let out = true;
    for (let i = 0; i < 5 && out; i++) {
      const x = i ? m[0] + (i & 1 ? r : -r) : h[0];
      const y = i ? m[1] : h[1];
      const z = i ? m[2] + (i > 2 ? r : -r) : h[2];
      out =
        vp[3] * x +
          vp[7] * y +
          vp[11] * z +
          vp[15] +
          k * (vp[row] * x + vp[4 + row] * y + vp[8 + row] * z + vp[12 + row]) <
        0;
    }
    if (out) {
      return false;
    }
  }
  return true;
};

/**
 * Writes in `m`, at `o`, the matrix of a beam's shadow map: from its head `h` to the middle of its pool, wide
 * enough for the pool and MAP_ROUND round it, from the lamp's rim (LAMP_R) to past the pool.
 */
export const beamProj = (m: Float32Array, o: number, h: Vec3, p: Vec3, r: number) => {
  let [fx, fy, fz] = [p[0] - h[0], p[1] - h[1], p[2] - h[2]];
  const l = Math.hypot(fx, fy, fz);
  [fx, fy, fz] = [fx / l, fy / l, fz / l];
  const flat = Math.hypot(fx, fz);
  const [rx, rz] = flat > 1e-3 ? [-fz / flat, fx / flat] : [1, 0];
  const [ux, uy, uz] = [-rz * fy, rz * fx - rx * fz, rx * fy];
  // The nearest of the pool's edge to the lamp, along the axis, and how far off it.
  const R = r + MAP_ROUND;
  const near = Math.max(l - R * flat, 0.5);
  const t = R / near;
  const [N, F] = [LAMP_R, l * MAP_PAST + R];
  const [k, c] = [(F + N) / (F - N), (2 * F * N) / (F - N)];
  const [dr, du] = [rx * h[0] + rz * h[2], ux * h[0] + uy * h[1] + uz * h[2]];
  const df = fx * h[0] + fy * h[1] + fz * h[2];
  m[o] = rx / t;
  m[o + 1] = ux / t;
  m[o + 2] = fx * k;
  m[o + 3] = fx;
  m[o + 4] = 0;
  m[o + 5] = uy / t;
  m[o + 6] = fy * k;
  m[o + 7] = fy;
  m[o + 8] = rz / t;
  m[o + 9] = uz / t;
  m[o + 10] = fz * k;
  m[o + 11] = fz;
  m[o + 12] = -dr / t;
  m[o + 13] = -du / t;
  m[o + 14] = -df * k - c;
  m[o + 15] = -df;
};

/** The map's `lights`, the fort's unless told, `pal` its palette (render/level.ts): their pieces are made here, at the map's load. */
export const createSearch = (
  pal: Vec3[],
  lights: readonly Searchlight[] = PLACES.searchlights ?? [],
): Search => {
  /** A piece of a lamp at the origin, its glass to -z. */
  const made = (name: string, build: (v: number[]) => void) =>
    mesh(`fort:${name}`, out => {
      // Into an array of its own, copied: the kit's loops never see the frame's vertices.
      const v: number[] = [];
      build(v);
      for (let i = 0; i < v.length; i += 10) {
        out.push(...v.slice(i, i + 10));
      }
    });
  const at = (p: Vec3) => p;
  const yoke = made('yoke', v => lampYoke(stuffOf(v, pal), at));
  const lit = made('lamp', v => lampHead(v, stuffOf(v, pal), at, LAMP_HEAD.glow));
  const dark = made('lamp out', v => lampHead(v, stuffOf(v, pal), at, GLASS_OUT));
  const lamps = lights.slice(0, BEAMS).map(({ at: t, sweep }) => {
    // Before the first snapshot: at rest, out, turned to the middle of its way.
    const [a, b] = [sweep[LAMP_AIM], sweep[LAMP_AIM + 1]];
    const rest: Vec3 = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2];
    const draws: [Draw, Draw] = [
      { m: yoke, q: [0, 0, 0, 1], t, k: 1 },
      { m: dark, q: [0, 0, 0, 1], t, k: 1 },
    ];
    return { t, rest, draws };
  });
  const sl = new Float32Array(BEAMS * 8);
  return {
    sl,
    pieces: (pieces, pools) => {
      for (let i = 0; i < lamps.length; i++) {
        const { t, rest, draws } = lamps[i];
        const to = pools?.[i]?.middle ?? rest;
        const [x, y, z] = [to[0] - t[0], to[1] - t[1], to[2] - t[2]];
        const yaw = Math.atan2(-x, -z);
        turned(draws[0].q, yaw);
        turned(draws[1].q, yaw, Math.atan2(-y, Math.hypot(x, z)));
        draws[1].m = pools?.[i]?.lit ? lit : dark;
        pieces.push(draws[0], draws[1]);
      }
    },
    aim: (vp, pools, m, maps, most) => {
      for (let i = 0; i < BEAMS; i++) {
        const p: Pool | undefined = pools?.[i];
        sl[i * 4 + 3] = -1;
        if (!p?.lit || maps >= most) {
          continue;
        }
        const { head, middle, r } = p;
        // The lens's glow spreads round it.
        if (!inView(vp, head, 4) && !beamSeen(vp, head, middle, r)) {
          continue;
        }
        beamProj(m, maps * 16, head, middle, r);
        sl.set(head, i * 4);
        sl[i * 4 + 3] = maps++;
        sl.set(middle, (BEAMS + i) * 4);
        sl[(BEAMS + i) * 4 + 3] = r;
      }
      return maps;
    },
  };
};
