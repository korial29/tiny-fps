// The Krigare's rooms: broad planks under hides, chests bound in alloy, split-log tables, berths in furs; on the walls
// painted hides, discs and spears, skulls. No writing.
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { block, lid, patch, ring, swept } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { laid, rod, slab } from '../../../yard/kit';
import type { Piece } from '../../props/piece';
import type { Room } from '../../rooms';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { strip } from '../walls';
import { PELT } from './data';
import { blade, cable, forged, line, plate, shield } from './alloy';
import type { Pt } from './alloy';
import { bone, skull, pole } from './logs';
import { chart, hologram } from './chart';
import { disc, within } from './machines';
import { HQ, RADIO } from '../../../../shared/fort/data';

/** The outline of a hide pegged out, about (0, 0), `a` by `b`: a neck, four legs, a waist. */
const pelt = (a: number, b: number, seed: number, n = 24): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const e = (i * 2 * Math.PI) / n;
    const leg = Math.max(0, Math.cos(4 * e - Math.PI)) ** 2;
    const r = 0.74 + 0.3 * leg + 0.05 * chance(i, seed);
    return [a * r * Math.cos(e) * 1.05, b * r * Math.sin(e) * 1.05];
  });

/** Planks in strips, a pelt or two over them. */
export const planks = (s: Stuff, { x: [x0, x1], z: [z0, z1] }: Room) => {
  const n = Math.round((z1 - z0) / 0.9);
  for (let i = 0; i < n; i++) {
    const [a, b] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n];
    laid(
      // A band of alloy every few planks.
      i % 4 === 1 ? forged(s, 0.7) : s.of('room', 1.05 - 0.28 * chance(x0, i)),
      [
        [x0, a],
        [x1, a],
        [x1, b],
        [x0, b],
      ],
      0.016,
    );
  }
  const m = Math.max(1, Math.round((x1 - x0) / 6));
  for (let i = 0; i < m; i++) {
    const c = (k: number) => chance(x0 + i, z0, k);
    const [x, z] = [
      x0 + ((x1 - x0) * (i + 0.35 + 0.3 * c(1))) / m,
      z0 + (z1 - z0) * (0.35 + 0.3 * c(2)),
    ];
    const hide = c(3) < 0.4 ? s.of('rust', 1.76, PELT) : s.of('sack', 1.44 + 0.3 * c(4), PELT);
    const edge = pelt(1.25, 0.95, i).map(([a, b]) => [x + a, z + b]);
    // A fan from its middle, closed.
    lid(hide, [[x, z], ...edge, edge[0]], 0.022);
  }
};

/** Two split logs side by side on trestles that close it to the floor; a horn, a knife. */
export const board = (_: number[], s: Stuff, p: Piece) => {
  const { l, w, h, to, at } = p;
  // In the radio room and the map room, the map of the hunt.
  if (within(RADIO, at) || (within(HQ, at) && l > 3 && w > 1.5)) {
    hologram(s, p);
    return;
  }
  const [a, b] = [l / 2, w / 2];
  slab(
    { ...s.of('wood', 0.5), to },
    [-a + 0.14, 0, -b + 0.14],
    [a - 0.14, h - 0.1, b - 0.14],
    0.03,
  );
  for (const e of [-1, 1]) {
    const [z0, z1] = e < 0 ? [-b, -0.01] : [0.01, b];
    block({ ...s.of('wood', 1.1 - 0.1 * e), to }, [-a, h - 0.14, z0], [a, h, z1], 0.08, 0.03, 2);
    const n = Math.max(2, Math.round(l / 1.1) + 1);
    for (let i = 0; i < n; i++) {
      const x = -a + 0.2 + ((l - 0.4) * i) / (n - 1);
      rod(forged(s, 1.1, to), [x, 0, e * (b - 0.1)], [x, h - 0.12, e * (b - 0.14)], 0.1, 4);
    }
  }
  // Let into it, a rib of alloy, a line down it.
  slab(forged(s, 1.2, to), [-a - 0.01, h - 0.16, -0.09], [a + 0.01, h + 0.008, 0.09], 0.02);
  line(
    s,
    ([p, q, o]) => to([p, h + o, q]),
    [
      [-a + 0.2, 0],
      [a - 0.2, 0],
    ],
    0.014,
    0.025,
  );
  const x = (chance(...at) - 0.5) * (l - 1);
  const horn = bone(s, 0.65, to);
  rod(horn, [x, h + 0.05, 0.1], [x + 0.16, h + 0.05, 0.02], 0.05, 7, 0.035);
  rod(horn, [x + 0.16, h + 0.05, 0.02], [x + 0.3, h + 0.1, 0.04], 0.035, 7, 0.006);
  swept(
    { ...s.of('wood', 1.1), to },
    ring(-x, -0.1, 0.09, 8),
    [
      [-0.03, h],
      [0, h + 0.05],
      [-0.02, h + 0.05],
      [-0.04, h + 0.02],
    ],
    true,
  );
};

/** Two berths between logs, furs hanging over their sides. */
export const berth = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  const timber: Ink = { ...s.of('wood', 0.85), to };
  for (const p of [-1, 1]) {
    for (const q of [-1, 1]) {
      rod(
        forged(s, 1.1, to),
        [p * (a - 0.07), 0, q * (b - 0.07)],
        [p * (a - 0.07), h, q * (b - 0.07)],
        0.07,
        6,
      );
    }
  }
  slab(
    { ...timber, w: timber.w - 0.35 },
    [-a + 0.08, 0, -b + 0.08],
    [a - 0.08, 0.4, b - 0.08],
    0.02,
  );
  for (const [i, y] of [0.42, 1.22].entries()) {
    for (const q of [-1, 1]) {
      pole(
        timber,
        [
          [-a, y, q * (b - 0.07)],
          [a, y, q * (b - 0.07)],
        ],
        0.065,
        6,
      );
    }
    const c = chance(at[0], at[1], i);
    const fur: Ink = {
      ...(c < 0.35 ? s.of('rust', 1.6, PELT) : s.of('sack', 1.2 + 0.4 * c, PELT)),
      to,
    };
    block(fur, [-a + 0.1, y - 0.05, -b + 0.06], [a - 0.1, y + 0.17, b - 0.06], 0.12, 0.07, 2);
    // A fold over the side.
    slab(fur, [-a + 0.7, y - 0.22, -b + 0.005], [a - 0.5, y + 0.12, b - 0.005], 0.04);
    rod(
      { ...s.of('sack', 1.9, PELT), to },
      [-a + 0.3, y + 0.2, -b + 0.2],
      [-a + 0.3, y + 0.2, b - 0.2],
      0.09,
      7,
    );
  }
};

/** Out of the wall is -z in a hung thing's frame. */
const flipped =
  (to: (p: Vec3) => Vec3) =>
  ([x, y, z]: Vec3) =>
    to([-x, y, -z]);

/** A hide laced in a frame of poles, about (0, 0) at z = 0, `a` by `b` its halves, the hunt painted on it if `told`. */
export const stretched = (
  s: Stuff,
  f: (p: Vec3) => Vec3,
  a: number,
  b: number,
  seed: number,
  told = true,
) => {
  const timber: Ink = { ...s.of('wood', 0.85), to: f };
  for (const e of [-1, 1]) {
    pole(
      timber,
      [
        [-a - 0.12, e * b, 0.06],
        [a + 0.12, e * b, 0.06],
      ],
      0.045,
      5,
    );
    pole(
      timber,
      [
        [e * a, -b - 0.12, 0.09],
        [e * a, b + 0.12, 0.09],
      ],
      0.045,
      5,
    );
  }
  const at = pelt(a * 0.92, b * 0.92, seed);
  const flat = (k: Ink, q: readonly [number, number][], z: number) => {
    const v = ([x, y]: readonly [number, number]) =>
      [[x, y, z] as Vec3, [0, 0, 1] as Vec3, x, y] as const;
    const c = q.reduce(
      (m, p) => [m[0] + p[0] / q.length, m[1] + p[1] / q.length] as [number, number],
      [0, 0] as [number, number],
    );
    q.forEach((p, i) => patch(k, [v(c), v(p), v(q[(i + 1) % q.length]), v(q[(i + 1) % q.length])]));
  };
  const hide = s.of(seed % 1 < 0.35 ? 'rust' : 'sack', 1.84, PELT);
  flat({ ...hide, to: f }, at, 0.05);
  // Laced to the poles.
  const cord: Ink = { ...s.of('sack', 1.2, TEX.FABRIC), to: f };
  for (let i = 0; i < at.length; i += 2) {
    const [x, y] = at[i];
    const k = Math.min(a / Math.max(1e-3, Math.abs(x)), b / Math.max(1e-3, Math.abs(y)));
    rod(cord, [x * 0.96, y * 0.96, 0.055], [x * k, y * k, 0.09], 0.009, 3);
  }
  if (told) {
    // Hunters after a great beast: strokes of soot.
    const soot: Ink = { ...s.of('soot', 1.3, TEX.WALL), to: f };
    const u = Math.min(a, b);
    flat(
      soot,
      [
        [-0.1 * u, 0.02 * u],
        [0.3 * u, -0.04 * u],
        [0.52 * u, 0.1 * u],
        [0.4 * u, 0.26 * u],
        [0.05 * u, 0.24 * u],
      ],
      0.056,
    );
    for (const x of [0, 0.12, 0.32, 0.42]) {
      strip(soot, [x * u - 0.02 * u, -0.22 * u], [x * u + 0.02 * u, 0.06 * u], 0.056);
    }
    for (const x of [-0.62, -0.4, -0.24]) {
      strip(soot, [x * u, -0.2 * u], [x * u + 0.045 * u, 0.1 * u], 0.056);
      strip(soot, [x * u - 0.02 * u, 0.02 * u], [x * u + 0.2 * u, 0.045 * u], 0.0565);
    }
  }
};

/** A hide that tells of a hunt; where the hunt is planned, its map in light. */
export const painted = (s: Stuff, to: (p: Vec3) => Vec3, w: number, at: Vec3) => {
  if (within(RADIO, [at[0], at[2]]) || w > 3) {
    chart(s, to, w, at);
    return;
  }
  stretched(s, flipped(to), w / 2, Math.min(0.72, w * 0.36), at[0]);
};

/** An open disc over two crossed spears, on a hide. */
export const arms = (s: Stuff, to: (p: Vec3) => Vec3, w: number) => {
  const f = flipped(to);
  const a = Math.min(0.8, w / 2);
  for (const e of [-1, 1]) {
    const tip: Vec3 = [e * a, 0.6, 0.06];
    rod({ ...s.of('wood', 0.95), to: f }, [-e * a, -0.78, 0.06], tip, 0.022, 5);
    blade(
      forged(s, 1.4, f),
      [tip, [e * a * 1.09, 0.76, 0.06], [e * a * 1.25, 1, 0.06]],
      [0.03, 0.075, 0],
      0.02,
      [0, 0, 1],
    );
  }
  disc(s, ([x, y, z]) => f([x, y, z + 0.07]), 0.46);
};

/** Skulls on forged plates, a cable to each. */
export const antlers = (s: Stuff, to: (p: Vec3) => Vec3, w: number) => {
  const f = flipped(to);
  const n = Math.max(1, Math.round(w / 1.1));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / n;
    plate(
      s,
      f,
      shield(0.16, -0.36, 0.3, 0.26, 0.08).map(([a, b]): Pt => [x + a, b]),
      { deep: 0.05, cut: 0.03, light: 1.1 },
    );
    line(
      s,
      f,
      [
        [x - 0.12, -0.33],
        [x + 0.12, -0.33],
      ],
      0.02,
      0.025,
    );
    cable(s, f([x + 0.04, 0.2, 0.05]), f([x + 0.5, 0.36, 0.02]), 0.1, 0.018, 3);
    skull(s, ([a, b, c]) => f([x + a, b + 0.05, c + 0.05]), 0.62);
  }
};
