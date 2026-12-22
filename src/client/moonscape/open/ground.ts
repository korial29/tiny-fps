// The open Tranquility's ground, drawn: the levelled regolith in its own stone, packed and dark along
// the ways, pale where a crater threw it out; a bank round every crater, every rille and the site's
// edge, over the walls that stop a body there; the bowls, and the great crater's plain far under and
// round the site, up to its wall.
import type { OpenDef } from '../../../shared/gen/open/types';
import { SURF } from '../../../shared/gen/open/types';
import { clamp } from '../../../shared/maths/clamp';
import { hash } from '../../../shared/maths/hash';
import { noise } from '../../../shared/maths/noise';
import { TEX } from '../../../shared/types';
import { unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { ease } from '../../shape/ease';
import { lerp } from '../../shape/vec';
import { boulder } from '../rocks';
import {
  BANK,
  BANK_LIGHT,
  BOWL,
  DEEP,
  FAR,
  GROUND_TILE,
  PLAINS,
  RINGS,
  SKIRT,
  STONES,
  STRAY,
  THROWN,
  TONE,
  WEAVE,
} from './data';
import type { Field } from './field';

/** A vertex of regolith: its light packed over `pal`, twice its tint's index (render/level.ts). */
type Put = (o: number[], p: Vec3, n: Vec3, light: number) => void;
export const regolith =
  (pal: number): Put =>
  (o, p, n, light) => {
    const [x, , z] = p;
    // The stone's metre turned and pulled about: from the commander's height its rows would show.
    const { scale, turn, pull, slow } = WEAVE;
    const u = scale * (x + turn * z) + pull * noise(x * slow, z * slow, 3);
    const v = scale * (z - turn * x) + pull * noise(x * slow, z * slow, 5);
    o.push(...p, ...n, u, v, TEX.STONE, pal + clamp(light, 0.05, 1.9));
  };

/** How light the level ground is at (x, z). */
export const tone = (f: Field, x: number, z: number) => {
  const d = -f.past(x, z);
  // What was thrown out of a crater: rays from its lip.
  const [u, v] = f.way(x, z);
  const ray = noise(4 * u + 0.05 * x, 4 * v + 0.05 * z, 19);
  const near = clamp(1 - d / THROWN);
  return (
    TONE.mean +
    TONE.swell * (2 * noise(x * 0.035, z * 0.035, 7) - 1) +
    TONE.mottle * (2 * noise(x * 0.21, z * 0.21, 11) - 1) +
    TONE.way * ease(f.share(SURF.AVENUE, x, z) * 1.4) +
    TONE.patch * ease(f.share(SURF.GARDEN, x, z)) +
    TONE.thrown * near * near * ease((ray - 0.3) * 2.5)
  );
};

/** The level ground into `o`, in tiles on the world's grid. */
export const level = (o: number[], open: OpenDef, f: Field, put: Put) => {
  const T = GROUND_TILE;
  for (const { q, h, top } of open.floors) {
    if (top !== TEX.STONE) {
      continue;
    }
    const y = open.ground + h;
    for (let z = Math.floor(q[1] / T) * T; z < q[3]; z += T) {
      for (let x = Math.floor(q[0] / T) * T; x < q[2]; x += T) {
        const [x0, z0] = [Math.max(q[0], x), Math.max(q[1], z)];
        const [x1, z1] = [Math.min(q[2], x + T), Math.min(q[3], z + T)];
        const p = [
          [x0, z0],
          [x1, z0],
          [x1, z1],
          [x0, z1],
        ];
        for (const k of [0, 1, 2, 0, 2, 3]) {
          put(o, [p[k][0], y, p[k][1]], [0, 1, 0], tone(f, p[k][0], p[k][1]));
        }
      }
    }
  }
};

/** How far under the ground's level it lies, `d` metres past its edge: a bowl's or the slope down to the plain. */
const fall = (d: number, deep: number) => {
  const a = deep + BOWL.at;
  return BOWL.at - a * (1 - Math.exp((-BOWL.steep * (d - BOWL.from)) / a));
};

/** Metres past the site's rectangle. */
const beyond = (f: Field, x: number, z: number) =>
  Math.hypot(Math.max(-x, x - f.w, 0), Math.max(-z, z - f.l, 0));

/** The great crater's floor round the site and its wall, over the plain's mean height. */
const plain = (f: Field, x: number, z: number) => {
  const d = beyond(f, x, z);
  const { swell, wall, high, clear } = PLAINS;
  const on = ease((d - clear / 3) / clear);
  // Old craters, one in some of the squares of 60 m.
  let bowls = 0;
  const S = 60;
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      const [a, b] = [Math.floor(x / S) + i, Math.floor(z / S) + j];
      if (hash(a, b, 71) > 0.62) {
        continue;
      }
      const r = 9 + 17 * hash(a, b, 72) ** 2;
      const t = Math.hypot(x - S * (a + hash(a, b, 73)), z - S * (b + hash(a, b, 74))) / r;
      bowls +=
        t < 1 ? r * (0.24 * t * t - 0.17) : t < 1.9 ? r * 0.07 * (1 - ease((t - 1) / 0.9)) : 0;
    }
  }
  const rise = ease((d - wall[0]) / (wall[1] - wall[0]));
  const [u, v] = [x - f.w / 2, z - f.l / 2];
  const m = Math.hypot(u, v) || 1;
  const crest = 0.55 + 0.9 * noise((3.1 * u) / m + 9, (3.1 * v) / m + 9, 23);
  const crags = 14 * rise * (noise(x * 0.03, z * 0.03, 29) - 0.5);
  return (
    on * (swell * (2 * noise(x * 0.018, z * 0.018, 27) - 1) + bowls) + rise * high * crest + crags
  );
};

/** The height off the ground's edge at (x, z), over its level. */
export const under = (f: Field, x: number, z: number) => {
  const d = f.past(x, z);
  const out = beyond(f, x, z);
  const deep = lerp(BOWL.crater, BOWL.plain, ease(out / 10));
  // Under the bank's foot, so that no two faces lie in one place.
  const sunk = d < 1.95 ? 0.06 + 0.9 * (1.95 - d) : 0;
  return fall(Math.max(d, BOWL.from), deep) - sunk + (out > 0 ? plain(f, x, z) : 0);
};

/** What lies past the ground's edge into `o`: the bowls and the plain, in rings of tiles wider and wider. */
export const beyondEdge = (o: number[], open: OpenDef, f: Field, put: Put) => {
  const { ground } = open;
  const cuts = (lo: number, hi: number, side: number) => {
    const n = Math.round((hi - lo) / side);
    return Array.from({ length: n + 1 }, (_, i) => lerp(lo, hi, i / n));
  };
  RINGS.forEach(([out, side], ring) => {
    const [xs, zs] = [cuts(-out, f.w + out, side), cuts(-out, f.l + out, side)];
    const had = ring ? RINGS[ring - 1][0] : 0;
    const next = RINGS[ring + 1];
    const seen = new Map<number, [Vec3, Vec3, number]>();
    /** The height, on this ring's outer side read along the next one's tiles: no gap between the two. */
    const height = (x: number, z: number): number => {
      if (next) {
        const [far, wide] = next;
        const along = (v: number, size: number) => {
          const n = Math.round((size + 2 * far) / wide);
          const step = (size + 2 * far) / n;
          const k = Math.floor((v + far) / step + 1e-6);
          return [k * step - far, (k + 1) * step - far];
        };
        if (x === -out || x === f.w + out) {
          const [a, b] = along(z, f.l);
          return lerp(under(f, x, a), under(f, x, b), (z - a) / (b - a));
        }
        if (z === -out || z === f.l + out) {
          const [a, b] = along(x, f.w);
          return lerp(under(f, a, z), under(f, b, z), (x - a) / (b - a));
        }
      }
      return under(f, x, z);
    };
    const vert = (i: number, j: number) => {
      const key = i + j * 4096;
      let v = seen.get(key);
      if (!v) {
        const [x, z] = [xs[i], zs[j]];
        const e = Math.min(side / 2, 4);
        const n = unit([
          under(f, x - e, z) - under(f, x + e, z),
          2 * e,
          under(f, x, z - e) - under(f, x, z + e),
        ]);
        const y = height(x, z);
        const inside = beyond(f, x, z) === 0;
        const dark = inside
          ? lerp(1, DEEP, clamp(-y / BOWL.crater))
          : lerp(1, FAR, clamp(-y / BOWL.plain));
        const light = dark * (0.93 + 0.14 * noise(x * 0.03, z * 0.03, 13));
        seen.set(key, (v = [[x, ground + y, z], n, light]));
      }
      return v;
    };
    // Where this ring starts: the tiles wholly within the last one's are its own.
    const within = (a: number, b: number, size: number) =>
      a >= -had - 1e-6 && b <= size + had + 1e-6;
    for (let j = 0; j + 1 < zs.length; j++) {
      for (let i = 0; i + 1 < xs.length; i++) {
        if (ring) {
          if (within(xs[i], xs[i + 1], f.w) && within(zs[j], zs[j + 1], f.l)) {
            continue;
          }
        } else if (
          // Not under the level ground.
          [0, 1].every(a => [0, 1].every(b => f.past(xs[i + a], zs[j + b]) < 0.6))
        ) {
          continue;
        }
        const c = [vert(i, j), vert(i + 1, j), vert(i + 1, j + 1), vert(i, j + 1)];
        for (const k of [0, 1, 2, 0, 2, 3]) {
          put(o, ...c[k]);
        }
      }
    }
  });
};

/** How much of the ground about (x, z) is plates. */
const plated = (f: Field, x: number, z: number) =>
  f.share(SURF.PLAZA, x, z) + f.share(SURF.DECK, x, z) + f.share(SURF.BRIDGE, x, z);

/** The banks into `o`: along each outline a ridge of thrown regolith, over the wall; none along a plate, which has a guard. */
export const banks = (o: number[], open: OpenDef, f: Field, put: Put) => {
  f.lines.forEach((line, n) => {
    // How much of its skirt the ridge keeps: none over a square's, a pad's or a bridge's plates.
    const free = line.map(([x, z]) => {
      const [u, v] = f.way(x, z);
      const on = [2, 4].map(d => plated(f, x - u * d, z - v * d));
      return 1 - ease(4 * Math.max(...on));
    });
    const ribs = line.map(([x, z], i) => {
      const [u, v] = f.way(x, z);
      const near = [-2, -1, 0, 1, 2].map(k => free[(i + k + line.length) % line.length]);
      const keep = near.reduce((a, b) => a + b) / near.length;
      const up = 1 + STRAY.up * (2 * noise(x * 0.33, z * 0.33, 31) - 1);
      const p = BANK.map(([d, y], k): Vec3 => {
        // The skirt's foot strays far, the ridge little.
        const far = k
          ? d + (k < BANK.length - 1 ? STRAY.out * (2 * hash(i, k, 37 + n) - 1) : 0)
          : d + STRAY.skirt * (2 * noise(x * 0.45, z * 0.45, 39) - 1);
        const t = far < SKIRT ? lerp(SKIRT, far, keep) : far;
        return [x + u * t, open.ground + (y > 0.4 ? y * up : y), z + v * t];
      });
      return { p, on: f.bare(x, z), u, v };
    });
    const count = ribs.length;
    /** The slope's normal at a rib's point k, looking up and out of the ridge. */
    const normal = (i: number, k: number): Vec3 => {
      if (!k) {
        return [0, 1, 0];
      }
      const { p, u, v } = ribs[i];
      const [a, b] = [p[Math.max(0, k - 1)], p[Math.min(p.length - 1, k + 1)]];
      const run = (b[0] - a[0]) * u + (b[2] - a[2]) * v;
      const rise = b[1] - a[1];
      const m = Math.hypot(run, rise) || 1;
      const lean = 0.3 * (hash(i, k, 41 + n) - 0.5);
      return unit([(-rise / m) * u - lean * v, run / m, (-rise / m) * v + lean * u]);
    };
    // The skirt's foot takes the ground's own light: no line where it comes out of it.
    const light = (i: number, k: number) => {
      const own = BANK_LIGHT[k] * (0.92 + 0.16 * hash(i, k, 43 + n));
      const [x, , z] = ribs[i].p[k];
      return k < 2 ? lerp(tone(f, x, z), own, k / 2) : own;
    };
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      if (!ribs[i].on && !ribs[j].on) {
        continue;
      }
      for (let k = 0; k + 1 < BANK.length; k++) {
        const c: [number, number][] = [
          [i, k],
          [j, k],
          [j, k + 1],
          [i, k + 1],
        ];
        for (const m of [0, 1, 2, 0, 2, 3]) {
          const [a, b] = c[m];
          put(o, ribs[a].p[b], normal(a, b), light(a, b));
        }
      }
    }
  });
};

/** Small stones along the banks into `o`, on their crests and down their outer side. */
export const stones = (o: number[], open: OpenDef, f: Field) => {
  f.lines.forEach((line, n) => {
    line.forEach(([x, z], i) => {
      if (hash(i, n, 51) > 1.4 / STONES.every || !f.bare(x, z)) {
        return;
      }
      const [u, v] = f.way(x, z);
      const d = lerp(-0.45, 1.3, hash(i, n, 52));
      const r = lerp(STONES.r[0], STONES.r[1], hash(i, n, 53) ** 2);
      const up = d < 0.4 ? 1.05 : 1.05 - 1.1 * (d - 0.4);
      const [cx, cz, y] = [x + u * d, z + v * d, open.ground + up];
      boulder(
        o,
        [[cx - r, y - 0.4 * r, cz - r, cx + r, y + 1.1 * r, cz + r]],
        y - r,
        i + 97 * n,
        1,
        0.75,
      );
    });
  });
};
