// Kazehime's arena in numbers (docs/KAZEHIME.md, "The nave"; the user, 2026-12-25: a closed part of the capital's own
// map): the sanctuary's nave, fallen with the seraph and lying whole across its back, open to the sky, kept by the Hyoko.
// Metres, y up, Seraphfall's own frame: its axis runs along x, the seraph's tail at low x, the skull and the
// broken halo at high x. Red comes in by the west gate, at low x, and faces +x.

/** The floor inside the walls (their inner faces), and its height: 3 m over the seraph's back, clear of its spine and of its wings. */
export const FLOOR = [12, 79.5, 54, 120.5] as const;
export const DECK = 25;
/** The floor's own thickness, and how far it runs on under the walls. */
export const SLAB = { thick: 1.2, past: 2.4 } as const;

/** Where she hangs, over the altar; and her three shrines round it, each seen from the gate past every cover. */
export const ALTAR_AT = [40, 100] as const;
export const SHRINES_AT: readonly (readonly [x: number, z: number])[] = [
  [35, 86.5],
  [35, 113.5],
  [49, 100],
];

type Cover = readonly [x0: number, z0: number, x1: number, z1: number, h: number];
/** A cover and its mirror across the nave's axis: its middle, half its sizes, its height over the floor. */
const pair = (x: number, z: number, w: number, d: number, h: number): Cover[] =>
  [z, 200 - z].map(c => [x - w, c - d, x + w, c + d, h]);
/** The covers: the stumps of the nave's piers, and two fallen lengths of its wall. All taller than a man, none on the axis. */
export const PIERS: readonly Cover[] = [
  ...pair(21.5, 89.8, 1.3, 1.3, 4.6),
  ...pair(43.5, 90, 1.3, 1.3, 5.6),
  ...pair(49.5, 84.5, 1.3, 1.3, 3.6),
];
export const FALLEN_WALLS: readonly Cover[] = pair(29.5, 87.2, 1.8, 0.8, 2.6);
export const COVERS: readonly Cover[] = [...PIERS, ...FALLEN_WALLS];

/** Where red comes in, 26 m from her. */
export const RED_AT: readonly (readonly [x: number, z: number])[] = [
  [14, 98.5],
  [14, 101.5],
  [13.6, 95.5],
  [13.6, 104.5],
];

/** Where the guards she sends first wait for her order, before the altar, each with a clear way to red. */
export const GUARDS_AT: readonly (readonly [x: number, z: number])[] = [
  [36.5, 97.6],
  [36.5, 102.4],
  [38, 94.6],
  [38, 105.4],
];

/**
 * What closes it, side by side along each edge of the floor, THICK (seraph/ruins.ts) metres thick: `rail`, a broken
 * balustrade under ropes of paper charms, the void in full view; `low`, a stretch of wall broken off at `h`; `window`, one
 * that still has a lancet; `gate`, the arch red came by. To a body each rises to the sky (Brush.sheer).
 */
export type Stretch = {
  side: 'north' | 'south' | 'west' | 'east';
  at: readonly [from: number, to: number];
  kind: 'rail' | 'low' | 'window' | 'gate';
  h: number;
};
/** The balustrade's height, and how far the walls' ends run past the floor's corners. */
const RAIL = 1.1;
export const EDGES: readonly Stretch[] = [
  { side: 'north', at: [10.2, 19], kind: 'window', h: 6.1 },
  { side: 'north', at: [19, 31], kind: 'rail', h: RAIL },
  { side: 'north', at: [31, 38.5], kind: 'low', h: 3.6 },
  { side: 'north', at: [38.5, 48], kind: 'rail', h: RAIL },
  { side: 'north', at: [48, 55.8], kind: 'window', h: 5.1 },
  { side: 'south', at: [10.2, 17], kind: 'window', h: 5.1 },
  { side: 'south', at: [17, 24], kind: 'low', h: 3.6 },
  { side: 'south', at: [24, 43], kind: 'rail', h: RAIL },
  { side: 'south', at: [43, 48], kind: 'low', h: 3.1 },
  { side: 'south', at: [48, 55.8], kind: 'window', h: 6.1 },
  { side: 'west', at: [79.5, 86], kind: 'low', h: 4.1 },
  { side: 'west', at: [86, 94.5], kind: 'window', h: 7.1 },
  { side: 'west', at: [94.5, 105.5], kind: 'gate', h: 5.1 },
  { side: 'west', at: [105.5, 114], kind: 'window', h: 7.1 },
  { side: 'west', at: [114, 120.5], kind: 'low', h: 3.6 },
  { side: 'east', at: [79.5, 84], kind: 'low', h: 3.1 },
  { side: 'east', at: [84, 91.5], kind: 'window', h: 6.1 },
  { side: 'east', at: [91.5, 108.5], kind: 'rail', h: RAIL },
  { side: 'east', at: [108.5, 116], kind: 'window', h: 6.1 },
  { side: 'east', at: [116, 120.5], kind: 'low', h: 3.6 },
];
