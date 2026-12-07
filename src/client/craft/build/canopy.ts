import { COCKPIT } from '../../../shared/ship/constants';
import { glow } from '../../flag/flag';
import { STRIDE, mix, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { LINK, P, TUBE, panel, rod } from '../../rover/mesh';
import { grips } from '../../rover/draw';
import {
  DARK,
  FRAME,
  GLASS,
  GREY,
  GUNMETAL,
  HULL,
  LINE,
  PALE,
  PANE,
  TEAM,
  WHITE,
} from '../constants';
import { across, arch, mean, sill, skin, slab } from '../parts';
import type { Build, Frame } from './types';

/** Builds the canopy's glass: the raked windscreen, a pane each side, the side windows and the roof. */
export const canopy = ({ o, lod }: Build): Frame => {
  const { SCREEN } = HULL;
  const open = lod > 0;
  // The canopy: a raked windscreen, a pane each side of it, a window each side and the roof, in a
  // frame of struts; behind it the spine runs down to the hull's back.
  const [front, rear] = [arch(0), arch(1)];
  const foot = [sill(SCREEN, -1), sill(SCREEN, 1)];
  const glass = open ? PANE : GLASS;
  const pane = (ps: Vec3[]) => {
    const from = o.length;
    panel(o, ps, glass, sub(mean(ps), P(0, 0.4, -0.3)));
    if (open) {
      // The smoke's layer has its opacity where a colour has its green.
      for (let i = from; i < o.length; i += STRIDE) {
        o[i + 8] = -3;
      }
    }
  };
  pane([foot[0], foot[1], front[2], front[1]]);
  pane([front[1], front[2], rear[2], rear[1]]);
  for (const s of [0, 1]) {
    const [l, u] = s ? [3, 2] : [0, 1];
    pane([foot[s], front[u], front[l]]);
    pane([front[l], front[u], rear[u], rear[l]]);
  }
  return { front, rear, foot };
};

/** Builds the frame of struts round the canopy's glass. */
export const struts = ({ o, lod }: Build, { front, rear, foot }: Frame) => {
  const tube = lod > 1 ? TUBE : LINK;
  const strut = (a: Vec3, b: Vec3, r = 0.035) => rod(o, tube, a, b, r, FRAME);
  strut(foot[0], foot[1]);
  strut(front[1], front[2]);
  strut(rear[1], rear[2], 0.045);
  for (const s of [0, 1]) {
    const [l, u] = s ? [3, 2] : [0, 1];
    strut(foot[s], front[u]);
    strut(front[l], front[u], 0.04);
    strut(rear[l], rear[u], 0.045);
    strut(front[u], rear[u]);
    strut(foot[s], front[l], 0.03);
    strut(front[l], rear[l], 0.03);
  }
};

/** Builds the cockpit: its dark tub, the seat's back and, near by, the panel and the yoke. */
export const cockpit = (c: Build, { rear, foot }: Frame) => {
  const { o, lod } = c;
  const { SCREEN, ARCH } = HULL;
  // The cockpit: a dark tub, the seat's back and its headrest, the panel under the windscreen.
  const y = COCKPIT[1] - 0.03;
  const half = 0.5;
  const tub = [
    P(-half, y, SCREEN - 0.5),
    P(half, y, SCREEN - 0.5),
    P(half, y, ARCH[1]),
    P(-half, y, ARCH[1]),
  ];
  panel(o, tub, DARK, [0, 1, 0]);
  for (const s of [0, 1]) {
    const x = s ? 1 : -1;
    panel(o, [sill(SCREEN, x), sill(ARCH[1], x), tub[s ? 2 : 3], tub[s]], DARK, [-x, 0, 0]);
  }
  panel(o, [foot[0], foot[1], tub[1], tub[0]], DARK, [0, 0.5, 1]);
  panel(o, [rear[0], rear[3], tub[2], tub[3]], DARK, [0, 0, -1]);
  panel(o, rear, FRAME, [0, 0, -1]);
  const back = COCKPIT[2] - 0.4;
  slab(
    o,
    [
      P(-0.24, y + 0.85, back),
      P(-0.24, y + 0.85, back - 0.1),
      P(-0.24, y, back - 0.02),
      P(-0.24, y, back + 0.08),
    ],
    [
      P(0.24, y + 0.85, back),
      P(0.24, y + 0.85, back - 0.1),
      P(0.24, y, back - 0.02),
      P(0.24, y, back + 0.08),
    ],
    [GREY, LINE, LINE, GREY],
  );
  if (lod > 1) {
    controls(c, y, back);
  }
};

/** Builds, near by, the seat's headrest, the panel's hood with its two lit screens, and the yoke. */
const controls = ({ o }: Build, y: number, back: number) => {
  const { SCREEN } = HULL;
  slab(
    o,
    [
      P(-0.13, y + 1.0, back - 0.02),
      P(-0.13, y + 1.0, back - 0.12),
      P(-0.13, y + 0.85, back - 0.12),
      P(-0.13, y + 0.85, back - 0.02),
    ],
    [
      P(0.13, y + 1.0, back - 0.02),
      P(0.13, y + 1.0, back - 0.12),
      P(0.13, y + 0.85, back - 0.12),
      P(0.13, y + 0.85, back - 0.02),
    ],
    [LINE, LINE, LINE, LINE],
  );
  // The panel's hood and its two screens, lit; the yoke where the pilot's hands hold it.
  const hood = [
    P(-0.4, 0.56, SCREEN - 0.3),
    P(0.4, 0.56, SCREEN - 0.3),
    P(0.4, 0.2, SCREEN - 0.6),
    P(-0.4, 0.2, SCREEN - 0.6),
  ];
  panel(o, hood, FRAME, [0, 0.4, -1]);
  const from = o.length;
  for (const x of [-0.17, 0.17]) {
    panel(
      o,
      [
        P(x - 0.12, 0.5, SCREEN - 0.36),
        P(x + 0.12, 0.5, SCREEN - 0.36),
        P(x + 0.12, 0.28, SCREEN - 0.55),
        P(x - 0.12, 0.28, SCREEN - 0.55),
      ],
      [0.25, 0.8, 0.9],
      [0, 0.4, -1],
    );
  }
  glow(o, from, 1.2);
  const [l, r] = grips(0).map(g => P(COCKPIT[0] + g[0], COCKPIT[1] + g[1], COCKPIT[2] + g[2]));
  rod(o, LINK, l, r, 0.02, GUNMETAL);
  rod(o, LINK, mix(l, r, 0.5), P(0, y + 0.1, COCKPIT[2] + 0.75), 0.022, FRAME);
};

/** Builds the spine from the canopy's rear arch down to the hull's back, and the team's stripe on it; returns its back end. */
export const spine = ({ o, t }: Build, rear: Vec3[]): Vec3[] => {
  const { SPINE } = HULL;
  // The spine: from the canopy's rear arch down to the hull's back, a stripe along its top.
  const end = [
    P(-0.34, 0, SPINE),
    P(-0.1, 0.14, SPINE),
    P(0.1, 0.14, SPINE),
    P(0.34, 0, SPINE),
  ].map(p => [p[0], p[1] + across(SPINE)[1], p[2]] as Vec3);
  skin(o, rear, end, [WHITE, PALE, WHITE, undefined]);
  panel(o, end, GREY, [0, 0, 1]);
  const lift = (p: Vec3): Vec3 => [p[0] * 0.7, p[1] + 0.012, p[2]];
  panel(
    t,
    [
      mix(rear[1], end[1], 0.12),
      mix(rear[2], end[2], 0.12),
      mix(rear[2], end[2], 0.8),
      mix(rear[1], end[1], 0.8),
    ].map(lift),
    TEAM,
    [0, 1, 0],
  );
  return end;
};
