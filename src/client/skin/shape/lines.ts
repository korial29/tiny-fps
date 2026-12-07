import { EYE, MOUTH_X, lipLine, socket } from '../../face/features';
import { browAt, fem, hairline, bell, clamp } from '../head';
import { sex } from '../traits';

/**
 * One soft stroke from (ax0, y0) to (ax1, y1), `w` wide (a bell's width, metres): its dark
 * core, and a lighter edge beside it on the side `edge` points to (+1 the left of a → b), so it
 * reads as a crease and not a pen mark. Both taper to nothing at the ends; `wave` bends it by
 * a fraction of a millimetre along its length, so it is never ruled.
 */
const stroke = (
  ax: number,
  y: number,
  [ax0, y0, ax1, y1]: number[],
  w: number,
  edge: number,
  wave: number,
) => {
  const [dx, dy] = [ax1 - ax0, y1 - y0];
  const l2 = dx * dx + dy * dy;
  const t = ((ax - ax0) * dx + (y - y0) * dy) / l2;
  const end = clamp(4 * t * (1 - t)) ** 0.7;
  if (end <= 0) {
    return [0, 0];
  }
  // How far off the line, to its left (from a to b), bent a little along it.
  const d = ((ax - ax0) * -dy + (y - y0) * dx) / Math.sqrt(l2) + 0.0003 * Math.sin(t * 7 + wave);
  return [end * bell(d, w), end * bell(d - edge * 1.5 * w, w)];
};

/**
 * The expression lines of a face, painted into its baked shade at the head's vertex (x, y),
 * `aq` radians from the front: a factor for its colour, under 1 in a crease, a little over it on
 * the crease's lit edge. The frown lines between the brows, the folds from the nose to the
 * mouth, the crow's feet at the eyes' outer corners, the forehead's lines and the shadow under
 * each lower lid; how marked each is, his or hers, in traits.ts. Only close: the near head's
 * columns are a centimetre apart, and a line there would be a smudge; its folds and the shadows
 * under the eyes, which are wide, stay faint. None on the brows, the lips, in the eyes or the hair.
 */
export const lines = (x: number, y: number, aq: number, tier: number) => {
  if (tier < 1 || aq > 1.3) {
    return 1;
  }
  const ax = Math.abs(x);
  // The right side's (x under 0) a few percent off the left's: no face is a mirror.
  const r = x < 0 ? 1 : 0;
  const k = 1 - 0.07 * r;
  const at = (a: number, b: number) => (r ? b : a);
  const [frown, fold, crow, forehead, bag] = sex(fem).lines;
  const close = tier > 1 ? 1 : 0;
  const [by, bh] = browAt(ax);
  const free =
    // Off the brow, wherever it is painted: between the brows (no brow there) the frown lines go on.
    clamp((Math.abs(y - by) - bh) / 0.0025 + 1 - bh / 0.0012) *
    (1 - socket(ax, y)) *
    clamp((hairline(aq) - 0.004 - y) / 0.004) *
    clamp(Math.max(Math.abs(y - lipLine(ax)) - 0.0095, ax - MOUTH_X - 0.0005) / 0.002);
  if (free <= 0) {
    return 1;
  }
  let [dark, lit] = [0, 0];
  const add = (s: number, [d, l]: number[], light = 0.35) => {
    dark += s * d;
    lit += s * light * l;
  };
  // The frown lines: a furrow each side between the brows, a little apart at the top.
  add(
    close * frown * k,
    stroke(
      ax,
      y,
      [at(0.0055, 0.005), 1.7035, at(0.0066, 0.006), at(1.7225, 1.7205)],
      0.0017,
      -1,
      1 + r,
    ),
  );
  // The folds: from just below and outside the nose's wing (its own shade is there) toward the
  // mouth's corner, strongest at mid-length, gone before the corner; wide and light, so the rows
  // and columns (3 by 5 mm there) do not blot it.
  add(
    0.7 * (0.35 + 0.65 * close) * fold * k,
    stroke(ax, y, [0.0205, at(1.6485, 1.6475), at(0.0318, 0.0312), 1.6275], 0.0025, 1, 2 + r),
  );
  // The crow's feet: one soft crease down and out of the eye's outer corner. The rows there are
  // 3 mm apart: a fan of finer lines ran into one smear across the temple.
  const ex = EYE[0] + 0.0176;
  add(
    0.8 * close * crow * k,
    stroke(
      ax,
      y,
      [ex, EYE[1] - 0.0012, ex + 0.011, EYE[1] - at(0.0062, 0.0069)],
      0.0015,
      -1,
      3 * r,
    ),
  );
  // The forehead's lines: across it over the brows, wavering, fading toward the temples.
  for (const [i, h] of [1.7325, 1.7415, 1.7505].entries()) {
    const wy = h + 0.0007 * Math.sin(x * 95 + i * 2.1) + 0.0004 * Math.sin(x * 210 + i);
    add(close * forehead * (i == 1 ? 1 : 0.75) * bell(x + 0.002 * (i - 1), 0.024), [
      bell(y - wy, 0.0015),
      bell(y - wy + 0.0022, 0.0015),
    ]);
  }
  // Under each lower lid, a shadow along it, lighter under it.
  const u = (ax - EYE[0] - 0.001) / 0.016;
  const lid = EYE[1] - 0.0135 * at(1, 1.04) + 0.003 * u * u;
  add(
    (0.5 + 0.5 * close) * bag * k * clamp(1 - u * u) ** 1.5,
    [bell(y - lid, 0.0035), bell(y - lid + 0.006, 0.0035)],
    0.25,
  );
  return 1 - 0.42 * free * Math.min(dark, 1) + 0.12 * free * Math.min(lit, 1);
};
