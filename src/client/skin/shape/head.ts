import { CORNER_ROWS, JAW_TURN } from '../data/lips';
import { lipRow, onJaw } from '../lips';
import { KIND, EYE as EYE_AT, MOUTH_X, MOUTH_Y, ball, lipLine, socket } from '../../face/features';
import {
  FLESH,
  HAIR,
  SHADE,
  NECK_Y,
  CROWN,
  fem,
  NECK,
  jawed,
  step,
  section,
  nape,
  hairline,
  bell,
  face,
  tint,
  sgn,
  clamp,
} from '../head';
import { TRUNK } from '../lofts';
import { put } from './context';
import { sex } from '../traits';
import { ears } from './ears';
import { eyes, marks } from './face';
import { tri } from './patch';
import type { Slices } from '../../shape/slices';
import type { Head, Shape, Trunk } from './types';

/** The rows laid between two pauses: about a millisecond close. */
const ROWS = 8;

/** Whether the close head's vertex is the last one inside the mouth's corner, in the rows about the line. */
const atCorner = ({ v, tier }: Shape, i: number) => {
  const [x, y, z] = v.slice(i * 6, i * 6 + 3);
  const ax = Math.abs(x);
  const dy = y - lipLine(ax);
  return (
    tier > 1 &&
    z < 0 &&
    ax < MOUTH_X &&
    ax > CORNER_ROWS[0] &&
    dy > CORNER_ROWS[1] &&
    dy < CORNER_ROWS[2]
  );
};

/**
 * The head, on the trunk's last row, then the face's pieces: marks far, the eyes, the lids, the
 * teeth and the ears near and close.
 */
export function* head(s: Shape, { T, N }: Trunk): Slices<void> {
  const { tier, uvs } = s;
  // The head, from the trunk's last row (the neck) to a point at the crown. Its first ring has
  // twice the neck's sides, on the neck's angles and between them (2.5 times close, for the
  // face's detail: 3 times cost 80 % more skinning for no visible gain); the next crowd to the face.
  const fine = tier > 0;
  s.kind = KIND.HEAD;
  const M = (tier > 1 ? 2.5 : 2) * N;
  const rows: number[][] = [T[T.length - 1]];
  /** Per head vertex its colours (tint()), taken where the section put it: the socket's floor, set back, is skin. */
  const tints: number[][] = [];
  /**
   * Heights a row is put at, whatever the step: the line between the lips, and each lip's fullest;
   * then a row a step apart round the eye from its middle, so the socket's opening (cut along the
   * rows) frames the lids the same wherever the rows under it fell.
   */
  const lap = tier > 1 ? 0.003 : 0.007;
  const { throat } = sex(fem);
  const KEYS = fine
    ? [
        // Close, the lips' inner edges nearer the line (±0.6 mm), dark as the mouth opens: the inside of the lips.
        ...(tier > 1
          ? [-0.0046, -0.0006, 0, 0.0006, 0.004]
          : [-0.0046, -0.001, 0, 0.001, 0.004]
        ).map(k => MOUTH_Y + k),
        ...Array.from(
          { length: 2 * Math.ceil(0.016 / lap) + 1 },
          (_, i) => EYE_AT[1] + (i + 0.5 - Math.ceil(0.016 / lap)) * lap,
        ),
      ]
    : [];
  const hd: Head = { s, tints, spots: new Map<string, number>() };
  /** The joints along the trunk's chain: the chest and the neck at the neck, the head from the jaw up. */
  const hang = (p: number[]) => {
    const u =
      p[1] < 1.6 ? 2.6 + (0.9 * (p[1] - NECK_Y)) / 0.045 : Math.min(3.5 + (p[1] - 1.6) / 0.07, 4);
    const g = Math.min(Math.floor(u), 3);
    return put(s, p, TRUNK.chain[g], TRUNK.chain[g + 1], u - g);
  };
  for (let y = NECK_Y; ;) {
    const y0 = y;
    y += [
      [0.035, 0.035, 0.035],
      [0.014, 0.009, 0.007],
      [0.006, 0.0042, 0.003],
    ][tier][+(y > 1.575 && y < 1.745) + +((y > 1.6 && y < 1.66) || (y > 1.678 && y < 1.722))];
    const key = KEYS.find(k => k > y0 + 0.0002 && k < y + 0.0005);
    y = key ?? y;
    if (y > CROWN - 0.003) {
      break;
    }
    if (rows.length % ROWS == 0) {
      yield;
    }
    const yr = y;
    const ramp = clamp((yr - NECK_Y) / 0.025);
    const warp = fine ? -0.6 * ramp : 0;
    rows.push(
      Array.from({ length: M }, (_, i) => {
        const a = (2 * Math.PI * i) / M;
        const q = a + warp * Math.sin(a);
        const [sn, cs] = [Math.sin(q), Math.cos(q)];
        // The rows about the mouth bend with the line between the lips, down to its corners.
        const x0 = section(yr)[0] * sgn(sn, 2.1);
        const y = fine
          ? yr +
            (tier > 1 ? lipRow(Math.abs(x0), yr - MOUTH_Y) * Math.max(cs, 0) : 0) -
            (lipLine(0) - lipLine(Math.min(Math.abs(x0), 0.03))) *
              bell(yr - MOUTH_Y, 0.014) *
              Math.max(cs, 0)
          : yr;
        const [rx, zf, zb, cz] = section(y);
        const [ef, eb] = [1.9 + 0.45 * clamp((y - 1.59) / 0.07), 2.1];
        const [rz, e] = cs > 0 ? [zf, ef] : [zb, eb];
        const [x, z] = [rx * nape(y, cs) * sgn(sn, e), -rz * sgn(cs, e)];
        const n = [x / rx ** 2, z / rz ** 2];
        const aq = Math.acos(cs);
        const k = face(x, y, aq, fine) / Math.hypot(n[0], n[1]);
        const { w } = jawed(aq, y);
        // The neck narrows a little up to the jaw, so the jaw stands out of it; hers more.
        const nk =
          1 -
          (throat[0] * clamp((y - NECK_Y) / 0.02) + throat[1] * step(NECK_Y, NECK_Y + 0.05, y)) *
            clamp(0.5 + 0.4 * fem + cs);
        // Behind, the neck thickens up into the back of the head, one line with it in profile,
        // the jaw the only line (the user, 2026-11-14, on a photo); not wider: the jaw stands out.
        const [nx, nz] = [
          NECK[0] * nk * sgn(sn, 2.3),
          -NECK[cs > 0 ? 1 : 2] *
            (cs > 0 ? nk : 1 + 0.13 * clamp((y - NECK_Y) / 0.09) ** 1.5 * -cs) *
            sgn(cs, 2.3),
        ];
        const p = [nx + (x + n[0] * k - nx) * w, y, nz + (cz + z + n[1] * k - nz) * w];
        const ax = Math.abs(p[0]);
        const col = tint(p[0], y, aq, fine);
        // The socket's floor, behind the eye's ball: the lids (pieces of their own) are over it. On
        // the man's face alone: told by width and height only, it showed as two dark spots through
        // the hair painted on the back of his skull. The woman's keeps them, under her hair.
        const sk = fine && (fem || cs > 0) ? socket(ax, y) : 0;
        p[2] += (Math.max(p[2], ball(ax, y) + 0.004) - p[2]) * sk;
        const h = hang(p);
        // Blended into the skin round its edge: a hard switch drew the rows' steps round the eye.
        tints[h] = sk > 0 ? [col[0], SHADE, Math.min(2 * sk, 1)] : col;
        // The jaw: under the line between the lips, out from its corners down to the jaw's
        // angle, the neck under it not; the lower lip whole (a lip half on the jaw stretched
        // into a slab as it opened), the line itself on the skull, going back (POCKET). And how
        // much hair is on it.
        uvs[h] = [
          fine
            ? JAW_TURN *
              // The skin under the chin goes down with it, to nothing down the throat.
              Math.max(w, clamp((y - NECK_Y - 0.008) / 0.02) * clamp(1.4 - aq)) *
              onJaw(ax, y - lipLine(ax))
            : 0,
          col[1] == HAIR ? col[2] : 0,
          clamp((y - hairline(aq)) / 0.03),
        ];
        return h;
      }),
    );
  }
  rows.push([hang([0, CROWN, 0.012])]);
  tints[rows[rows.length - 1][0]] = [HAIR, HAIR, 0];
  uvs[rows[rows.length - 1][0]] = [0, 1, 1];
  rows.slice(1).forEach((b, r) => {
    const a = rows[r];
    if (b.length > 2 * a.length) {
      // From the neck to the close head's first ring: each step along whichever ring is behind.
      for (let i = 0, j = 0; i < a.length || j < b.length;) {
        if (i >= a.length || (j < b.length && (j + 1) / b.length <= (i + 1) / a.length)) {
          tri(hd, a[i % a.length], b[(j + 1) % b.length], b[j], FLESH);
          j++;
        } else {
          tri(hd, a[i], a[(i + 1) % a.length], b[j % b.length], FLESH);
          i++;
        }
      }
      return;
    }
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      if (b.length == 2 * a.length) {
        tri(hd, a[i], a[j], b[2 * i + 1], FLESH);
        tri(hd, a[i], b[2 * i + 1], b[2 * i], FLESH);
        tri(hd, a[j], b[(2 * i + 2) % b.length], b[2 * i + 1], FLESH);
      } else if (i >= a.length / 2 && b.length > 1 && atCorner(s, a[j])) {
        // Split as its mirror is: the other way, the open mouth's wall drew a dark line out on this cheek alone.
        tri(hd, a[i], a[j], b[i], -1);
        tri(hd, a[j], b[j], b[i], -1);
      } else {
        tri(hd, a[i], a[j], b[j % b.length], -1);
        tri(hd, a[i], b[j % b.length], b[i % b.length], -1);
      }
    }
  });
  if (!fine) {
    marks(hd);
  } else {
    yield;
    eyes(hd);
    yield;
    ears(hd);
  }
}
