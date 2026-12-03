import { dress, place, smooth } from '../../mesh';
import { LINK, P, rod } from '../../rover/mesh';
import { COPPER, DARK, ENGINE, GREY, GUNMETAL, LINE, O, PALE, SELF, TEAM } from '../constants';
import type { Build } from './types';

/** Builds the engine on side `s`: its cowl, the team's ring, the intake and spinner, the exhaust and its pipes. */
export const engine = ({ o, t, lod }: Build, s: number) => {
  const sides = [6, 8, 12][lod];
  const { X, Y, R, LIP, NOZZLE } = ENGINE;
  const len = LIP - NOZZLE;
  // The engine against the hull's flank: a wide cowl, the team's ring behind its lip, a dark
  // intake, deep, with the turbine's spinner out of its middle; behind the cowl a thinner exhaust with two dark ribs and a pipe along
  // it, and a dark nozzle.
  const lathe = (profile: [number, number][], rgb: number[], into = o, k = 1) =>
    place(into, dress(smooth(profile, sides), rgb), P(s * X, Y, NOZZLE), SELF, O, k);
  lathe(
    lod > 1
      ? [
          [R * 0.66, 0],
          [R * 0.6, 0.3],
          [R * 0.6, 2.5],
          [R, 2.9],
          [R, len - 0.45],
          [R * 0.8, len],
        ]
      : [
          [R * 0.62, 0],
          [R * 0.6, 2.5],
          [R, 2.9],
          [R, len - 0.5],
          [R * 0.8, len],
        ],
    PALE,
  );
  if (lod) {
    lathe(
      [
        [R * 0.96, len - 0.95],
        [R * 0.955, len - 0.5],
      ],
      TEAM,
      t,
      1.03,
    );
    // The turbine's spinner, well out of the intake's mouth.
    lathe(
      [
        [R * 0.4, len - 0.6],
        [R * 0.34, len - 0.05],
        [0, len + 0.6],
      ],
      GREY,
    );
  }
  lathe(
    [
      [0, len - 0.8],
      [R * 0.8, len - 0.02],
    ],
    DARK,
  );
  if (lod) {
    lathe(
      [
        [R * 0.6, 0.02],
        [0, 0.3],
      ],
      DARK,
    );
  }
  if (lod > 1) {
    for (const l of [0.9, 1.7]) {
      lathe(
        [
          [R * 0.68, l],
          [R * 0.68, l + 0.14],
        ],
        LINE,
      );
    }
    for (const [dx, r] of [
      [0.2, 0.035],
      [-0.12, 0.025],
    ]) {
      rod(
        o,
        LINK,
        P(s * (X + dx), Y + R * 0.62, NOZZLE + 0.35),
        P(s * (X + dx), Y + R * 0.62, NOZZLE + 2.75),
        r,
        dx > 0 ? COPPER : GUNMETAL,
      );
    }
  }
};
