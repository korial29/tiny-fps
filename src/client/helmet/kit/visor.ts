import { SHINE } from '../../mesh';
import { GREY, LIFT, RIM, TINT, VISOR } from '../constants';
import { band, edge, onShell, sheet } from '../maths';
import type { Spot } from '../maths';
import { RIM_FOOT, RIM_IN, RIM_LIP, VISOR_ROWS } from '../data';

/** Builds the visor's tinted plate, `n` points round. */
export const visorPart = (n: number): number[] => {
  // The plate's rows from its middle out to the opening's edge.
  const scaled = (s: number): Spot[] =>
    Array.from({ length: n }, (_, i) => {
      // Scaled about the band's own middle line, which curves down at the sides.
      const [u, y] = edge(i / n, 0);
      const v = VISOR.c[0] + (u - VISOR.c[0]) * s;
      const [[m, h], [mv, hv]] = [band(u), band(v)];
      return onShell(v, mv + ((y - m) / h) * hv * s, LIFT);
    });
  return sheet(
    [
      [onShell(VISOR.c[0], VISOR.c[1], LIFT)],
      scaled(VISOR_ROWS[0]),
      scaled(VISOR_ROWS[1]),
      scaled(1),
    ],
    TINT,
    SHINE,
  );
};

/** Builds the rim round the visor, `n` points round; none at the far level. */
export const rimPart = (n: number, level: number): number[] => {
  const ring = (w: number, lift: (t: number) => number): Spot[] =>
    Array.from({ length: n }, (_, i) => {
      const [x, y] = edge(i / n, w);
      return onShell(x, y, lift(i / n));
    });
  // The rim: from the shell up to a lip round the visor, the brow standing out most, and down its
  // inner wall to the visor. Far, none.
  const [RW, RO, RB] = RIM;
  const height = (t: number) => RO + RB * Math.max(edge(t, 0)[3], 0) ** 2;
  return level > 0
    ? sheet(
        [
          ring(RW + RB * RIM_FOOT, () => 0),
          ring(RIM_LIP, height),
          ring(0, height),
          ring(RIM_IN, () => LIFT),
        ],
        GREY,
        -1,
      )
    : [];
};
