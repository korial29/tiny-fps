// A forest seed's clearings and paths, red's (the user, 2026-12-17): the plaza round the pyramid
// across the centre line, a clearing off it and a deeper one, two paths from the sand (one to the
// clearing, one straight to the plaza) and links between them, so that a fight has several ways
// round it; and the bots' two routes through them. Since 2026-12-18 (the user: recentre the flags,
// play in the forest) a home clearing past the first one holds the flag and the spawns, joined to
// the first clearing by a link and to the sand by a path; the routes start at its flag.
// No DOM, no Node API.
import { MID } from '../../../beach/constants';
import { CELL, NODE } from '../../../beach/ground';
import type { Draw } from '../../random';
import type { P2 } from '../types';
import { CLEAR_A, CLEAR_B, HOME, LAST_Z, MOUTH_X, PATH_W, PLAZA, SHORE_X } from './data';
import type { Layout, Quad } from './types';

/** The layout drawn round a pyramid of half side `half`; none when its clearings do not fit. */
export const layout = (d: Draw, half: number): Layout | undefined => {
  const w = d.step(PATH_W, 0.5) / 2;
  const [px0, ph] = [d.step(PLAZA.x0), d.step(PLAZA.half)];
  const plaza: Quad = [px0, MID - ph, PLAZA.x1, MID + ph];
  const [ax0, aw, az0, ah] = [
    d.step(CLEAR_A.x0),
    d.step(CLEAR_A.w),
    MID + ph + d.step(CLEAR_A.gap),
    d.step(CLEAR_A.h),
  ];
  const a: Quad = [ax0, az0, ax0 + aw, az0 + ah];
  const [bx0, bw, bz0, bh] = [
    d.step(CLEAR_B.x0),
    d.step(CLEAR_B.w),
    az0 + d.step(CLEAR_B.dz),
    d.step(CLEAR_B.h),
  ];
  const b: Quad = [bx0, bz0, bx0 + bw, bz0 + bh];
  const [hx0, hw, hz0, hh] = [
    d.step(HOME.x0),
    d.step(HOME.w),
    a[3] + d.step(HOME.gap),
    d.step(HOME.h),
  ];
  const home: Quad = [hx0, hz0, hx0 + hw, hz0 + hh];
  // The two clearings apart along x, both short of the camp's forest; the link between them along
  // their common z; the straight path to the plaza clear of the pyramid's side.
  const [zo0, zo1] = [Math.max(az0, bz0) + w + 1, Math.min(a[3], b[3]) - w - 1];
  const [z20, z21] = [MID + half + 5 + w, MID + ph - w - 1];
  // The home's link down to the first clearing, and the first clearing's down to the plaza, each
  // where both its ends are along x (2026-12-18: a first clearing west of the plaza's edge drew its
  // link outside both).
  const [lh0, lh1] = [Math.max(ax0, hx0) + w + 1, Math.min(a[2], home[2]) - w - 1];
  const [lx0, lx1] = [Math.max(ax0, px0) + w + 1, Math.min(a[2], PLAZA.x1) - w - 1];
  if (
    a[3] > LAST_Z ||
    b[3] > LAST_Z ||
    home[3] > HOME.last ||
    home[2] > bx0 - 4 ||
    bx0 < a[2] + 4 ||
    zo1 < zo0 ||
    z21 < z20 ||
    lh1 < lh0 ||
    lx1 < lx0
  ) {
    return undefined;
  }
  // The routes' points where the packs lie on the relief's nodes: the ground there is the same as
  // at their mirror twins' (field.ts lanes()).
  const node = (v: number, base = 0) => base + CELL * Math.round((v - base) / CELL);
  const zeA = node(d.step([az0 + w + 1, a[3] - w - 1]), NODE);
  const ze2 = node(d.step([z20, z21]), NODE);
  const zl = d.step([zo0, zo1]);
  // The link from the first clearing down to the plaza, where both are; the deeper one's to the plaza's east end.
  const lx = node(d.step([lx0, lx1]));
  const bx = Math.min(bx0 + w + 1, PLAZA.x1 - w - 1);
  const lh = node(d.step([lh0, lh1]));
  // The flag in the home's middle, the spawns' two rows behind it; its path to the sand off the
  // home's west side, short of the spawns' second row.
  const flag: P2 = [Math.round(hx0 + hw / 2), Math.round(hz0 + hh / 2 - 2)];
  const zh = node(d.step([hz0 + w + 1, flag[1] + 2]), NODE);
  // Where the runs leave the flag: before it, toward the centre line.
  const off: P2 = [flag[0], flag[1] - 3.5];
  const paths: Quad[] = [
    [MOUTH_X, zeA - w, ax0 + 1, zeA + w],
    [MOUTH_X, ze2 - w, px0 + 1, ze2 + w],
    [lx - w, MID + ph - 1, lx + w, az0 + 1],
    [a[2] - 1, zl - w, bx0 + 1, zl + w],
    [bx - w, MID + ph - 1, bx + w, bz0 + 1],
    [lh - w, a[3] - 1, lh + w, hz0 + 1],
    [MOUTH_X, zh - w, hx0 + 1, zh + w],
  ];
  // Every route starts on the flag and ends on the other one (2026-12-18: routes that stopped short
  // of the moved flags, the sand's at the old camp front, left the bots no way to a capture).
  // The sand's lanes leave the home by its path to the beach (field.ts lanes()).
  const out: P2[] = [flag, off, [hx0 + 2, zh], [MOUTH_X, zh]];
  const lanes: P2[][] = [
    // Through the trees: from the flag down the home's link into the first clearing, down its
    // link into the plaza, to the pyramid's foot.
    [flag, off, [lh, hz0 + 2], [lh, zeA], [lx, zeA], [lx, MID + ph - 3], [px0 + 2.5, MID]],
    // By the sand: out of the home along its path, down the strand under the first palms, in along
    // the straight path, across the plaza's corner to the pyramid's foot.
    [...out.slice(0, 3), [SHORE_X, zh], [SHORE_X, ze2], [node(px0 + 3), ze2], [px0 + 2.5, MID]],
  ];
  return {
    plaza,
    clearings: [a, b],
    paths,
    lanes,
    out,
    home,
    flag,
    packs: [
      [lx, zeA],
      [node(px0 + 3), ze2],
    ],
  };
};
