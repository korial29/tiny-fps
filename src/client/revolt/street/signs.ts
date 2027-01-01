// What rules the traffic no more: lights on their poles, road signs knocked askew.
import type { Vec3 } from '../../mesh';
import { ring, roundBox, swept } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, rod } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, paint, pose } from '../kit';
import type { Rgb, Site } from '../kit';
import { worn } from '../shops/front';
import type { SIGNALS, SIGNS } from '../../../shared/revolt/street';

export const signal = (s: Site, [x, z, yaw, on]: (typeof SIGNALS)[number]) => {
  const k = paint(s.out, worn([0.07, 0.07, 0.065], 3), LACQUER);
  swept(
    k,
    ring(x, z, 0.06, 10),
    [
      [0.08, 0],
      [0.08, 0.1],
      [0, 0.16],
      [-0.005, 3.3],
    ],
    true,
  );
  const at = pose([x, 0, z], yaw);
  const f = (i: Ink): Ink => ({ ...i, to: at });
  swept(
    f(k),
    roundBox(-0.16, 0.16, -0.24, 0.02, 0.07, 3),
    [
      [-0.05, 2.35],
      [0, 2.4],
      [0, 3.35],
      [-0.05, 3.4],
    ],
    true,
  );
  const hues: readonly Rgb[] = [
    [2.2, 0.1, 0.05],
    [2, 0.95, 0.08],
    [0.1, 1.8, 0.5],
  ];
  hues.forEach((c, i) => {
    const y = 3.2 - i * 0.3;
    const lit = on === i;
    const face = Array.from({ length: 14 }, (_, j): Vec3 => [
      0.1 * Math.cos((j * Math.PI) / 7),
      y + 0.1 * Math.sin((j * Math.PI) / 7),
      -0.245,
    ]);
    facet(
      f(
        paint(
          s.out,
          lit ? c : [c[0] * 0.05 + 0.01, c[1] * 0.05 + 0.01, c[2] * 0.05 + 0.01],
          lit ? LIGHT : LACQUER,
        ),
      ),
      face,
      [0, y, 0],
    );
    // Its hood.
    for (const flip of [true, false]) {
      sheet(
        f(k),
        8,
        1,
        (a, b) => {
          const t = Math.PI * (-0.12 + (1.24 * a) / 8);
          return [0.125 * Math.cos(t), y + 0.125 * Math.sin(t), -0.24 - (b ? 0.16 : 0)];
        },
        { flip },
      );
    }
  });
};

/** A sign's face: its outline, then its drawing on it, in flat colours. */
export const sign = (s: Site, [x, z, yaw, kind, lean]: (typeof SIGNS)[number]) => {
  const at = pose([x, 0, z], yaw, lean);
  const f = (rgb: Rgb, layer?: number): Ink => ({ ...paint(s.out, rgb, layer), to: at });
  const steel = f([0.22, 0.22, 0.23], CHROME);
  rod(steel, [0, 0, 0], [0, 2.75, 0], 0.035, 8);
  const round = (r: number, o: number, n = 24, turn = 0): Vec3[] =>
    Array.from({ length: n }, (_, i) => {
      const a = turn + (2 * Math.PI * i) / n;
      return [r * Math.sin(a), 2.4 + r * Math.cos(a), o];
    });
  const plate = (rgb: Rgb, pts: Vec3[]) => facet(f(rgb, LACQUER), pts, [0, 2.4, 0]);
  const red: Rgb = [0.45, 0.03, 0.025];
  const white: Rgb = [0.55, 0.55, 0.52];
  const n = kind === 'stop' ? 8 : kind === 'kids' ? 4 : 24;
  const turn = kind === 'stop' ? Math.PI / 8 : 0;
  facet(
    steel,
    round(0.33, -0.03, n, turn).map(([a, b]): Vec3 => [a, b, -0.03]),
    [0, 2.4, -1],
  );
  plate(
    kind === 'way' ? [0.03, 0.1, 0.4] : kind === 'kids' ? [0.6, 0.4, 0.03] : red,
    round(0.33, -0.045, n, turn),
  );
  if (kind === 'stop') {
    plate(white, round(0.3, -0.047, 8, turn));
    plate(red, round(0.27, -0.049, 8, turn));
    plate(white, [
      [-0.19, 2.36, -0.051],
      [0.19, 2.36, -0.051],
      [0.19, 2.44, -0.051],
      [-0.19, 2.44, -0.051],
    ]);
  } else if (kind === 'no') {
    plate(white, round(0.25, -0.047));
    plate(red, [
      [-0.2, 2.24, -0.049],
      [-0.16, 2.2, -0.049],
      [0.2, 2.56, -0.049],
      [0.16, 2.6, -0.049],
    ]);
  } else if (kind === 'way') {
    plate(white, [
      [-0.045, 2.16, -0.047],
      [0.045, 2.16, -0.047],
      [0.045, 2.46, -0.047],
      [-0.045, 2.46, -0.047],
    ]);
    plate(white, [
      [-0.16, 2.42, -0.048],
      [0.16, 2.42, -0.048],
      [0, 2.66, -0.048],
    ]);
  } else {
    for (const [a, h] of [
      [-0.08, 1],
      [0.1, 0.8],
    ]) {
      const b = 2.26;
      plate(
        [0.02, 0.02, 0.02],
        Array.from({ length: 10 }, (_, i): Vec3 => [
          a + 0.035 * Math.cos((i * Math.PI) / 5),
          b + 0.27 * h + 0.035 * Math.sin((i * Math.PI) / 5),
          -0.048,
        ]),
      );
      plate(
        [0.02, 0.02, 0.02],
        [
          [a - 0.03, b + 0.1 * h, -0.048],
          [a + 0.03, b + 0.1 * h, -0.048],
          [a + 0.035, b + 0.23 * h, -0.048],
          [a - 0.035, b + 0.23 * h, -0.048],
        ],
      );
      plate(
        [0.02, 0.02, 0.02],
        [
          [a - 0.07, b - 0.03, -0.048],
          [a - 0.045, b - 0.04, -0.048],
          [a + 0.01, b + 0.12 * h, -0.048],
          [a - 0.03, b + 0.12 * h, -0.048],
        ],
      );
      plate(
        [0.02, 0.02, 0.02],
        [
          [a + 0.05, b - 0.04, -0.048],
          [a + 0.08, b - 0.03, -0.048],
          [a + 0.03, b + 0.12 * h, -0.048],
          [a - 0.01, b + 0.12 * h, -0.048],
        ],
      );
    }
  }
};
