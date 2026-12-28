// The fort's lorries: a round-nosed cab, a flatbed under a hooped canvas tilt, six wheels.
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { arc, barrel, block, patch, ring, roundBox, swept, tube } from '../../shape/rounded';
import type { Rim } from '../../shape/rounded';
import { rod } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import type { Stuff } from '../stuff';
import type { Piece } from './piece';

/** An ink whose pieces are swept along z instead of up: [x, up, z] of the piece's from its [x, z, height]. */
const across = (k: Ink): Ink => ({ ...k, to: ([x, y, z]: Vec3) => k.to!([x, z, y]) });

/** A pane with round corners on a face of the cab, set along `u` and up from `o`. */
const pane = (k: Ink, o: Vec3, u: Vec3, n: Vec3, w: number, h: number) => {
  const plan = roundBox(-w / 2, w / 2, 0, h, 0.09, 2).slice(0, -1);
  const v = ([a, b]: Rim) =>
    [[o[0] + u[0] * a, o[1] + b, o[2] + u[2] * a] as Vec3, n, a, b] as const;
  for (let i = 1; i + 1 < plan.length; i += 2) {
    patch(k, [v(plan[0]), v(plan[i]), v(plan[i + 1]), v(plan[Math.min(i + 2, plan.length - 1)])]);
  }
};

const wheel = (k: Ink, hub: Ink, x: number, r: number, z: number, e: number) => {
  // From its inner face out: the tread's shoulders round.
  const [a, b] = [z - 0.3 * e, z];
  const turned = (q: Ink): Ink =>
    across(e > 0 ? q : { ...q, to: ([p, y, d]: Vec3) => q.to!([p, y, -d]) });
  const [lo, hi] = [Math.min(a * e, b * e), Math.max(a * e, b * e)];
  swept(turned(k), ring(x, r, r - 0.05, 12), [
    [-0.12, lo],
    [0.03, lo + 0.03],
    [0.05, lo + 0.1],
    [0.05, hi - 0.1],
    [0.02, hi - 0.03],
    [-0.12, hi],
  ]);
  swept(
    turned(hub),
    ring(x, r, 0.3, 10),
    [
      [0, hi - 0.03],
      [-0.12, hi - 0.06],
      [-0.2, hi - 0.01],
      [-0.24, hi],
    ],
    true,
  );
};

export const truck = (_: number[], s: Stuff, { l, w, h, to }: Piece) => {
  const [paint, dark, sheet, steel, glass] = [
    s.of('olive', 1, TEX.PAINT, to),
    s.of('soot', 1, TEX.PAINT, to),
    s.of('olive', 1.25, TEX.PAINT, to),
    s.of('iron', 1, TEX.STEEL, to),
    s.of('soot', 1.6, TEX.GLASS, to),
  ];
  const [a, b] = [-l / 2, w / 2];
  const cab = a + 0.3 * l;
  const r = 0.46;
  block(dark, [a + 0.15, 0.45, -b + 0.35], [-a - 0.1, 0.82, b - 0.35], 0.05);
  // The bonnet, its nose round; the cab; the bumper.
  block(paint, [a + 0.06, 0.55, -b + 0.24], [a + 1, 1.34, b - 0.24], 0.24, 0.16, 3);
  block(paint, [a + 0.6, 0.6, -b + 0.08], [cab, h - 0.14, b - 0.08], 0.2, 0.2, 3);
  block(dark, [a, 0.48, -b + 0.05], [a + 0.16, 0.74, b - 0.05], 0.07);
  // Windscreen, side windows, grille, headlamps out.
  pane(glass, [a + 0.594, 1.46, 0], [0, 0, 1], [-1, 0, 0], w - 0.62, h - 1.94);
  for (let i = -2; i <= 2; i++) {
    tube(
      dark,
      [
        [a + 0.05, 0.86, i * 0.12],
        [a + 0.05, 1.18, i * 0.12],
      ],
      0.025,
      4,
    );
  }
  for (const e of [-1, 1]) {
    pane(
      glass,
      [(a + 0.8 + cab) / 2, 1.44, e * (b - 0.074)],
      [1, 0, 0],
      [0, 0, e],
      cab - a - 1.05,
      h - 1.94,
    );
    rod(steel, [a + 0.16, 1, e * (b - 0.38)], [a + 0.02, 1, e * (b - 0.38)], 0.13, 10);
    for (const x of [a + 0.75, -a - 1.75, -a - 0.7]) {
      wheel(dark, steel, x, r, e * (b - 0.02), e);
    }
    // A mudguard round each front wheel.
    const guard = arc(a + 0.75, r, r + 0.1, 0.15, Math.PI - 0.15, 7);
    guard.slice(1).forEach((q, i) => {
      const p = guard[i];
      const v = (g: Rim, z: number) =>
        [[g[0], g[1], z] as Vec3, [g[2], g[3], 0] as Vec3, g[0], z] as const;
      const [z0, z1] = [e * (b - 0.36), e * b];
      patch(paint, [v(p, z0), v(q, z0), v(q, z1), v(p, z1)]);
    });
    tube(
      paint,
      guard.map(([x, y]): Vec3 => [x, y, e * (b - 0.01)]),
      0.03,
      4,
    );
  }
  // The bed, its tilt over hoops.
  block(paint, [cab + 0.08, 0.82, -b], [-a, 1.34, b], 0.08, 0.05);
  const roof = h - 1.32;
  const rect = { x0: cab + 0.16, x1: -a - 0.05, z0: -b + 0.05, z1: b - 0.05 };
  const straight = roof * 0.42;
  const flank = roundBox(rect.x0, rect.x1, rect.z0, rect.z1, 0, 1);
  swept(sheet, flank, [
    [0, 1.3],
    [0, 1.32 + straight],
  ]);
  barrel(sheet, sheet, rect, 1.32 + straight, roof - straight - 0.03, 10);
  for (let i = 0; i <= 3; i++) {
    const x = rect.x0 + 0.06 + ((rect.x1 - rect.x0 - 0.12) * i) / 3;
    tube(
      sheet,
      arc(0, 0, 1, Math.PI, 0, 8).map(([c, q]): Vec3 => [
        x,
        1.32 + straight + q * (roof - straight - 0.03),
        c * rect.z1,
      ]),
      0.045,
      4,
    );
  }
};
