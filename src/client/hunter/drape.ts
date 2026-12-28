// What the helmeted Hunter's dreadlocks lie on (the user, 2026-12-24: they "do not follow the
// movement of the shoulders and the chest"): how far any place near his trunk is from its outside,
// worked out once from the sculpt itself in the chest's frame, and each lock laid over it node after
// node, as a rope from where it is held.
import { STRIDE, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { inv } from '../body/constants';
import { JOINT as J, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { ease } from '../shape/ease';
import type { Slices } from '../shape/slices';
import { DRAPE } from './data/hair';
import { HUNTER_REST } from './rest';

/** The distance out of the trunk (metres, under 0 in it) at the points of a grid, `far` where it is not near. */
export interface Trunk {
  low: Vec3;
  size: [number, number, number];
  d: Float32Array;
}

/** The parts whose outside it is: the skin, and the armour that lies on it. */
const SOLID = /^(Marine anatomy|Right arm|Shoulder plates|Rib guard)$/;

/** Triangles sampled and samples spread between two pauses. */
const [FACES, SPREAD, OPENED] = [600, 800, 15000];

/** In slices, samples of the surface of `parts` above `floor`, about `step` apart, none twice: x, y, z and the normal of each. */
function* samples(parts: Record<string, number[]>, floor: number, step: number): Slices<number[]> {
  const out: number[] = [];
  const seen = new Set<number>();
  for (const [name, v] of Object.entries(parts)) {
    if (!SOLID.test(name)) {
      continue;
    }
    for (let i = 0; i < v.length; i += 3 * STRIDE) {
      if (i % (3 * STRIDE * FACES) == 0) {
        yield;
      }
      const [a, b, c] = [i, i + STRIDE, i + 2 * STRIDE];
      if (Math.max(v[a + 1], v[b + 1], v[c + 1]) < floor) {
        continue;
      }
      const side = (p: number, q: number) =>
        Math.sqrt((v[p] - v[q]) ** 2 + (v[p + 1] - v[q + 1]) ** 2 + (v[p + 2] - v[q + 2]) ** 2);
      const n = Math.ceil(Math.max(side(a, b), side(b, c), side(c, a)) / step);
      for (let j = 0; j <= n; j++) {
        for (let k = 0; j + k <= n; k++) {
          const [s, t] = [j / n, k / n];
          const mixed = (e: number) => s * v[a + e] + t * v[b + e] + (1 - s - t) * v[c + e];
          const [x, y, z] = [mixed(0), mixed(1), mixed(2)];
          const [nx, ny, nz] = [mixed(3), mixed(4), mixed(5)];
          // One for each small cube and each way it faces: a plate and the skin under it are two.
          const cube = (e: number) => Math.round((e + 2) / (0.5 * step));
          const key =
            ((cube(x) * 1024 + cube(y)) * 1024 + cube(z)) * 8 +
            +(nx > 0) +
            2 * +(ny > 0) +
            4 * +(nz > 0);
          if (seen.has(key)) {
            continue;
          }
          seen.add(key);
          const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
          out.push(x, y, z, nx * l, ny * l, nz * l);
        }
      }
    }
  }
  return out;
}

/** In slices, the trunk of the finished `parts` (hunter()). */
export function* trunkOf(parts: Record<string, number[]>): Slices<Trunk> {
  const { cell, low, high, reach, far } = DRAPE;
  const size = high.map((v, k) => Math.ceil((v - low[k]) / cell) + 1) as Trunk['size'];
  const [nx, ny, nz] = size;
  const layer = nx * ny;
  const count = layer * nz;
  const d = new Float32Array(count).fill(far);
  /** The square of how far the nearest sample of the surface is from each point, in cells. */
  const near = new Float32Array(count).fill(reach * reach);
  const at = yield* samples(parts, low[1], 0.7 * cell);
  // The neck's opening, closed: its hollow is no way into him.
  const { lid } = DRAPE;
  for (let x = -lid.wide; x <= lid.wide; x += cell) {
    for (let z = -lid.wide; z <= lid.wide; z += cell) {
      if (x * x + z * z <= lid.wide ** 2) {
        at.push(x, lid.at, z, 0, 1, 0);
      }
    }
  }
  for (let i = 0; i < at.length; i += 6) {
    if (i % (6 * SPREAD) == 0) {
      yield;
    }
    const [px, py, pz] = [
      (at[i] - low[0]) / cell,
      (at[i + 1] - low[1]) / cell,
      (at[i + 2] - low[2]) / cell,
    ];
    const x1 = Math.min(nx - 1, Math.floor(px + reach));
    const y1 = Math.min(ny - 1, Math.floor(py + reach));
    const z1 = Math.min(nz - 1, Math.floor(pz + reach));
    for (let z = Math.max(0, Math.ceil(pz - reach)); z <= z1; z++) {
      for (let y = Math.max(0, Math.ceil(py - reach)); y <= y1; y++) {
        for (let x = Math.max(0, Math.ceil(px - reach)); x <= x1; x++) {
          const ex = x - px,
            ey = y - py,
            ez = z - pz;
          const gap = ex * ex + ey * ey + ez * ez;
          const o = x + nx * y + layer * z;
          if (gap < near[o]) {
            near[o] = gap;
            // Off the plane of the skin there close by, where the samples' own spacing would tell.
            const h = ex * at[i + 3] + ey * at[i + 4] + ez * at[i + 5];
            d[o] = cell * (Math.abs(h) < 1 ? h : Math.sign(h) * Math.sqrt(gap));
          }
        }
      }
    }
  }
  yield;
  // What the samples did not reach is out of him if it is open to the grid's sides, else deep in him.
  const open: number[] = [];
  const free = new Uint8Array(count);
  const visit = (o: number) => {
    if (!free[o] && d[o] >= far) {
      free[o] = 1;
      open.push(o);
    }
  };
  for (let z = 0; z < nz; z++) {
    for (let y = 0; y < ny; y++) {
      visit(nx * y + layer * z);
      visit(nx - 1 + nx * y + layer * z);
    }
  }
  let opened = 0;
  for (let o = open.pop(); o !== undefined; o = open.pop()) {
    if (++opened % OPENED == 0) {
      yield;
    }
    const [x, y] = [o % nx, Math.floor(o / nx) % ny];
    for (const [ok, by] of [
      [x > 0, -1],
      [x < nx - 1, 1],
      [y > 0, -nx],
      [y < ny - 1, nx],
      [o >= layer, -layer],
      [o < count - layer, layer],
    ] as [boolean, number][]) {
      if (ok) {
        visit(o + by);
      }
    }
  }
  for (let o = 0; o < count; o++) {
    if (d[o] >= far && !free[o]) {
      d[o] = -far;
    }
  }
  return { low: sub(low as Vec3, HUNTER_REST[J.CHEST]), size, d };
}

/** Into `out`, the way out of the trunk at (x, y, z) of the chest's frame, of length 1, and how far out of it that is. */
export const outOf = (t: Trunk, x: number, y: number, z: number, out: Float64Array): void => {
  const { low, size, d } = t;
  const [nx, ny, nz] = size;
  const px = (x - low[0]) / DRAPE.cell;
  const py = (y - low[1]) / DRAPE.cell;
  const pz = (z - low[2]) / DRAPE.cell;
  if (!(px >= 0 && py >= 0 && pz >= 0 && px < nx - 1 && py < ny - 1 && pz < nz - 1)) {
    out[0] = out[1] = out[2] = 0;
    out[3] = DRAPE.far;
    return;
  }
  const [ix, iy, iz] = [Math.floor(px), Math.floor(py), Math.floor(pz)];
  const [u, v, w] = [px - ix, py - iy, pz - iz];
  const o = ix + nx * (iy + ny * iz);
  const s = nx * ny;
  const a = d[o],
    b = d[o + 1],
    c = d[o + nx],
    e = d[o + nx + 1],
    f = d[o + s],
    g = d[o + s + 1],
    h = d[o + s + nx],
    k = d[o + s + nx + 1];
  const [ab, ce, fg, hk] = [a + (b - a) * u, c + (e - c) * u, f + (g - f) * u, h + (k - h) * u];
  const [low0, low1] = [ab + (ce - ab) * v, fg + (hk - fg) * v];
  const gx =
    (b - a) * (1 - v) * (1 - w) + (e - c) * v * (1 - w) + (g - f) * (1 - v) * w + (k - h) * v * w;
  const gy = (ce - ab) * (1 - w) + (hk - fg) * w;
  const gz = low1 - low0;
  const l = 1 / (Math.sqrt(gx * gx + gy * gy + gz * gz) || 1);
  out[0] = gx * l;
  out[1] = gy * l;
  out[2] = gz * l;
  out[3] = low0 + gz * w;
};

const OUT = new Float64Array(4);

/** How far (x, y, z) of the chest's frame is out of the trunk. */
export const clearOf = (t: Trunk, p: Vec3): number => {
  outOf(t, p[0], p[1], p[2], OUT);
  return OUT[3];
};

/** The shoulders as the arms carry them: for each side, its arm's joint in the chest's frame, there and at rest, and its turn from the chest. */
export interface Shoulders {
  at: Vec3[];
  rest: Vec3[];
  q: Quat[];
}

/** The shoulders on the runner's joints `pos`, `rot`; `unchest` turns into the chest's frame. */
export const shouldersOf = (pos: Vec3[], rot: Quat[], unchest: Quat): Shoulders => ({
  at: ARMS.map(j => turn(unchest, sub(pos[j], pos[J.CHEST]))),
  rest: ON_REST,
  q: ARMS.map(j => mul(inv(rot[j]), rot[J.CHEST])),
});
const ARMS = [J.ARM_L, J.ARM_R];
const ON_REST = ARMS.map(j => sub(HUNTER_REST[j], HUNTER_REST[J.CHEST]));

/** outOf() with the shoulders where the arms have them: past `inside` the skin goes over to the arm (animation.ts BENDS). */
const outOfHim = (t: Trunk, s: Shoulders, x: number, y: number, z: number): void => {
  const { inside, over } = DRAPE.arm;
  const wide = Math.abs(x) - inside;
  if (wide <= 0) {
    outOf(t, x, y, z, OUT);
    return;
  }
  const k = +(x > 0);
  const w = ease(wide / over);
  const [a, r, q] = [s.at[k], s.rest[k], s.q[k]];
  const p = turn(q, [x - a[0], y - a[1], z - a[2]]);
  outOf(t, x + (p[0] + r[0] - x) * w, y + (p[1] + r[1] - y) * w, z + (p[2] + r[2] - z) * w, OUT);
  const n = turn(inv(q), [OUT[0], OUT[1], OUT[2]]);
  for (let c = 0; c < 3; c++) {
    OUT[c] += (n[c] - OUT[c]) * w;
  }
};

/**
 * Lays the rope through the `count` nodes `free` (x, y, z in turn, the chest's frame) on him, its first
 * held, into `at`: each at its length from the one before and `room` out of him. `aside` (from `o` on,
 * written over) is how far its way from there was from the way it hangs: it starts so, less what
 * it comes back by in `dt` seconds, and stays on its own side of a shoulder and slides over it.
 */
export const drape = (
  t: Trunk,
  s: Shoulders,
  free: Float64Array,
  room: number[],
  count: number,
  at: Float64Array,
  aside: Float64Array,
  o: number,
  dt: number,
): void => {
  [at[0], at[1], at[2]] = [free[0], free[1], free[2]];
  const kept = Math.exp(-DRAPE.rate * dt);
  const eased = 1 - Math.exp(-DRAPE.ease * dt);
  for (let i = 1; i < count; i++) {
    const f = 3 * i;
    const dx = free[f] - free[f - 3],
      dy = free[f + 1] - free[f - 2],
      dz = free[f + 2] - free[f - 1];
    const long = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const px = at[f - 3],
      py = at[f - 2],
      pz = at[f - 1];
    let x = px + dx + aside[o + f] * kept,
      y = py + dy + aside[o + f + 1] * kept,
      z = pz + dz + aside[o + f + 2] * kept;
    let on = false;
    for (let n = 0; n < DRAPE.times; n++) {
      const ex = x - px,
        ey = y - py,
        ez = z - pz;
      const k = long / (Math.sqrt(ex * ex + ey * ey + ez * ez) || 1);
      x = px + ex * k;
      y = py + ey * k;
      z = pz + ez * k;
      outOfHim(t, s, x, y, z);
      if (OUT[3] > DRAPE.near) {
        break;
      }
      const deep = Math.max(0, room[i] - OUT[3]);
      x += OUT[0] * deep;
      y += OUT[1] * deep;
      z += OUT[2] * deep;
      // The middle of its length too, over a shoulder's round top.
      outOfHim(t, s, (x + px) / 2, (y + py) / 2, (z + pz) / 2);
      const under = Math.max(0, Math.min(room[i], room[i - 1]) - OUT[3]);
      x += OUT[0] * under;
      y += OUT[1] * under;
      z += OUT[2] * under;
      on ||= deep + under > 0;
      if (deep + under < 1e-4) {
        break;
      }
    }
    // Most of the way there, and where it lies on him not for a hair's breadth: it clings, where in
    // the fold of an armpit two ways out in turn made it shiver.
    const mx = x - px - dx - aside[o + f],
      my = y - py - dy - aside[o + f + 1],
      mz = z - pz - dz - aside[o + f + 2];
    const move = Math.sqrt(mx * mx + my * my + mz * mz);
    const go = on ? eased * Math.max(0, 1 - DRAPE.cling / (move || 1)) : eased;
    aside[o + f] += mx * go;
    aside[o + f + 1] += my * go;
    aside[o + f + 2] += mz * go;
    at[f] = px + dx + aside[o + f];
    at[f + 1] = py + dy + aside[o + f + 1];
    at[f + 2] = pz + dz + aside[o + f + 2];
  }
};
