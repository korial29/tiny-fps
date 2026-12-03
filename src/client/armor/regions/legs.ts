import type { Corner } from '../types';
import { smooth } from './types';

/** The knee pad's dome: up to 5 mm out at the kneecap (8 until the knee under it got leaner, 2026-11-19: it stood out as a ball). */
export const knee = (x: number, y: number) =>
  0.005 * Math.max(0, 1 - ((Math.abs(x) - 0.1) / 0.06) ** 2 - ((y - 0.512) / 0.048) ** 2);

/**
 * The briefs (the user, 2026-11-10: round the hips under the belt, the leg's opening rising from the
 * crotch to the hip and lower behind, never between the thighs; 2026-11-12: thinner on the sides,
 * and no glitches; 2026-11-14: their sides up higher toward the hips, then a little less). One opening line for all
 * their pieces, the band on the trunk and the piece on each thigh, by the angle of the rest point
 * round the trunk (0 the front, 180 the back, either side): the pieces met at the border of the
 * trunk's skin and the legs' (0.93 m) on two lines that did not agree, and left gaps, overlaps and
 * slivers there. Their top is at `top` before and behind and climbs to `hip` over the hip between
 * the angles `rise`; the opening, lowest at the crotch, before and behind, rises between the angles
 * `at` to a strap `strap` high under that top.
 */
export const BRIEFS = {
  front: 0.85,
  back: 0.86,
  top: 0.982,
  hip: 1.02,
  strap: 0.012,
  at: [14, 66, 114, 168],
  rise: [20, 75, 105, 145],
};
/** The angle round the trunk of a rest point, degrees from the front, either side. */
export const round = (c: Corner) => (Math.abs(Math.atan2(c[0], -c[2])) * 180) / Math.PI;
export const briefsTop = (_a: number, c: Corner) => {
  const [s, [f0, f1, b1, b0]] = [round(c), BRIEFS.rise];
  return BRIEFS.top + (BRIEFS.hip - BRIEFS.top) * (s <= 90 ? smooth(f0, f1, s) : smooth(b0, b1, s));
};
/**
 * The seat (the user, 2026-11-14: one piece, rounded, no breach in the middle, then one block): behind,
 * the opening rises over the cleft in a small round arch to `top`, `r` either side of the middle,
 * where the legs' insides rose in a V and parted the seat in two points.
 */
export const SEAT = { top: 0.865, r: 0.03, fill: 0.02, w: 0.03, y: [0.9, 0.95] };
/**
 * The seat in one block (the user: no parting): the plate on each side of the cleft set off further
 * the nearer the middle, `fill` at most, `w` wide, up to the heights `y`, so that the two halves
 * meet over it; its slope turns their normals back.
 */
export const seat = (x: number, y: number, z: number) =>
  z > 0 ? SEAT.fill * Math.exp(-((x / SEAT.w) ** 2)) * (1 - smooth(SEAT.y[0], SEAT.y[1], y)) : 0;
export const opening = (a: number, c: Corner) => {
  const [s, [f0, f1, b1, b0], side] = [round(c), BRIEFS.at, briefsTop(a, c) - BRIEFS.strap];
  if (s <= 90) {
    return BRIEFS.front + (side - BRIEFS.front) * smooth(f0, f1, s);
  }
  const back = BRIEFS.back + (side - BRIEFS.back) * smooth(b0, b1, s);
  const q = Math.min(Math.abs(c[0]) / SEAT.r, 1);
  return Math.max(back, back + ((SEAT.top - back) * (1 + Math.cos(Math.PI * q))) / 2);
};
/** How far the inside of a leg is from the angle a round it: 1 there, 0 from 60 degrees off. */
export const inside = (a: number) => 1 - smooth(25, 60, Math.abs(((a + 630) % 360) - 180));

/**
 * On a thigh the opening also rises over its inside (a, round the leg, -90), above the leg's skin:
 * never between the thighs, with a curved edge where an angle limit cut it straight, a sliver of
 * plate standing by a wedge of suit at the back. Behind, the seat's arch does it (SEAT).
 */
export const legOpening = (a: number, c: Corner) =>
  round(c) > 90 ? opening(a, c) : opening(a, c) + (0.95 - opening(a, c)) * inside(a);

/**
 * The thigh plates' top (the user, 2026-11-13, on a picture of a trooper's hips: a slant from the
 * hip down to the inside of the thigh, a crescent of dark ribbed suit between it and the briefs):
 * a line of its own by the angle round the trunk, on the thighs and up the hips' sides alike, so one
 * line across the border too. Lowest at the inside of the thigh, `front` and `back`, under the
 * crotch; `hip` at the hip, where the briefs' strap climbs on over it; between the angles `at`.
 */
export const THIGH = { front: 0.775, back: 0.815, hip: 0.962, at: [20, 86, 96, 166] };
export const plates = (_a: number, c: Corner) => {
  const [s, [f0, f1, b1, b0], top] = [round(c), THIGH.at, THIGH.hip];
  return s <= 90
    ? THIGH.front + (top - THIGH.front) * smooth(f0, f1, s)
    : THIGH.back + (top - THIGH.back) * smooth(b0, b1, s);
};

/**
 * The gusset: dark cloth from under the briefs to under the thigh plates' top, where the grey suit
 * showed and, at the crotch, the stripes of the legs' insides. Its bottom is under the plates by
 * `under`, and as low all round the inside of the thigh, where no plate is.
 */
export const GUSSET = { under: 0.025, off: 0.003, tuck: 0.006 };
/**
 * The ninja's belt, a wide sash (the user, 2026-11-24, on a picture: a big cloth belt with folds; it
 * was a narrow band, knotted in front, since 2026-11-17): woven cloth in his shoulder pads' grey
 * (SASH; the user, 2026-11-24: grey as the pads, it was his team's colour for a day) wound
 * round the waist, from the hips up over the bottom of his vest, pleated by the shader (render.ts).
 * Its bottom at the front's middle, rising `rise` to the hips, then down round the back to `back`
 * over the front's; its height, and how far it stands off the skin: over the vest's plates. Its top
 * rolls in to `thin` off the skin over `lip`; the tabard and the skirt (sash.ts) hang from under its
 * bottom. Cut as the gusset is, so drawn on every map, armour or none (armor()'s `bare`).
 */
export const BELT = {
  y: 1.002,
  rise: 0.012,
  back: 0.004,
  h: 0.112,
  off: 0.02,
  lip: 0.022,
  thin: 0.003,
};
export const beltLow = (a: number) =>
  BELT.y +
  BELT.rise * smooth(0, 90, Math.abs(a)) -
  (BELT.rise - BELT.back) * smooth(90, 180, Math.abs(a));
/** The sash's bands up from its bottom, as shares of its height: its body, then its top's roll in two. */
export const BANDS = [0, 1 - BELT.lip / BELT.h, 1 - (0.35 * BELT.lip) / BELT.h, 1];
/** How far the sash stands off the skin at the height y, at the angle a: its top rolled in, a quarter round. */
export const beltOff = (a: number, y: number) => {
  const t = Math.min(Math.max((beltLow(a) + BELT.h - y) / BELT.lip, 0), 1);
  return BELT.thin + (BELT.off - BELT.thin) * Math.sqrt(t * (2 - t));
};
export const gusset = (a: number, c: Corner) => {
  const p = plates(a, c);
  return p + (THIGH.front - p) * inside(a) - GUSSET.under;
};
