// The caves' air cut in regions by doors, for what the rock hides (index.ts): a door is a thin slab across a passage, the rest is
// what the air joins between them, both worked out from the map's own carving (shared/caves/layout.ts). A door that shuts
// nothing off is harmless: both its sides are then one region.
import { NX, NZ, carving } from '../../../shared/caves/layout';
import { BURROWS, CELL, DROP, ROCK, WAYS } from '../../../shared/caves/map.data';
import { CLEFTS, GORGE } from '../../../shared/caves/outside.data';
import type { Point } from '../../../shared/caves/map.data';
import { DOOR } from './data';

export interface Regions {
  /** How many regions there are: the doors, the rooms between them, the mouths by which some are open to the sky, the sky. It leads nowhere. */
  n: number;
  /** The boxes of the doors and the mouths, min then max, and which of them each region has, -1 for none. */
  box: Float32Array;
  gate: Int32Array;
  /** The regions and doors each one touches. */
  next: number[][];
  /** Adds to `into` the regions of the air within `reach` metres of a point, across and up; whether there is any. */
  near(x: number, y: number, z: number, reach: number, into: Set<number>): boolean;
}

/** The middles of the doors along a passage: where, and which way it goes there. */
const stations = (at: readonly Point[]) => {
  const out: { x: number; z: number; y: number; w: number; h: number; dx: number; dz: number }[] =
    [];
  for (let i = 0; i + 1 < at.length; i++) {
    const [a, b] = [at[i], at[i + 1]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(long / DOOR.every));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const [x, z, y, w, h] = a.map((v, j) => v + (b[j] - v) * t);
      out.push({ x, z, y, w, h, dx: (b[0] - a[0]) / long, dz: (b[1] - a[1]) / long });
    }
  }
  return out;
};

export const regionsOf = (): Regions => {
  const { air } = carving();
  const [X0, Z0, TOP] = [ROCK.x[0], ROCK.z[0], ROCK.y[1]];
  // A node of the air: one span of one square of the plan.
  const start = new Int32Array(NX * NZ + 1);
  air.forEach((s, i) => (start[i + 1] = start[i] + s.length));
  const of = new Int32Array(start[NX * NZ]).fill(-1);
  const box: number[] = [];
  let doors = 0;
  for (const s of [
    ...Object.values(WAYS),
    ...Object.values(BURROWS),
    // Under the sky too: his eye is under the cliffs' top, and what is past a bend is behind it.
    ...[GORGE, ...Object.values(CLEFTS)],
  ].flatMap(w => stations(w as readonly Point[]))) {
    const wide = s.w * DOOR.wide + 1;
    const r = wide + DOOR.thick;
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let k = Math.floor((s.z - r - Z0) / CELL); k <= (s.z + r - Z0) / CELL; k++) {
      for (let i = Math.floor((s.x - r - X0) / CELL); i <= (s.x + r - X0) / CELL; i++) {
        if (i < 0 || k < 0 || i >= NX || k >= NZ) {
          continue;
        }
        const [x, z] = [X0 + (i + 0.5) * CELL - s.x, Z0 + (k + 0.5) * CELL - s.z];
        if (Math.abs(x * s.dx + z * s.dz) > DOOR.thick || Math.abs(x * s.dz - z * s.dx) > wide) {
          continue;
        }
        air[k * NX + i].forEach(([lo, hi], j) => {
          const node = start[k * NX + i] + j;
          // A room's own air beside the passage is no part of its door: too high for one.
          if (hi < s.y || lo > s.y + s.h || hi - lo > s.h * DOOR.high || of[node] >= 0) {
            return;
          }
          of[node] = doors;
          const [x0, z0] = [X0 + i * CELL, Z0 + k * CELL];
          [x0, lo, z0].forEach((v, a) => (b[a] = Math.min(b[a], v)));
          [x0 + CELL, hi, z0 + CELL].forEach((v, a) => (b[a + 3] = Math.max(b[a + 3], v)));
        });
      }
    }
    if (b[0] < Infinity) {
      box.push(...b.map((v, a) => v + (a < 3 ? -DOOR.more : DOOR.more)));
      doors++;
    }
  }
  /** The nodes beside a node of the square `c` whose air meets its own. */
  const beside = (c: number, node: number, each: (c: number, node: number) => void) => {
    const [lo, hi] = air[c][node - start[c]];
    const [i, k] = [c % NX, Math.floor(c / NX)];
    // Corner to corner too, and a step apart: the rock is drawn smoother than it is carved.
    for (let e = Math.max(0, k - 1); e <= Math.min(NZ - 1, k + 1); e++) {
      for (let a = Math.max(0, i - 1); a <= Math.min(NX - 1, i + 1); a++) {
        const d = e * NX + a;
        for (let j = 0; j < air[d].length; j++) {
          if (d !== c && air[d][j][0] < hi + DROP && air[d][j][1] > lo - DROP) {
            each(d, start[d] + j);
          }
        }
      }
    }
  };
  let n = doors;
  const todo: [number, number][] = [];
  for (let c = 0; c < NX * NZ; c++) {
    for (let node = start[c]; node < start[c + 1]; node++) {
      if (of[node] >= 0) {
        continue;
      }
      of[node] = n;
      todo.push([c, node]);
      for (let t = todo.pop(); t; t = todo.pop()) {
        beside(...t, (d, m) => {
          if (of[m] < 0) {
            of[m] = n;
            todo.push([d, m]);
          }
        });
      }
      n++;
    }
  }
  const links = Array.from({ length: n }, () => new Set<number>());
  for (let c = 0; c < NX * NZ; c++) {
    for (let node = start[c]; node < start[c + 1]; node++) {
      beside(c, node, (_, m) => {
        if (of[m] !== of[node]) {
          links[of[node]].add(of[m]);
        }
      });
    }
  }
  // A look up out of a hole never comes down another.
  const mouths = new Map<number, number[]>();
  air.forEach((s, c) =>
    s.forEach(([, hi], j) => {
      if (hi < TOP) {
        return;
      }
      const r = of[start[c] + j];
      const b = mouths.get(r) ?? [Infinity, TOP, Infinity, -Infinity, TOP, -Infinity];
      mouths.set(r, b);
      const [x, z] = [X0 + (c % NX) * CELL, Z0 + Math.floor(c / NX) * CELL];
      [b[0], b[2]] = [Math.min(b[0], x), Math.min(b[2], z)];
      [b[3], b[5]] = [Math.max(b[3], x + CELL), Math.max(b[5], z + CELL)];
    }),
  );
  const gate = Array.from({ length: n }, (_, r) => (r < doors ? r : -1));
  const sky = n + mouths.size;
  for (const [r, b] of mouths) {
    links[r].add(n++);
    links.push(new Set([sky]));
    gate.push(box.length / 6);
    box.push(...b.map((v, a) => v + (a < 3 ? -DOOR.more : DOOR.more)));
  }
  n++;
  links.push(new Set());
  gate.push(-1);
  return {
    ...{ n, box: Float32Array.from(box), gate: Int32Array.from(gate) },
    next: links.map(l => [...l]),
    near(x, y, z, reach, into) {
      let any = y > TOP - reach;
      if (any) {
        into.add(sky);
      }
      const top = Math.min(y, TOP);
      for (let k = Math.floor((z - reach - Z0) / CELL); k <= (z + reach - Z0) / CELL; k++) {
        for (let i = Math.floor((x - reach - X0) / CELL); i <= (x + reach - X0) / CELL; i++) {
          if (i < 0 || k < 0 || i >= NX || k >= NZ) {
            continue;
          }
          const c = k * NX + i;
          for (let j = 0; j < air[c].length; j++) {
            if (top >= air[c][j][0] - reach && top <= air[c][j][1] + reach) {
              into.add(of[start[c] + j]);
              any = true;
            }
          }
        }
      }
      return any;
    },
  };
};
