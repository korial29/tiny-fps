// Test helper: what a body bumps into and stands on against what is drawn there. The drawing is filled into
// small cells; then a body is stood on every floor, pushed against every box, and the air left between it and
// the nearest thing drawn is measured, as is what is drawn inside it.
import { PLAYER_H, PLAYER_R, STEP_H } from '../src/shared/constants/core';
import { STRIDE } from '../src/client/mesh';
import { blocks, canStand, gap } from '../src/shared/physics/collision';
import type { PlayerState } from '../src/shared/types';
import { near } from '../src/shared/world';
import type { World } from '../src/shared/world';

/** A cell's width and height (m), and the room filled: [x0, x1, y0, y1, z0, z1]. */
const [CELL, TALL] = [0.05, 0.025];
export type Room = readonly [number, number, number, number, number, number];

/** The drawn cells of a room. */
export class Drawn {
  private readonly bits: Uint8Array;
  private readonly nx: number;
  private readonly nz: number;
  private readonly ny: number;
  public readonly room: Room;
  public constructor(room: Room) {
    this.room = room;
    const [x0, x1, y0, y1, z0, z1] = room;
    this.nx = Math.ceil((x1 - x0) / CELL);
    this.nz = Math.ceil((z1 - z0) / CELL);
    this.ny = Math.ceil((y1 - y0) / TALL / 8) * 8;
    this.bits = new Uint8Array((this.nx * this.nz * this.ny) / 8);
  }
  private put(x: number, y: number, z: number): void {
    const [x0, , y0, , z0] = this.room;
    const [i, j, k] = [
      Math.floor((x - x0) / CELL),
      Math.floor((y - y0) / TALL),
      Math.floor((z - z0) / CELL),
    ];
    if (i >= 0 && j >= 0 && k >= 0 && i < this.nx && j < this.ny && k < this.nz) {
      const n = (i * this.nz + k) * this.ny + j;
      this.bits[n >> 3] |= 1 << (n & 7);
    }
  }
  /** Every triangle of `v`, `stride` numbers a vertex, in points closer than a cell. */
  public fill(v: ArrayLike<number>, stride = STRIDE): this {
    const [x0, x1, y0, y1, z0, z1] = this.room;
    for (let o = 0; o < v.length; o += 3 * stride) {
      const [a, b, c] = [o, o + stride, o + 2 * stride];
      const [ax, ay, az] = [v[a], v[a + 1], v[a + 2]];
      const [bx, by, bz] = [v[b] - ax, v[b + 1] - ay, v[b + 2] - az];
      const [cx, cy, cz] = [v[c] - ax, v[c + 1] - ay, v[c + 2] - az];
      if (
        ax + Math.max(0, bx, cx) < x0 ||
        ax + Math.min(0, bx, cx) > x1 ||
        ay + Math.max(0, by, cy) < y0 ||
        ay + Math.min(0, by, cy) > y1 ||
        az + Math.max(0, bz, cz) < z0 ||
        az + Math.min(0, bz, cz) > z1
      ) {
        continue;
      }
      const l = Math.max(Math.hypot(bx, by, bz), Math.hypot(cx, cy, cz));
      const n = Math.max(1, Math.ceil(l / CELL));
      for (let i = 0; i <= n; i++) {
        for (let j = 0; j <= n - i; j++) {
          const [s, t] = [i / n, j / n];
          this.put(ax + bx * s + cx * t, ay + by * s + cy * t, az + bz * s + cz * t);
        }
      }
    }
    return this;
  }
  /** The highest thing drawn in the column of (x, z) from `lo` up to `hi`; undefined when none is. */
  public top(x: number, z: number, lo: number, hi: number): number | undefined {
    const [x0, , y0, , z0] = this.room;
    const [i, k] = [Math.floor((x - x0) / CELL), Math.floor((z - z0) / CELL)];
    if (i < 0 || k < 0 || i >= this.nx || k >= this.nz) {
      return undefined;
    }
    const at = (i * this.nz + k) * this.ny;
    const from = Math.max(0, Math.floor((lo - y0) / TALL));
    for (let j = Math.min(this.ny - 1, Math.floor((hi - y0) / TALL)); j >= from; j--) {
      const n = at + j;
      if ((j & 7) === 7 && !this.bits[n >> 3]) {
        j -= 7;
      } else if (this.bits[n >> 3] & (1 << (n & 7))) {
        return y0 + (j + 0.5) * TALL;
      }
    }
    return undefined;
  }
}

/** A body against a box: the box, where he stands, and the metres of air before what is drawn (AIR when none is near). */
export interface Bump {
  i: number;
  at: [number, number, number];
  air: number;
}
/** What is drawn inside a standing body, past `deep` of his skin. */
export interface Stuck {
  at: [number, number, number];
  x: number;
  z: number;
  y: number;
}
/** What is drawn under his feet, over (+) or under (-) the box he stands on. */
export interface Foot {
  i: number;
  at: [number, number, number];
  off: number;
}
export const AIR = 0.8;

/** A body on every floor of `w`, each `pace` metres. */
export const bumps = (w: World, drawn: Drawn, pace = 0.1, deep = 0.1) => {
  const { brushes } = w.def;
  const [hit, stuck, feet]: [Bump[], Stuck[], Foot[]] = [[], [], []];
  const [x0, x1, , y1, z0, z1] = drawn.room;
  for (let x = x0 + pace / 2; x < x1; x += pace) {
    for (let z = z0 + pace / 2; z < z1; z += pace) {
      const ids = near(w, x, z, PLAYER_R + pace);
      const tops = new Map<number, number>();
      for (const i of ids) {
        const b = brushes[i];
        if (!b.sheer && b.max[1] < y1 - 2 && !gap(b, x, z).some(Boolean)) {
          tops.set(b.max[1], i);
        }
      }
      for (const [y, floor] of tops) {
        if (
          // Under another a step higher, or held by a box.
          [...tops.keys()].some(t => t > y && t <= y + STEP_H) ||
          !canStand({ x, y, z } as PlayerState, w) ||
          ids.some(
            i =>
              blocks(brushes[i], y, PLAYER_H) &&
              Math.hypot(...gap(brushes[i], x, z)) < PLAYER_R - 1e-4,
          )
        ) {
          continue;
        }
        const at: [number, number, number] = [x, y, z];
        // Under his feet, a step apart: whichever rests best, so a ridge or a step beside him is no fault.
        let under = y - AIR;
        for (const [a, b] of [
          [0, 0],
          [0.2, 0],
          [-0.2, 0],
          [0, 0.2],
          [0, -0.2],
        ]) {
          const t = drawn.top(x + a, z + b, y - 0.6, y + STEP_H) ?? y - AIR;
          under = Math.abs(t - y) < Math.abs(under - y) ? t : under;
        }
        feet.push({ i: floor, at, off: under - y });
        // In him.
        for (let a = -PLAYER_R; a <= PLAYER_R; a += CELL) {
          for (let b = -PLAYER_R; b <= PLAYER_R; b += CELL) {
            if (Math.hypot(a, b) < PLAYER_R - deep) {
              const t = drawn.top(x + a, z + b, y + STEP_H + 0.05, y + PLAYER_H - 0.1);
              if (t !== undefined) {
                stuck.push({ at, x: x + a, z: z + b, y: t });
              }
            }
          }
        }
        // Against the nearest box.
        let [best, id, ux, uz] = [Infinity, -1, 0, 0];
        for (const i of ids) {
          if (blocks(brushes[i], y, PLAYER_H)) {
            const [dx, dz] = gap(brushes[i], x, z);
            const d = Math.hypot(dx, dz);
            if (d < best) {
              [best, id, ux, uz] = [d, i, -dx / d, -dz / d];
            }
          }
        }
        if (best < PLAYER_R + pace) {
          const room = best - PLAYER_R;
          let air = AIR;
          for (let u = 0; u < PLAYER_R + room + AIR; u += CELL) {
            for (let v = -PLAYER_R + CELL / 2; v < PLAYER_R; v += CELL) {
              const s = u - Math.sqrt(PLAYER_R ** 2 - v ** 2) - room;
              if (s < air && s > -0.45) {
                const [a, b] = [x + ux * u - uz * v, z + uz * u + ux * v];
                if (drawn.top(a, b, y + 0.35, y + PLAYER_H) !== undefined) {
                  air = s;
                }
              }
            }
          }
          hit.push({ i: id, at, air });
        }
      }
    }
  }
  return { hit, stuck, feet };
};
