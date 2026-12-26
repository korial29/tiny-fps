// The yard's walls: fences leaning in over the parapets of the open sides, armoured panels across the
// corners with a floodlight mast behind each, ribs and a cobalt band along Midtown's face, and in its
// middle the door red came by, shut behind them; the Terrans' banners.
import { CUT, DECK, FLOOR, WALLS } from '../../shared/yard/data';
import { ROLE } from '../../shared/kit';
import { banner } from '../emblem/banner';
import type { Vec3 } from '../mesh';
import { BANNERS, CLOTH, CLOTH_LAMP, FENCE, FLOOD, LIGHTS } from './data';
import { frame, ink, lamp, lampBox, rod, slab, stripes } from './kit';
import type { Shop } from './kit';

const [X0, Z0, X1, Z1] = FLOOR;
const [PT, PH] = WALLS.parapet;

/** One open side, in its own frame: along x from 0 to `l`, the yard at +z, the parapet's top at 0. */
const fence = (s: Shop, to: (p: Vec3) => Vec3, l: number, phase: number) => {
  const steel = ink(s, s.flat.base, 'gun', 0.8, undefined, to);
  const { pitch, high, lean, wires } = FENCE;
  slab(ink(s, s.full.base, 'gun', 1, undefined, to), [0, -0.06, -PT - 0.05], [l, 0.09, 0.05], 0.03);
  slab(ink(s, s.full.base, 'cobalt', 1, undefined, to), [0, -0.62, 0], [l, -0.3, 0.03], 0.012);
  const n = Math.round(l / pitch);
  const M = -PT / 2;
  for (let i = 0; i <= n; i++) {
    const x = Math.min(Math.max((i * l) / n, 0.15), l - 0.15);
    slab(steel, [x - 0.14, 0.08, M - 0.14], [x + 0.14, 0.14, M + 0.14], 0.02);
    slab(steel, [x - 0.055, 0.1, M - 0.055], [x + 0.055, high - 0.5, M + 0.055], 0.015);
    rod(steel, [x, high - 0.52, M], [x, high, M + lean], 0.05, 6);
    if ((i + phase) % 2 === 0) {
      lampBox(
        s.full.bare,
        [x - 0.07, high - 0.02, M + lean - 0.07],
        [x + 0.07, high + 0.12, M + lean + 0.07],
        LIGHTS.amber,
        to,
      );
    }
  }
  wires.forEach((y, i) => {
    const z = i === wires.length - 1 ? M + lean * 0.4 : M;
    rod(ink(s, s.flat.base, 'gun', 1.1, undefined, to), [0, y, z], [l, y, z], 0.04, 4);
  });
  rod(
    ink(s, s.flat.base, 'gun', 1.1, undefined, to),
    [0, high - 0.02, M + lean],
    [l, high - 0.02, M + lean],
    0.05,
    5,
  );
  // The parapet's inner face: a rib under each post, striped feet at the ends.
  for (let i = 1; i < n; i++) {
    const x = (i * l) / n;
    slab(
      ink(s, s.full.base, 'gun', 0.9, undefined, to),
      [x - 0.13, DECK - PH, 0],
      [x + 0.13, -0.05, 0.07],
      0.025,
    );
  }
};

/** A corner's panel across its slant, in its own frame: along x, the yard at +z; then the mast behind it. */
const corner = (s: Shop, i: number, j: number) => {
  const [cx, cz] = [i ? X1 : X0, j ? Z1 : Z0];
  const [sx, sz] = [i ? -1 : 1, j ? -1 : 1];
  // A step past the slant's line, over the boxes' edges.
  const by = CUT.by + (0.75 * CUT.by) / CUT.steps;
  const m: Vec3 = [cx + (sx * by) / 2, DECK, cz + (sz * by) / 2];
  const yaw = Math.atan2(sx, sz);
  const to = frame(m, yaw);
  const half = by / Math.SQRT2;
  const h = CUT.top - DECK;
  const gun = ink(s, s.full.base, 'gun', 1, undefined, to);
  const dark = ink(s, s.full.base, 'gun', 0.62, undefined, to);
  slab(dark, [-half, 0, -0.5], [half, 0.9, 0], 0.05);
  slab(gun, [-half, 0.9, -0.5], [half, h - 0.35, -0.07], 0.05);
  slab(dark, [-half, h - 0.35, -0.55], [half, h, 0.06], 0.05);
  for (const x of [-half * 0.62, 0, half * 0.62]) {
    slab(gun, [x - 0.14, 0.9, -0.1], [x + 0.14, h - 0.35, 0.04], 0.04);
  }
  slab(
    ink(s, s.full.base, 'cobalt', 1, undefined, to),
    [-half + 0.1, 2.6, -0.08],
    [half - 0.1, 2.95, -0.045],
    0.012,
  );
  stripes(
    s,
    s.full.base,
    [-half + 0.1, 0.35, 0.005],
    [2 * half - 0.2, 0, 0],
    [0, 0.36, 0],
    [0, 0, 1],
    0.7,
    to,
  );
  // The mast: four legs, braced, a head of six lamps tilted at the middle.
  const f = frame([cx + sx * FLOOD.off, DECK, cz + sz * FLOOD.off], yaw);
  const o = s.flat.base;
  const leg = ink(s, o, 'gun', 0.9, undefined, f);
  const top = FLOOD.high;
  const at = (a: number, b: number, y: number): Vec3 => {
    const w = 0.42 - 0.2 * (y / top);
    return [a * w, y, b * w];
  };
  const ring = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  ring.forEach(([a, b], k) => {
    rod(leg, at(a, b, 0), at(a, b, top), 0.05, 5);
    const [c, d] = ring[(k + 1) % 4];
    for (let y = 3.6, n = 0; y < top - 1; y += 1.3, n++) {
      const [p, q] = n % 2 ? [at(a, b, y), at(c, d, y + 1.3)] : [at(c, d, y), at(a, b, y + 1.3)];
      rod(ink(s, s.flat.base, 'gun', 0.9, undefined, f), p, q, 0.028, 4);
    }
  });
  slab(
    ink(s, s.full.base, 'gun', 0.9, undefined, f),
    [-1.5, top - 0.1, -0.2],
    [1.5, top + 0.08, 0.2],
    0.03,
  );
  for (const [k, x] of [-1.1, 0, 1.1].entries()) {
    for (const y of [top - 0.55, top + 0.55]) {
      const tilt = 0.55;
      const [c, n] = [Math.cos(tilt), Math.sin(tilt)];
      // A lamp in its own frame, tipped down.
      const g = ([a, b, d]: Vec3): Vec3 => f([x + a, y + b * c - d * n, 0.28 + b * n + d * c]);
      slab(
        ink(s, s.full.base, 'soot', 1.6, undefined, g),
        [-0.42, -0.34, -0.2],
        [0.42, 0.34, 0.14],
        0.07,
      );
      lamp(
        s.full.bare,
        [
          [-0.34, -0.26, 0.146],
          [0.34, -0.26, 0.146],
          [0.34, 0.26, 0.146],
          [-0.34, 0.26, 0.146],
        ],
        [0, 0, -1],
        LIGHTS.flood.map(v => v * (0.94 + 0.06 * ((k + (y > top ? 1 : 0)) % 2))),
        g,
      );
    }
  }
};

/** Midtown's side: ribs, a dark foot, the band, and the shut door with its lamps. */
const south = (s: Shop) => {
  const H = WALLS.south;
  const gun = ink(s, s.full.base, 'gun', 1);
  const dark = ink(s, s.full.base, 'gun', 0.62);
  const DOOR = [44.4, 49.6];
  for (const [a, b] of [
    [X0 + CUT.by - 0.2, DOOR[0] - 0.5],
    [DOOR[1] + 0.5, X1 - CUT.by + 0.2],
  ]) {
    slab(dark, [a, DECK, Z1 - 0.09], [b, DECK + 0.8, Z1 + 0.05], 0.03);
    slab(
      ink(s, s.full.base, 'cobalt', 1),
      [a, H - 1.05, Z1 - 0.05],
      [b, H - 0.7, Z1 + 0.05],
      0.015,
    );
    const n = Math.round((b - a) / 3.1);
    for (let i = 0; i <= n; i++) {
      const x = a + (i * (b - a)) / n;
      slab(gun, [x - 0.2, DECK, Z1 - 0.13], [x + 0.2, H - 0.2, Z1 + 0.05], 0.05);
    }
  }
  slab(gun, [26, H - 0.12, Z1 - 0.14], [70, H + 0.1, Z1 + 0.4], 0.05);
  // The door: its frame, two leaves meeting in a tooth, a bar across, lamps over it.
  slab(gun, [DOOR[0] - 0.5, DECK, Z1 - 0.16], [DOOR[0], DECK + 4, Z1 + 0.05], 0.05);
  slab(gun, [DOOR[1], DECK, Z1 - 0.16], [DOOR[1] + 0.5, DECK + 4, Z1 + 0.05], 0.05);
  slab(gun, [DOOR[0] - 0.5, DECK + 3.5, Z1 - 0.18], [DOOR[1] + 0.5, DECK + 4.1, Z1 + 0.05], 0.05);
  stripes(
    s,
    s.full.base,
    [DOOR[0], DECK + 3.64, Z1 - 0.184],
    [DOOR[1] - DOOR[0], 0, 0],
    [0, 0.32, 0],
    [0, 0, -1],
    0.6,
  );
  for (const e of [-1, 1]) {
    const [a, b] = e < 0 ? [DOOR[0], 46.98] : [47.02, DOOR[1]];
    slab(
      ink(s, s.full.base, 'cobalt', 0.8),
      [a, DECK, Z1 - 0.07],
      [b, DECK + 3.5, Z1 + 0.02],
      0.03,
    );
    for (const y of [0.25, 1.35, 2.45]) {
      slab(
        ink(s, s.full.base, 'gun', 0.85),
        [a + 0.2, DECK + y, Z1 - 0.12],
        [b - 0.2, DECK + y + 0.85, Z1 - 0.05],
        0.04,
      );
    }
    lampBox(
      s.full.bare,
      [47 + e * 2.05 - 0.3, DECK + 4.2, Z1 - 0.2],
      [47 + e * 2.05 + 0.3, DECK + 4.34, Z1 - 0.06],
      LIGHTS.red,
    );
  }
  // Along the Spine's towers: a cap on the lower wall.
  for (const [a, b] of [
    [Z0 + 0.1, 106],
    [134, Z1 - 0.1],
  ]) {
    slab(gun, [25.9, WALLS.spine - 0.1, a], [X0 + 0.07, WALLS.spine + 0.12, b], 0.04);
    slab(
      ink(s, s.full.base, 'cobalt', 1),
      [X0 - 0.02, WALLS.spine - 0.75, a],
      [X0 + 0.035, WALLS.spine - 0.45, b],
      0.012,
    );
  }
};

export const walls = (s: Shop) => {
  // Turned so that the yard is at the fence's +z.
  fence(s, frame([X1, PH, Z0 + CUT.by - 0.4], -Math.PI / 2), Z1 - Z0 - 2 * CUT.by + 0.8, 0);
  fence(s, frame([X0, PH, 134], Math.PI / 2), 28, 1);
  for (const i of [0, 1]) {
    for (const j of [0, 1]) {
      corner(s, i, j);
    }
  }
  south(s);
  for (const [top, yaw, width, height] of BANNERS) {
    banner(s.full.base, {
      role: ROLE.MARINE,
      cloth: CLOTH,
      top,
      yaw,
      width,
      height,
      reach: 0.12,
      lamp: CLOTH_LAMP,
    });
  }
};
