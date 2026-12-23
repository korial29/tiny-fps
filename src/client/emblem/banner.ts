// A banner with a faction's emblem (the user, 2026-12-23), on any map: a stiff cloth in the
// caller's colour, gilt edged with a pointed foot, hung from a rod on brackets to the wall behind,
// the emblem flat on it in its relief's tones, a dark edge round it so that it reads on any cloth.
// The front is evenly lamplit (LAMPED): the same in the shade and in the sun.
import { basis, capsule, dress, place, segment } from '../mesh';
import type { Vec3 } from '../mesh';
import { along } from '../shape/vec';
import {
  BACK,
  BEHIND,
  BANNER_GILT,
  BANNER_IRON,
  CORNER,
  CREST,
  CREST_AT,
  GILDED,
  GLOW,
  HALO_RGB,
  LAMPED,
  LAYER,
  POINT,
  ROD_AT,
  TIP,
} from './data';
import { piece } from './emit';
import { halo, relief } from './relief';

const ROD = dress(capsule(1, [1, 1], 6, [0, 0]), [1, 1, 1]);
const KNOB = dress(capsule(0, [1, 1], 6, [1, 1]), [1, 1, 1]);

export interface BannerAt {
  /** The faction, by its class (ROLE): MARINE, NINJA or HUNTER. */
  role: number;
  /** The cloth's colour: the team's. */
  cloth: number[];
  /** The middle of the cloth's top edge, on its front. */
  top: Vec3;
  /** Where it faces, as a player's yaw: 0 is -z. */
  yaw: number;
  /** The cloth's size to the tip of its foot, metres; the rod runs a little past each side. */
  width: number;
  height: number;
  /** How far behind the cloth the wall is, where the brackets end. */
  reach: number;
  /** The share of its colours its front glows at: LAMPED unless the map's daylight asks for another. */
  lamp?: number;
  /** Metres between two of its parts: LAYER unless it is seen from so far that the depth no longer parts them. */
  layer?: number;
  /** Metres its back is behind its front: BEHIND unless, again, it is seen from far. */
  behind?: number;
}

/** Adds a faction's banner to `out`. */
export const banner = (
  out: number[],
  {
    role,
    cloth,
    top,
    yaw,
    width,
    height,
    reach,
    lamp = LAMPED,
    layer = LAYER,
    behind = BEHIND,
  }: BannerAt,
) => {
  const axes = basis(yaw, 0);
  const [r, up, f] = axes;
  const k = width / 2;
  /** Across and up from the cloth's top, in half widths; how far out from it, in metres. */
  const at = (x: number, y: number, off: number) =>
    along(along(along(top, r, x * k), up, y * k), f, off);
  const h = height / k;
  const outline = [
    [-1, 0],
    [1, 0],
    [1, POINT - h],
    [0, -h],
    [-1, POINT - h],
  ];
  const w = 1 - GILDED;
  const inner = [
    [-w, -GILDED],
    [w, -GILDED],
    [w, POINT + CORNER - h],
    [0, TIP - h],
    [-w, POINT + CORNER - h],
  ];
  const flat = (q: readonly (readonly number[])[], off: number, rgb: number[], glow = lamp) =>
    piece(
      out,
      q.map(([x, y]) => at(x, y, off)),
      f,
      rgb.map(c => c * glow),
      -2,
    );
  flat(outline, 0, BANNER_GILT);
  piece(
    out,
    outline.map(([x, y]) => at(x, y, -behind)),
    f.map(v => -v) as Vec3,
    cloth.map(c => c * BACK),
  );
  flat(inner, layer, cloth);
  const crest = (q: readonly (readonly number[])[]) =>
    q.map(([x, y]) => [x * CREST, y * CREST - CREST_AT]);
  for (const q of halo(role)) {
    flat(crest(q), 2 * layer, HALO_RGB);
  }
  for (const { at: q, rgb, part, side, glow } of relief(role)) {
    if (!side) {
      flat(crest(q), (3 + part) * layer, rgb, glow ? GLOW : lamp);
    }
  }
  const { up: over, half, r: thick, knob, bracket, out: aside } = ROD_AT;
  segment(out, ROD, at(-half, over, 0), at(half, over, 0), up, 1, thick * k, BANNER_IRON);
  for (const s of [-1, 1]) {
    place(out, KNOB, at(s * half, over, 0), axes, [0, 0, 0], knob * k, BANNER_GILT);
    segment(
      out,
      ROD,
      at(s * aside, over, 0),
      at(s * aside, over, -reach),
      up,
      1,
      bracket * k,
      BANNER_IRON,
    );
  }
};
