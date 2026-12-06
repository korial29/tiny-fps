import type { Brush } from '../world';
import { box, flip, part, pieceOf, under, type Part } from './boxes';
import { GRATE, METAL, MID, ORANGE, STEEL, WOOD } from './constants';
import { DECKS, FRAME, HULL, LINES, SHIP, section } from './frame';

// ---------------------------------------------------------------------------------------------
// The wreck, on the line.

/**
 * A row of the hull from x0 to x1 between two heights: a slab `w` either side of the line, less
 * its `holes` (x0, x1 and the half width left open, in order along x) and, between them, less
 * `inner` either side of the line: a floor with its holes, or a box of skin on each flank with its
 * tears.
 */
const slab = (
  kind: string,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  w: number,
  holes: number[][],
  inner = 0,
): Part[] => {
  const out: Part[] = [];
  let x = x0;
  const cut = (a: number, b: number, half: number) => {
    const [p, q] = [Math.max(a, x0), Math.min(b, x1)];
    if (q > p && half < w) {
      for (const [u, v] of half > 0
        ? [
            [-w, -half],
            [half, w],
          ]
        : [[-w, w]]) {
        out.push(part(kind, box(p, y0, MID + u, q, y1, MID + v, kind == 'deck' ? GRATE : METAL)));
      }
    }
  };
  for (const [a, b, half] of [...holes, [x1, x1, 0]]) {
    cut(x, a, inner);
    cut(a, b, half);
    x = Math.max(x, b);
  }
  return out;
};
/** The hull: each section's floor down to the keel, then a row from each line to the next (a floor under a deck's line, skin elsewhere), the fairings and the crates. */
const hull = (): Part[] =>
  SHIP.flatMap(({ cut, floor, holes, tears, fair, crates }, n) => {
    const c = HULL.axis[n];
    const lines = [floor, ...LINES.filter(h => h > floor + 0.5)];
    return [
      ...cut.flatMap(([x0, x1, s, t = HULL.skin]) => {
        const w = (h: number) => Math.round(16 * s * section(h)) / 16;
        return [
          ...slab('deck', x0, x1, c - HULL.r, c + floor, w(floor), []),
          ...lines.slice(1).flatMap((b, k) => {
            const a = lines[k];
            const deck = DECKS.indexOf(b);
            const out = b < HULL.r ? w(deck < 0 ? (a + b) / 2 : b) : s * HULL.spine;
            // The level's floor: a flank is plumb inside from there up to the belt, and a vault over it.
            const low = a < DECKS[0] ? floor : a < DECKS[1] ? DECKS[0] : DECKS[1];
            return [
              ...(deck < 0
                ? slab(
                    'skin',
                    x0,
                    x1,
                    c + a,
                    c + b,
                    out,
                    tears.filter(e => e[2] <= a && e[3] >= b).map(([p, q]) => [p, q, 99]),
                    Math.min(w(b), w(low)) - t,
                  )
                : slab(
                    'deck',
                    x0,
                    x1,
                    c + a,
                    c + b,
                    out,
                    holes
                      .filter(e => e[0] == deck)
                      .map(([, p, q, half]) => [p, q, Math.min(half, out - t)]),
                  )),
              ...(a >= 0 && b <= DECKS[1]
                ? fair.flatMap(([p, q, e]) =>
                    slab(
                      'fairing',
                      Math.max(p, x0),
                      Math.min(q, x1),
                      c + a,
                      c + b,
                      HULL.r + e,
                      [],
                      out,
                    ),
                  )
                : []),
            ];
          }),
        ];
      }),
      ...crates.map(([x, deck]) => {
        const y = c + (DECKS[deck] ?? floor);
        return part(
          'crate',
          box(x, y, MID - 0.75, x + 1.5, y + [1, 1.4, 2][deck + 1], MID + 0.75, WOOD),
        );
      }),
    ];
  });
export const BACK = HULL.axis.map(c => c + HULL.r);

/**
 * A heap of wreckage across each gap, from one broken end to the other, on the line: nobody walks
 * through a gap (the user, 2026-11-26). Its top is 1.875 m over the highest sand under it (no
 * jump lands on it) and at most 2.8 m over the lowest (a jump and a pull up), a pack on it.
 */
export const GAPS = HULL.sections.slice(1).map(([x1], n) => {
  const x0 = HULL.sections[n][1];
  const [hi, lo] = under(x0, MID - 1.5, x1, MID + 1.5);
  const top = Math.round((Math.max(hi, FRAME.water) + 1.875) * 32) / 32;
  return {
    x: (x0 + x1) / 2,
    top,
    heap: box(x0, lo - 0.5, MID - 1.5, x1, top, MID + 1.5, STEEL, ORANGE),
  };
});
/**
 * Each broken end's lowest floor crushed shut, from it to the deck over it and skin to skin: the
 * heap is not gone round inside the hull. Its x0 and x1, the section's.
 */
const JAMS = HULL.sections.flatMap(([x0, x1], n) =>
  [n && [x0, x0 + 1], n < 2 && [x1 - 1, x1]]
    .filter(e => e)
    .map(e => {
      const [a, b] = e as number[];
      const c = HULL.axis[n];
      const w = Math.round(16 * section(SHIP[n].floor)) / 16 - HULL.skin;
      return box(a, c + SHIP[n].floor, MID - w, b, c + LINES[1], MID + w, METAL);
    }),
);
/** A frame fallen against one broken end of each gap, on both sides of the line: the way through is between it and the heap, or round the heap's other side. */
export const FRAMES = [36, 74].flatMap(x => {
  const [hi, lo] = under(x, MID + 3, x + 1.2, MID + 5.5);
  const b = box(x, lo - 0.5, MID + 3, x + 1.2, Math.round((hi + 1.4) * 32) / 32, MID + 5.5, STEEL);
  return [b, flip(b)];
});
/** The raft of the tail's skin afloat off its end, on the line: the middle of the way round. */
const RAFT = box(0.5, -0.3, MID - 4, 5, 0.4, MID + 4, METAL);

/** The wreck on the centre line, written once: the hull, the heaps, the frames, the jams and the raft. */
const CENTRE: Part[] = [
  ...hull(),
  ...GAPS.map(g => part('heap', g.heap)),
  ...FRAMES.map(b => part('frame', b)),
  ...JAMS.map(b => part('jam', b)),
  part('raft', RAFT),
  // Behind the first palms the forest is solid but for its paths and glade (beach/forest.ts).
];
export const centre: Brush[] = CENTRE.map(p => p.brush);
/** The wreck's pieces, in the order of its brushes. */
export const LINE = CENTRE.map(pieceOf);
