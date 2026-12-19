// Name tags that would be drawn over each other (far fighters close together): the first in
// priority keeps its place, each next one climbs over those it meets, a tag's height and a gap at a time, up
// to STACK_MAX, else it hides. Pixels on the screen, y down. No DOM.
import { STACK_MAX, TAG_GAP } from './data';

/** A tag as unpile() sees it: its anchor (the middle of its bottom edge), its size, its priority. */
export interface Placed {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** The higher, the sooner it is placed: it keeps its spot over the others. */
  rank: number;
  /** Ties go to the nearer player (metres). */
  far: number;
}

/**
 * Where each tag goes: the pixels it climbs over its anchor, or null when it finds no room and
 * hides. A tag of no size (not measured yet) never moves.
 */
export const unpile = (tags: readonly Placed[]): Map<number, number | null> => {
  const order = [...tags].sort((a, b) => b.rank - a.rank || a.far - b.far || a.id - b.id);
  const boxes: [l: number, t: number, r: number, b: number][] = [];
  const out = new Map<number, number | null>();
  for (const t of order) {
    if (!t.w || !t.h) {
      out.set(t.id, 0);
      continue;
    }
    // A tag's box, a gap wider on each side; a step of the pile is its height and a gap.
    const [l, r, step] = [t.x - t.w / 2 - TAG_GAP, t.x + t.w / 2 + TAG_GAP, t.h + TAG_GAP];
    let lift: number | null = null;
    for (let k = 0; k <= STACK_MAX && lift === null; k++) {
      const [top, bottom] = [t.y - step * k - t.h, t.y - step * k];
      if (!boxes.some(([bl, bt, br, bb]) => l < br && r > bl && top < bb && bottom > bt)) {
        lift = step * k;
        boxes.push([l, top, r, bottom]);
      }
    }
    out.set(t.id, lift);
  }
  return out;
};
