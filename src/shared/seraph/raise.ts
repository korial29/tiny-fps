// Seraphfall's walls run along, raised to their drawing (docs/SERAPH.md, "Pieces"). The user,
// 2026-12-11: a kick up the Quill went into the drawn vane over its box's top and fell. A wall's
// vane arches over its box and runs on past each end into a round blade (client/seraph/plate.ts);
// its brushes now stand under that outline. The piece in LAYOUT keeps its box, which the sculptor
// draws over; only its brushes change. Measured on the drawing (client/seraph/walls.test.ts):
// each top a little under it, every drawn point within 0.5 m of a brush (the round of the vane's
// rim over a box's square edge), no brush face farther than that from the drawing.
import type { Brush } from '../world';
import { brushOf } from './boxes';
import type { Piece } from './constants';

/**
 * A wall's steps. `arch`: [from, to, top] along the wall, over its box's span (the box's top
 * where none is given); each stands from the box's foot, so that one brush covers a runner from
 * the knees to the head (physics/probe.ts wallGap) and a run goes on along the steps, across
 * their joints, up to the drawn top over it. `ends`: [from, to, foot, top, shift] past the box's
 * ends, under the blades; `shift` moves a step that far away from the lane, the way the blade
 * bends (none if left out).
 */
export interface Steps {
  arch: number[][];
  ends: number[][];
}

export const WALL_STEPS: Record<'quill' | 'pinion' | 'crest', Steps> & { ribs: Steps[] } = {
  /** A Quill wall's (client/seraph/feather.ts VANE): its arch 3.5 m over the box, its tip's blade under the ledge, its root's blade. */
  quill: {
    arch: [
      [138, 138.75, 28.5],
      [138.75, 140, 29.5],
      [140, 142.75, 30.3],
      [142.75, 150.75, 30.55],
      [150.75, 153, 29.75],
      [153, 154, 29],
      [154, 155.25, 28.25],
      [155.25, 156, 27.65],
    ],
    ends: [
      [135.25, 136.25, 14.45, 17.7, 0.5],
      [136.25, 137.3, 13, 18.6],
      [137.3, 138, 13, 20.15],
      // The vane's curl past its tip, over the ledge, out of a head's reach from it.
      [137.5, 138, 26.45, 27.65],
      [156, 156.75, 18.7, 27.65],
      [156.75, 157.5, 19.45, 26.9],
    ],
  },
  /** The Pinion's vane barely arches (feather.ts PINION_VANE); its curl past each end, over the back and over the ledge. */
  pinion: {
    arch: [
      [111, 112.25, 27.65],
      [112.25, 125.75, 28],
      [125.75, 129, 27.65],
    ],
    ends: [
      [110.25, 111, 26.7, 27.6],
      [129, 129.75, 26.7, 27.6],
    ],
  },
  /**
   * The ribs' (client/seraph/rib.ts RIB), in RIB_BOXES' order: their tops are flush, their blades
   * run on 3.4 m past the end toward the other rib, 1.6 m past the other.
   */
  ribs: [
    {
      arch: [],
      ends: [
        [115, 115.75, 11.6, 16.8, 0.8],
        [115.75, 116.5, 10.35, 17.4, 0.5],
        [116.5, 117.25, 10, 18.2, 0.3],
        [117.25, 118, 10, 19],
        [124, 124.75, 16.65, 19.2],
        [124.75, 125.5, 17.65, 18.3, 0.2],
      ],
    },
    {
      arch: [],
      ends: [
        [102.55, 103.25, 17.6, 18.3, 0.1],
        [103.25, 104, 16.75, 19],
        [110.5, 111.25, 10, 19.1],
        [111.25, 112, 10, 18.3, 0.3],
        [112, 112.75, 10.4, 17.6, 0.5],
        [112.75, 113.5, 11.6, 16.8, 0.8],
        [113.5, 113.8, 12.95, 16.4, 1.1],
      ],
    },
  ],
  /** The crest's (client/seraph/halo.ts CREST), along x: its arch 2.8 m over the box, its ends over the back and the crown. */
  crest: {
    arch: [
      [60, 60.75, 34.75],
      [60.75, 61.75, 35.5],
      [61.75, 63.5, 36.25],
      [63.5, 69.25, 36.8],
      [69.25, 70.75, 36],
      [70.75, 72, 35],
    ],
    ends: [
      [59, 60, 29.7, 34.4],
      [72, 72.3, 29.5, 34.4],
    ],
  },
};

/**
 * The brushes of the wall `p` (thin across x or z), raised by `steps`: its span cut at the arch's
 * steps, the blades' steps past its ends. `away` is the way across it from its lane (1 or -1),
 * 0 for a wall run along on both sides.
 */
export const raised = (p: Piece, { arch, ends }: Steps, away = 0): Brush[] => {
  const t = p.max[0] - p.min[0] < p.max[2] - p.min[2] ? 0 : 2;
  const l = 2 - t;
  const part = (from: number, to: number, foot: number, top: number, shift = 0): Brush => {
    const min = [...p.min] as Piece['min'];
    const max = [...p.max] as Piece['max'];
    [min[l], max[l], min[1], max[1]] = [from, to, foot, top];
    [min[t], max[t]] = [p.min[t] + away * shift, p.max[t] + away * shift];
    return brushOf({ ...p, min, max });
  };
  const out: Brush[] = [];
  let at = p.min[l];
  for (const [from, to, top] of arch) {
    if (from > at) {
      out.push(part(at, from, p.min[1], p.max[1]));
    }
    out.push(part(from, to, p.min[1], Math.max(top, p.max[1])));
    at = to;
  }
  if (at < p.max[l]) {
    out.push(part(at, p.max[l], p.min[1], p.max[1]));
  }
  return [...out, ...ends.map(([from, to, foot, top, shift]) => part(from, to, foot, top, shift))];
};
