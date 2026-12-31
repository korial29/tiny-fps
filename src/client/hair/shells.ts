import { HAIR_ROOT, HAIR_SPAN } from '../mesh';
import { HAIRLINE_F, TOP } from '../skin/head';
import { clamp, curve, ease } from './maths';
import { bell } from '../shape/bell';
import { MEN } from './men/shells';
import {
  BOB_FROM,
  BOB_FULL,
  BOB_HEM,
  BOB_OFF,
  BOB_TO,
  BRAID_FULL,
  BUN_FULL,
  FRINGE_OUT,
  LINE_SHORT,
  PONYTAIL_FULL,
  PULLED_OFF,
  PULLED_SHARP,
  RIDGE_RUN,
  RIDGE_WAVE,
  STRAND_SPAN,
  SWEEP,
  SWEEP_AT,
  SWEEP_W,
  TEMPLE_AT,
  TEMPLE_LOCK,
  TEMPLE_W,
  UNDERCUT_FROM,
  UNDERCUT_FULL,
  UNDERCUT_GROW,
  UNDERCUT_LEFT,
  UNDERCUT_OFF,
  UNDERCUT_RIGHT,
  UNDERCUT_ROOT,
  UNDERCUT_SIDE,
  UNDERCUT_TO,
} from './data';

/** Her hairline by the angle from the front, 0 to pi (skin.ts tints her scalp from it): a pulled style ends 2 mm short of it, on the hair. */
const LINE = HAIRLINE_F.map(([a, y]) => [a, y + LINE_SHORT]);

/** A style's shell: where it ends at the signed angle `a` (+ toward her right), and how far off the skull it stands `t` of the way down (0 the crown). */
export interface Shell {
  low: (a: number) => number;
  off: (a: number, t: number) => number;
  /** How loose its ends are at the angle a, 0 pulled to 1: cut in tips lock by lock, they fray and move. */
  loose?: (a: number) => number;
  /** How far its tips are cut and how deep its locks, over the woman's. */
  tip?: number;
  relief?: number;
  /** Its own locks over the shell, for the woman's (ridgeAt()). */
  ridge?: (a: number, t: number) => number;
  /** How dark the close hair's underlayer is (UNDER_DARK). */
  under?: number;
  /** How far under the crown its first row lies (TOP_IN): less, a rounder top. */
  crown?: number;
  /** How much lighter, to match the scalp painted under it. */
  light?: number;
  /** How far down the hair's band (HAIR_SPAN) all of it lies, 0 to 1: near the root, its shine is faint. */
  matte?: number;
  /** Close, solid locks over its underlayer in place of the cards (cardsOf()). */
  locks?: () => Float32Array;
}
/** Hair drawn back: full over the top, down to almost nothing at the hairline, where it leaves the skin. */
/** `fringe` gives how far under the hairline a lock comes down over the forehead at the angle a. */
const pulled = (off: number, fringe: (a: number) => number = () => 0): Shell => ({
  low: a => curve(LINE, Math.abs(a)) - fringe(a),
  off: (a, t) => PULLED_OFF + off * (1 - t ** PULLED_SHARP) + FRINGE_OUT * fringe(a) * t,
});
/** How many locks run down a shell, half round the head. */
export const LOCKS = 7;
export const SHELLS: Shell[] = [
  // The ponytail: a lock swept across the forehead to her right.
  pulled(PONYTAIL_FULL, a => SWEEP * bell(a - SWEEP_AT, SWEEP_W)),
  // The bob: a fringe over the forehead, the sides and the back down to the jaw, fuller toward its ends.
  {
    low: a => curve(BOB_HEM, Math.abs(a)),
    loose: () => 1,
    off: (a, t) => BOB_OFF + BOB_FULL * t * ease(BOB_FROM, BOB_TO, Math.abs(a)),
  },
  pulled(BUN_FULL),
  // The braid: parted in the middle, a lock down each temple.
  pulled(BRAID_FULL, a => TEMPLE_LOCK * bell(Math.abs(a) - TEMPLE_AT, TEMPLE_W)),
  // A shaved left side (the scalp's short hair alone) under a top swept to her right, where it falls to the cheekbone.
  {
    low: a => (a < 0 ? curve(UNDERCUT_LEFT, -a) : curve(UNDERCUT_RIGHT, a)),
    loose: a => +(a > UNDERCUT_SIDE),
    off: (a, t) =>
      UNDERCUT_OFF +
      UNDERCUT_FULL * ease(UNDERCUT_FROM, UNDERCUT_TO, a) * (UNDERCUT_ROOT + UNDERCUT_GROW * t),
  },
  // The man's, after hers (CUT).
  ...MEN,
];
/** The lock's ridge at the angle `a`, `t` of the way down `style`: 1 on its crest, 0 in the groove. */
export const ridgeAt = (style: number, a: number, t: number) =>
  SHELLS[style].ridge?.(a, t) ??
  Math.abs(Math.sin(a * LOCKS + RIDGE_WAVE * Math.sin(t * RIDGE_RUN + style)));
/** The layer of the hair of `style` at the height `y`: how far along its strands (HAIR_ROOT). */
export const layerAt = (style: number, y: number) =>
  HAIR_ROOT - HAIR_SPAN * (SHELLS[style].matte ?? clamp((TOP - y) / STRAND_SPAN));
/** How loose the ends of `style` are at the angle `a` (Shell.loose). */
export const looseAt = (style: number, a: number) => SHELLS[style].loose?.(a) ?? 0;
