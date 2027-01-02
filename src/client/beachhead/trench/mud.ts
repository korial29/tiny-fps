// The mud at the bottom of the trenches (the user, 2027-01-01: "wider and deeper with mud at the bottom"): uneven,
// on the earth's own lattice (field.ts), soaked in its hollows, with puddles and boots' prints on it. Looked at
// alone: it slows nobody, the floor walked on is the relief a few centimetres under it.
import { BEACHHEAD } from '../../../shared/beachhead/level';
import { gy, surface } from '../../../shared/beachhead/ground';
import { COMMS, FRONT } from '../../../shared/beachhead/trenches';
import { hash } from '../../../shared/maths/hash';
import { fbm, noise } from '../../../shared/maths/noise';
import { MUD_BAND, SAND } from '../../landfall/data';
import { sandTone } from '../../landfall/shore';
import { cross, sub, unit, type Vec3 } from '../../mesh';
import { ease } from '../../shape/ease';
import { blend } from '../../shape/vec';
import type { Steps } from '../../render/detail/steps';
import { ground } from '../hill/ground';
import { MUD, SPOIL } from './data';
import { offFloor, type P } from './field';

/** Metres the floor at (x, z) lies under the ground before the trenches were dug. */
export const dug = (x: number, z: number) => surface(x, z) - gy(x, z);

/** How much of the mud there is at (x, z): all of it on the floors, none at the top of a ramp. */
const share = (x: number, z: number) =>
  ease((dug(x, z) - MUD.out + MUD.ragged * (noise(x / 0.9, z / 0.9, 353) - 0.5)) / 0.4 + 0.5);

/** The sand's layer where there is `of` mud, 0 to 1 (glsl.ts). */
export const mudLayer = (of: number) => SAND - MUD_BAND * of;
/** How much of it shows at (x, z), its colour and its texture: none yet where it comes up through the sand, so that its edge there is the sand's tone. */
const shown = (x: number, z: number) => ease((share(x, z) - 0.55) / 0.45);

/** The mud at a node of the lattice: metres over the relief (under it where it has run out), and how wet, 0 to 1. */
const node = (() => {
  const made = new Map<number, [number, number]>();
  return (x: number, z: number): [number, number] => {
    const k = Math.round(x / SPOIL.cell) * 4096 + Math.round(z / SPOIL.cell);
    let v = made.get(k);
    if (!v) {
      const n = noise(x / MUD.size + 3, z / MUD.size + 3, 347);
      const fine = noise(x / MUD.grit + 5, z / MUD.grit + 5, 349);
      const high = MUD.tread + MUD.lump * (n - 0.5) + MUD.clod * (fine - 0.5);
      const all = share(x, z);
      v = [-0.05 + (Math.max(high, MUD.least) + 0.05) * all, (1 - ease((n - 0.2) / 0.4)) * all];
      made.set(k, v);
    }
    return v;
  };
})();

/** The mud at (x, z), straight from one node of the lattice to the next, as it is drawn: node()'s two. */
export const mudAt = (x: number, z: number): [high: number, wet: number] => {
  const c = SPOIL.cell;
  const [i, j] = [Math.floor(x / c), Math.floor(z / c)];
  const [u, v] = [x / c - i, z / c - j];
  const q = [
    [0, 0, (1 - u) * (1 - v)],
    [1, 0, u * (1 - v)],
    [0, 1, (1 - u) * v],
    [1, 1, u * v],
  ].map(([a, b, w]) => [...node((i + a) * c, (j + b) * c), w]);
  return [q.reduce((s, [h, , w]) => s + h * w, 0), q.reduce((s, [, h, w]) => s + h * w, 0)];
};
/** The drawn floor's height at (x, z). */
export const mudTop = (x: number, z: number) => gy(x, z) + mudAt(x, z)[0];

/** Its colour: soaked in the hollows and by the walls, stiffer down the middle. */
export const tone = (x: number, z: number): number[] => {
  const n = fbm(x / 1.1 + 50, z / 1.1 + 50, 343, 3);
  const mid = ease(-offFloor(x, z) / 1.1);
  const [, wet] = mudAt(x, z);
  const c = blend(
    MUD.wet,
    MUD.stiff,
    Math.min(Math.max(0.35 * mid + 1.5 * (n - 0.3) - 0.6 * wet, 0), 1),
  );
  return c;
};

/** The paint of the mud at (x, z): its tone, on its own layer as far as there is mud, and the hill's ground where it runs out. */
export const muddy = (x: number, z: number): [number, number, number, number] => {
  const k = shown(x, z);
  const c = tone(x, z);
  if (k >= 1) {
    return [c[0], c[1], mudLayer(1), c[2]];
  }
  const to = ground(x, z, sandTone(BEACHHEAD, x, z), 1);
  const [r, g, b] = blend([to[0], to[1], to[3]], c, k);
  return [r, g, to[2] + (mudLayer(1) - to[2]) * k, b];
};

/** The floors' mud: the lattice's triangle `t`, smooth from one to the next. */
export const bed = (o: Steps) => {
  const made = new Map<string, number[]>();
  const vert = ([x, z]: P): number[] => {
    const k = `${x.toFixed(4)} ${z.toFixed(4)}`;
    let v = made.get(k);
    if (!v) {
      const e = 0.2;
      const n = unit([
        mudTop(x - e, z) - mudTop(x + e, z),
        2 * e,
        mudTop(x, z - e) - mudTop(x, z + e),
      ]);
      v = [x, mudTop(x, z), z, ...n, ...muddy(x, z)];
      made.set(k, v);
    }
    return v;
  };
  return (t: P[]) => {
    const { bare } = o.at(t[0][0], t[0][1]);
    for (const i of [0, 2, 1]) {
      bare.push(...vert(t[i]));
    }
  };
};

/** The sides of a puddle. */
const SIDES = 9;
/** The puddles in the hollows: still water, its shore where the mud comes up through it. */
export const puddles = (o: Steps) => {
  const { each, r, high, deep, rgb } = MUD.pool;
  for (let i = 0; i < 56 / each; i++) {
    for (let j = 0; j < 112 / each; j++) {
      const h = (k: number) => hash(i, j, 430 + k);
      const [x, z] = [104 + (i + h(0)) * each, 4 + (j + h(1)) * each];
      const room = -offFloor(x, z) + 0.1;
      if (room < r[0]) {
        continue;
      }
      const [low, wet] = mudAt(x, z);
      if (wet < 0.3 || dug(x, z) < 1.2) {
        continue;
      }
      const R = Math.min(r[0] + (r[1] - r[0]) * h(2), room);
      const turn = h(3) * Math.PI;
      const at = (k: number, share: number): Vec3 => {
        const a = (k * 2 * Math.PI) / SIDES;
        const w =
          share *
          R *
          (0.78 + 0.14 * Math.sin(2 * a + 6 * h(4)) + 0.08 * Math.sin(3 * a + 6 * h(5)));
        const [u, v] = [w * Math.cos(a), 0.62 * w * Math.sin(a)];
        const [px, pz] = [
          x + u * Math.cos(turn) - v * Math.sin(turn),
          z + u * Math.sin(turn) + v * Math.cos(turn),
        ];
        return [px, gy(px, pz) + Math.max(low, 0) + high, pz];
      };
      const top: Vec3 = [x, gy(x, z) + Math.max(low, 0) + high, z];
      const { near, far } = o.at(x, z);
      const put = (to: number[], t: [Vec3, number[]][]) => {
        const [a, b, c] = t.map(([p]) => p);
        const n = unit(cross(sub(b, a), sub(c, a)));
        t.forEach(([p, [red, green, blue]]) => to.push(...p, ...n, red, green, mudLayer(1), blue));
      };
      // Its rim is the mud's own tone: the water deepens from it, with no edge.
      const rim = (k: number): [Vec3, number[]] => {
        const p = at(k, 1);
        return [p, tone(p[0], p[2])];
      };
      for (let k = 0; k < SIDES; k++) {
        const [a, b, mid] = [at(k, deep), at(k + 1, deep), top].map((p): [Vec3, number[]] => [
          p,
          rgb,
        ]);
        put(near, [b, a, mid]);
        put(near, [rim(k + 1), rim(k), a]);
        put(near, [rim(k + 1), a, b]);
        put(far, [rim(k + 1), rim(k), mid]);
      }
    }
  }
};

/** The boots' prints, in files either side of the duckboards: a sole and a heel each, dark with the water in them. */
export const prints = (o: Steps) => {
  const { stride, off, sole, rgb } = MUD.print;
  [FRONT, ...COMMS].forEach((line, q) =>
    line.slice(1).forEach(([bx, bz], i) => {
      const [ax, az] = line[i];
      const l = Math.hypot(bx - ax, bz - az);
      const [tx, tz] = [(bx - ax) / l, (bz - az) / l];
      for (const side of [-1, 1]) {
        for (let k = 0; k < l / stride; k++) {
          const h = (c: number) => hash(q * 64 + i, k * 2 + (side + 1) / 2, 450 + c);
          if (h(0) < 0.45) {
            continue;
          }
          const w = side * (off[0] + (off[1] - off[0]) * h(1)) + (k % 2 ? 0.1 : -0.1);
          const u = (k + 0.5 * h(2)) * stride;
          const [x, z] = [ax + tx * u - tz * w, az + tz * u + tx * w];
          if (offFloor(x, z) > -0.2 || dug(x, z) < 1) {
            continue;
          }
          const a = 0.35 * (h(3) - 0.5);
          const way = h(4) < 0.5 ? 1 : -1;
          const [fx, fz] = [way * (tx - tz * a), way * (tz + tx * a)];
          const { near } = o.at(x, z);
          const shape = (pts: number[][]) => {
            const ps = pts.map(([f, s]): Vec3 => {
              const [px, pz] = [x + fx * f - fz * s, z + fz * f + fx * s];
              return [px, mudTop(px, pz) + 0.012, pz];
            });
            for (let m = 1; m < ps.length - 1; m++) {
              const t = [ps[0], ps[m + 1], ps[m]];
              const n = unit(cross(sub(t[1], t[0]), sub(t[2], t[0])));
              t.forEach(p =>
                near.push(
                  ...p,
                  ...(n[1] < 0 ? n.map(c => -c) : n),
                  rgb[0],
                  rgb[1],
                  mudLayer(1),
                  rgb[2],
                ),
              );
            }
          };
          const [L, W] = sole;
          shape([
            [L, -0.5 * W],
            [L, 0.5 * W],
            [0.5 * L, W],
            [-0.1 * L, 0.8 * W],
            [-0.1 * L, -0.8 * W],
            [0.5 * L, -W],
          ]);
          shape([
            [-0.3 * L, 0.7 * W],
            [-0.95 * L, 0.6 * W],
            [-0.95 * L, -0.6 * W],
            [-0.3 * L, -0.7 * W],
          ]);
        }
      }
    }),
  );
};
