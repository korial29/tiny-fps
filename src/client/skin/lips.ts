// The mouth of the carved face: how far the lips stand out (face() in head.ts), where they are painted (tint()),
// and how the jaw opens them. `ax` is how far across from the middle, `dy` the height over the line between them.
import { clamp } from '../../shared/maths/clamp';
import { bell } from '../shape/bell';
import { ease } from '../shape/ease';
import { MOUTH_X } from '../face/features';
import {
  CREASE,
  GAPE,
  GAPE_DEEP,
  LIP_ACROSS,
  LIP_EDGE,
  LIP_ROWS,
  LIP_TAPER,
  LOWER_LIP,
  UPPER_LIP,
} from './data/lips';
import type { Traits } from './traits';

/** 1 at the mouth's middle, rounding to 0 at its corners: the outline of an open mouth. */
export const gape = (ax: number) => Math.max(1 - (ax / MOUTH_X) ** GAPE[0], 0) ** GAPE[1];

/** How far the lips stand out of the face. */
export const swell = (ax: number, dy: number, T: Traits) => {
  const tall = LIP_TAPER + (1 - LIP_TAPER) * gape(ax);
  const across = Math.exp(-((ax / LIP_ACROSS[0]) ** LIP_ACROSS[1]));
  const lip = ({ at, up, down }: typeof UPPER_LIP) => {
    const d = dy / tall - at;
    return bell(d, d > 0 ? up : down);
  };
  return (
    across * (T.lips[0] * lip(UPPER_LIP) + T.lips[1] * lip(LOWER_LIP)) -
    CREASE[0] * Math.min(1.6 * gape(ax), 1) * bell(dy, CREASE[1])
  );
};

/**
 * How much of the lips' colour is at a point, 0 to 1, soft at their border: a bow on the upper one (two peaks, a dip
 * between them, a long taper to the corner), the lower one full across its middle, then quickly to the corner (the user, 2026-11-12).
 */
export const lipPaint = (ax: number, dy: number, T: Traits) => {
  const u = Math.max(1 - (ax / MOUTH_X) ** 2, 0);
  const tall =
    dy > 0
      ? T.lipPaint[0] * (1 - 0.3 * bell(ax, 0.0034) + 0.1 * bell(ax - 0.0068, 0.004)) * u ** 0.6
      : T.lipPaint[1] * Math.max(1 - (ax / MOUTH_X) ** 3, 0) ** 0.6 * u ** 0.2;
  return clamp((tall - Math.abs(dy)) / LIP_EDGE);
};

/** How far a row of the close head over the line goes down onto the upper lip, and not past the mouth's corners. */
export const lipRow = (ax: number, dy: number) =>
  dy < 0.001 ? 0 : -LIP_ROWS[0] * bell(dy - LIP_ROWS[1], LIP_ROWS[2]) * Math.min(1.5 * gape(ax), 1);

/**
 * How much of the jaw's turn the skin takes at a point under the line: the lower lip whole at its middle and less to the
 * corners, so the open mouth is round and not a slot; all of it down on the chin.
 */
export const onJaw = (ax: number, dy: number) => {
  const deep = -dy - 0.0003;
  if (deep <= 0) {
    return 0;
  }
  const k = gape(ax);
  // Past the corner, the cheek: the further out, the lower it starts.
  const full = Math.max(
    GAPE_DEEP,
    0.25 * (ax - 0.014) + 0.45 * (ax - MOUTH_X) + 0.5 * (ax - 0.019),
  );
  return clamp(deep / 0.0003) * (k + (1 - k) * ease(clamp(deep / full)));
};
