// What stops a body on the landing's rocks against what is drawn of them (the user, 2026-12-22: "fix
// the collision boxes of the cliff's rocks, you sometimes go through them"): points all over the
// drawn rock looked up in the solid (boxes and relief), points all over the solid's bare faces
// looked up in the drawn rock, then bodies of every class thrown at the rocks. Before: the cliffs'
// rock stood up to 2 m out of its boxes, the headlands' 14 m.
import { describe, expect, it } from 'vitest';
import { STONE } from '../../shared/beach/constants';
import { face, LIP_Y, topOf, WALLS } from '../../shared/beachhead/cliff';
import { BOULDERS } from '../../shared/beachhead/cover';
import { FRAME } from '../../shared/beachhead/frame';
import { gy } from '../../shared/beachhead/ground';
import { headZ } from '../../shared/beachhead/heads';
import { BEACHHEAD } from '../../shared/beachhead/level';
import { GEAR, gearBoxes, gearFloor } from '../../shared/beachhead/gear';
import { FALLEN } from '../../shared/beachhead/scree';
import { PLAYER_H, PLAYER_R } from '../../shared/constants/core';
import { KITS } from '../../shared/kit';
import type { Brush } from '../../shared/world';
import { KEY, MODE } from '../../shared/types';
import { canStand } from '../../shared/physics/collision';
import { build } from '../../shared/world';
import { Sim } from '../../../test/pilot';
import { STRIDE } from '../mesh';
import { cliffs } from './cliff';
import { headlands } from './heads';
import { boulder } from './scree';
import { solids } from './trench/gear/index';
import { LEVEL } from './trench/data';
import { createSteps } from '../render/detail/steps';

type V = [number, number, number];
/** Metres the drawn rock may stand out of the solid, the solid out of the drawing (the worst are the notches between two of the headlands' rocks, narrower than a body), and the metres between two points of either. */
const [OUT, BARE, EACH] = [0.26, 0.5, 0.3];

const world = build(BEACHHEAD);
/** The boxes by cells 2 m wide, one m round each. */
const near = new Map<number, Brush[]>();
const cell = (x: number, z: number) => Math.floor(x / 2) * 4096 + Math.floor(z / 2);
for (const b of BEACHHEAD.brushes) {
  for (let x = Math.max(b.min[0], FRAME.sea - 80) - 1; x < b.max[0] + 3; x += 2) {
    for (let z = b.min[2] - 1; z < b.max[2] + 3; z += 2) {
      const k = cell(x, z);
      near.set(k, [...(near.get(k) ?? []), b]);
    }
  }
}
const boxesAt = (x: number, z: number) => near.get(cell(x, z)) ?? [];

/** Where a body may come: between the headlands' faces, on the beach and the clifftop. */
const within = (x: number, z: number, m: number) =>
  z > headZ(x, -1) - m && z < headZ(x, 1) + m && x > FRAME.shore - 14 && x < 160;

/** The points of triangles, EACH m apart or less, with the triangle's normal. */
const points = (o: number[], visit: (p: V, n: V) => void) => {
  for (let i = 0; i < o.length; i += 3 * STRIDE) {
    const [a, b, c] = [0, 1, 2].map(k => o.slice(i + k * STRIDE, i + k * STRIDE + 3));
    const u = b.map((v, k) => v - a[k]);
    const t = c.map((v, k) => v - a[k]);
    const n = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]];
    const l = Math.hypot(...n);
    if (l < 1e-6) {
      continue;
    }
    const edge = Math.max(
      Math.hypot(...u),
      Math.hypot(...t),
      Math.hypot(...u.map((v, k) => v - t[k])),
    );
    const m = Math.ceil(edge / EACH);
    for (let j = 0; j <= m; j++) {
      for (let k = 0; j + k <= m; k++) {
        visit(a.map((v, q) => v + (u[q] * j + t[q] * k) / m) as V, n.map(v => v / l) as V);
      }
    }
  }
};

const drawn = {
  cliffs: cliffs(),
  fallen: [] as number[],
  boulders: [] as number[],
  headlands: [] as number[],
};
FALLEN.forEach(b => boulder(drawn.fallen, b));
BOULDERS.forEach(b => boulder(drawn.boulders, b));
headlands(drawn.headlands);

/** The drawn points by cells C m wide: x, y, z and the normal of each. */
const C = 0.4;
const rock = new Map<number, number[]>();
const cube = (i: number, j: number, k: number) => (i + 512) * 1048576 + (j + 512) * 1024 + k + 256;
/** How far a drawn point is out of every box and over the ground. */
const outOf = ([x, y, z]: V): number => {
  let d = Math.max(y - gy(x, z), 0);
  for (const { min, max, sheer } of boxesAt(x, z)) {
    const dy = Math.max(min[1] - y, 0, sheer ? 0 : y - max[1]);
    d = Math.min(
      d,
      Math.hypot(Math.max(min[0] - x, 0, x - max[0]), dy, Math.max(min[2] - z, 0, z - max[2])),
    );
  }
  return d;
};
const worst: Record<string, [number, string]> = {};
for (const [name, o] of Object.entries(drawn)) {
  worst[name] = [0, ''];
  points(o, (p, n) => {
    if (!within(p[0], p[2], 0.05) || p[1] < gy(p[0], p[2]) - 0.05) {
      return;
    }
    const k = cube(Math.floor(p[0] / C), Math.floor(p[1] / C), Math.floor(p[2] / C));
    const l = rock.get(k);
    if (l) {
      l.push(...p, ...n);
    } else {
      rock.set(k, [...p, ...n]);
    }
    const d = outOf(p);
    if (d > worst[name][0]) {
      worst[name] = [d, p.map(v => v.toFixed(1)).join(' ')];
    }
  });
}

/** How far a point is out of the drawn rock: 0 behind the nearest of it, at most 1. */
const bareBy = (p: V): number => {
  let [best, out] = [1, true];
  const c = p.map(v => Math.floor(v / C));
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) {
      for (let k = -2; k <= 2; k++) {
        const l = rock.get(cube(c[0] + i, c[1] + j, c[2] + k)) ?? [];
        for (let q = 0; q < l.length; q += 6) {
          const w = [p[0] - l[q], p[1] - l[q + 1], p[2] - l[q + 2]];
          const d = Math.hypot(...w);
          if (d < best) {
            best = d;
            out = w[0] * l[q + 3] + w[1] * l[q + 4] + w[2] * l[q + 5] > 0;
          }
        }
      }
    }
  }
  return out ? best : 0;
};

// The equipment of the trenches' rounds (the user, 2026-12-22): each large piece stops a body where it is drawn.
describe("the rounds' equipment", () => {
  const steps = createSteps(LEVEL.tile);
  solids(steps);
  const o = steps.all().flatMap(t => t.near);
  const all: V[] = [];
  points(o, p => all.push(p));

  it('is drawn no further than 0.2 m out of its boxes, up to a man’s height', () => {
    const boxes = Object.values(GEAR).flatMap(g => gearBoxes(g));
    let [worst, at] = [0, ''];
    for (const p of all) {
      // Over the walls and over a man's head: the gun's barrel, the mast's aerials and their guys.
      if (p[1] > gy(p[0], p[2]) + 2 || p[1] < gy(p[0], p[2])) {
        continue;
      }
      const d = Math.min(
        ...boxes.map(({ min, max }) =>
          Math.hypot(...p.map((v, k) => Math.max(min[k] - v, 0, v - max[k]))),
        ),
      );
      if (d > worst && d < 1) {
        [worst, at] = [d, p.map(v => v.toFixed(2)).join(' ')];
      }
    }
    expect(worst, at).toBeLessThan(0.2);
  });

  it('stops nobody where nothing of it is drawn', () => {
    const bad: string[] = [];
    for (const [name, g] of Object.entries(GEAR)) {
      const boxes = gearBoxes(g);
      const own = all.filter(
        p =>
          Math.abs(p[0] - g.at[0]) < g.half[0] + 0.5 && Math.abs(p[2] - g.at[1]) < g.half[1] + 0.5,
      );
      const y0 = gearFloor(g);
      for (const { min, max } of boxes) {
        const at = (k: number, u: number) => min[k] + (max[k] - min[k]) * u;
        const lo = Math.max(min[1], y0);
        for (const u of [0.1, 0.5, 0.9]) {
          for (const v of [0.25, 0.5, 0.9]) {
            const y = lo + (max[1] - lo) * v;
            for (const p of [
              [min[0], y, at(2, u)],
              [max[0], y, at(2, u)],
              [at(0, u), y, min[2]],
              [at(0, u), y, max[2]],
              [at(0, u), max[1], at(2, v)],
            ]) {
              const d = Math.min(
                ...own.map(q => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])),
              );
              // A table's or a stretcher's open side, narrower than a body, at most.
              if (d > BARE) {
                bad.push(`${name} at ${p.map(w => w.toFixed(2))}: ${d.toFixed(2)}`);
              }
            }
          }
        }
      }
    }
    expect(bad).toEqual([]);
  });
});

describe("the landing's rocks", () => {
  it('are drawn no further than 0.26 m out of what stops a body', () => {
    for (const [name, [d, at]] of Object.entries(worst)) {
      expect(d, `${name} at ${at}`).toBeLessThan(OUT);
    }
  });

  it('stop nobody where nothing is drawn', () => {
    /** Middles of steps `EACH` long or so from a to b. */
    const steps = (a: number, b: number) => {
      const n = Math.max(Math.round((b - a) / 0.4), 1);
      return b > a ? Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n) : [];
    };
    const bare = (x: number, y: number, z: number, own: Brush) =>
      y > gy(x, z) + 0.05 &&
      !boxesAt(x, z).some(
        ({ min, max, sheer }, i, l) =>
          l[i] !== own &&
          x > min[0] - 0.01 &&
          x < max[0] + 0.01 &&
          z > min[2] - 0.01 &&
          z < max[2] + 0.01 &&
          y > min[1] &&
          (sheer || y < max[1] - 0.01),
      );
    let [n, far, at] = [0, 0, ''];
    for (const b of BEACHHEAD.brushes) {
      const { min, max } = b;
      // The headlands' walls are looked at up to a body's height; the hedgehogs and barriers are no rock.
      const wall = max[1] === 60;
      if (b.top !== STONE || max[0] < FRAME.shore - 14 || Math.abs(max[0] - min[0] - 0.48) < 1e-3) {
        continue;
      }
      const look = (x: number, y: number, z: number) => {
        if (within(x, z, wall ? 0.3 : 0) && bare(x, y, z, b)) {
          n++;
          const d = bareBy([x, y, z]);
          if (d > far) {
            [far, at] = [d, [x, y, z].map(v => v.toFixed(1)).join(' ')];
          }
        }
      };
      const ys = (x: number, z: number) =>
        steps(Math.max(min[1], gy(x, z)), wall ? gy(x, z) + PLAYER_H : max[1]);
      for (const z of steps(min[2], max[2])) {
        for (const x of [min[0] - 0.02, max[0] + 0.02]) {
          ys(x, z).forEach(y => look(x, y, z));
        }
      }
      for (const x of steps(min[0], max[0])) {
        for (const z of [min[2] - 0.02, max[2] + 0.02]) {
          ys(x, z).forEach(y => look(x, y, z));
        }
        if (!wall && !b.sheer) {
          steps(min[2], max[2]).forEach(z => look(x, max[1] + 0.01, z));
        }
      }
    }
    expect(n).toBeGreaterThan(20000);
    expect(far, at).toBeLessThan(BARE);
  });

  it('let nobody in at a sprint, a dash, a slide, along a wall nor falling, in any class', () => {
    let dbg: number[] = [];
    /** The deepest a drawn point is in the body at p, from its shins up. */
    const deep = ({ x, y, z }: { x: number; y: number; z: number }): number => {
      let d = PLAYER_R;
      const [i, k] = [Math.floor(x / C), Math.floor(z / C)];
      for (let j = Math.floor((y + 0.35) / C); j <= Math.floor((y + 1.6) / C); j++) {
        for (let a = -1; a <= 1; a++) {
          for (let b = -1; b <= 1; b++) {
            const l = rock.get(cube(i + a, j, k + b)) ?? [];
            for (let q = 0; q < l.length; q += 6) {
              if (l[q + 1] > y + 0.35 && l[q + 1] < y + 1.6) {
                const e = Math.hypot(l[q] - x, l[q + 2] - z);
                if (e < d) {
                  d = e;
                  dbg = l.slice(q, q + 6).map(v => +v.toFixed(2));
                }
              }
            }
          }
        }
      }
      return PLAYER_R - d;
    };
    const RUN = KEY.FORWARD | KEY.SPRINT;
    /** The keys at step t: a sprint and a jump, dashes, a slide, a jump and a run along the wall. */
    const ways: ((t: number) => number)[] = [
      t => RUN | (t % 40 === 20 ? KEY.JUMP : 0),
      t => RUN | (t % 24 === 6 ? KEY.DASH : 0),
      t => RUN | (t > 14 ? KEY.CROUCH : 0),
      t => RUN | (KEY.JUMP * (t % 30 === 4 ? 1 : 0)) | (t % 30 === 16 ? KEY.DASH : 0),
    ];
    /** From where, toward where. */
    const throws: [V, number][] = [];
    const on = (x: number, z: number, y: number, yaw: number) =>
      canStand({ x, y, z }, world) && throws.push([[x, y, z], yaw]);
    for (let z = 2; z < FRAME.wide; z += 3.1) {
      const turn = ((z * 7) % 2) - 1;
      on(face(z, 0) - 5, z, gy(face(z, 0) - 5, z) + 0.1, -Math.PI / 2 + 0.7 * turn);
      for (let k = 0; k < WALLS; k++) {
        // On each ledge, along the wall over it; and off the lip, back at the rock.
        on(face(z, k) + 0.5, z, topOf(z, k) + 0.3, turn > 0 ? 0.25 : Math.PI - 0.25);
      }
      on(face(z, WALLS - 1) - 1.2, z, LIP_Y + 5, -Math.PI / 2 + turn);
    }
    for (let x = FRAME.shore; x < 150; x += 4.3) {
      for (const s of [-1, 1]) {
        const z = headZ(x, s) - 4 * s;
        on(x, z, gy(x, z) + 0.2, (s > 0 ? Math.PI : 0) + ((x * 3) % 2) - 1);
      }
    }
    for (const [x, z, R] of [...FALLEN, ...BOULDERS]) {
      const a = x + z;
      const [px, pz] = [x + (R + 3) * Math.sin(a), z + (R + 3) * Math.cos(a)];
      on(px, pz, gy(px, pz) + 0.2, a);
    }
    let [most, at] = [0, ''];
    throws.forEach(([[x, y, z], yaw], n) => {
      KITS.forEach((kit, c) => {
        const s = new Sim(Sim.at(world).p, world).put(x, y, z);
        s.kit = kit;
        const way = (n + c) % ways.length;
        for (let t = 0; t < 70; t++) {
          s.step(ways[way](t), yaw);
          // Put down in a rock, it is pushed out of it first; pulling itself up, it leans over the edge.
          const d = t > 6 && t % 2 && s.p.mode !== MODE.CLIMB ? deep(s.p) : 0;
          if (d > most) {
            [most, at] = [
              d,
              `class ${c} way ${way} from ${x} ${y} ${z}: ${s.p.x} ${s.p.y} ${s.p.z} t${t} ${JSON.stringify(dbg)}`,
            ];
          }
        }
      });
    });
    expect(throws.length).toBeGreaterThan(200);
    expect(most, at).toBeLessThan(OUT);
  });
});
