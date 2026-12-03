import type { Vec3 } from '../../mesh';
import { LINK, P, panel, rod } from '../../rover/mesh';
import { DARK, GREY, GUNMETAL, HULL, LINE, TEAM, WHITE } from '../constants';
import { across, ring, skin } from '../parts';
import type { Build } from './types';

/** Builds the hull's skin from the tail to the tip, its end caps and the sensor's probe. */
export const hull = ({ o, lod }: Build) => {
  const { TIP, SENSOR, SCREEN, ARCH, TAIL } = HULL;
  const open = lod > 0;
  const HULL_COLS = [WHITE, WHITE, WHITE, GREY, DARK, GREY, WHITE, WHITE];
  // The hull, from the tail to the tip: white on top and the sides, grey chines, a dark keel; open
  // over the cockpit; a groove across the nose at each of its panels' joints near by; the sensor's
  // dark tip.
  const cuts =
    lod > 1
      ? [TAIL, -5.2, -3.2, -3.16, ARCH[1], SCREEN, 3.3, 3.34, 5.2, 5.24, SENSOR, TIP]
      : [TAIL, -5.2, ARCH[1], SCREEN, SENSOR, TIP];
  cuts.slice(1).forEach((b, k) => {
    const a = cuts[k];
    const cols =
      a >= SENSOR
        ? [GUNMETAL]
        : b - a < 0.1
          ? [LINE]
          : open && a == ARCH[1]
            ? [undefined, ...HULL_COLS.slice(1)]
            : HULL_COLS;
    skin(o, ring(a), ring(b), cols);
  });
  panel(o, ring(TAIL), DARK, [0, 0, 1]);
  panel(o, ring(TAIL).slice(4), DARK, [0, 0, 1]);
  panel(
    o,
    [0, 1, 2, 7].map(i => ring(TAIL)[i]),
    DARK,
    [0, 0, 1],
  );
  panel(
    o,
    [2, 3, 6, 7].map(i => ring(TAIL)[i]),
    DARK,
    [0, 0, 1],
  );
  const tip = ring(TIP);
  panel(o, [tip[0], tip[1], tip[2], tip[7]], DARK, [0, 0, -1]);
  panel(o, [tip[2], tip[3], tip[6], tip[7]], DARK, [0, 0, -1]);
  panel(o, [tip[3], tip[4], tip[5], tip[6]], DARK, [0, 0, -1]);
  if (lod) {
    // The sensor's probe.
    rod(o, LINK, P(0, -0.16, TIP - 0.1), P(0, -0.16, TIP + 0.4), 0.025, GUNMETAL);
  }
};

/** Builds the team's band round the nose and its stripe along the top. */
export const noseMarks = ({ t }: Build) => {
  const { SENSOR } = HULL;
  // The team's band round the nose behind the sensor, and its stripe along the top.
  skin(
    t,
    ring(SENSOR - 0.55).map(p => [p[0] * 1.02, p[1] * 1.02 + 0.004, p[2]] as Vec3),
    ring(SENSOR - 0.2).map(p => [p[0] * 1.02, p[1] * 1.02 + 0.003, p[2]] as Vec3),
    [TEAM, TEAM, TEAM, undefined, undefined, undefined, TEAM, TEAM],
  );
  const stripe = (a: number, w: number): Vec3 => P(w, across(a)[1] + 0.012, a);
  panel(
    t,
    [stripe(2.1, -0.16), stripe(2.1, 0.16), stripe(4.9, 0.09), stripe(4.9, -0.09)],
    TEAM,
    [0, 1, 0],
  );
};
