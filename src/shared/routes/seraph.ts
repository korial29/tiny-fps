// Seraphfall's three routes (docs/SERAPH.md), as legs: red's half, mirrored across z = 100 for
// blue. Numbers only, as the tests of src/shared/seraph/ measured them: the map's pieces are not
// imported, so a box that moves shows as a leg that no longer lands (seraph.routes.test.ts).
import { go, hang, leap, mirror, slide } from './legs';
import type { Leg } from './legs';
import type { Route } from './highline';

/** The seraph's wingspan along z: a point at z has its twin at SPAN - z (seraph/constants.ts, ZED). */
const SPAN = 200;

/** The mirror image of a leg across Seraphfall's centre line. */
export const twin = (l: Leg): Leg => mirror(l, SPAN);

/** Out of the camp over a lane's two feathers (passage 1), and back up them by the hands. */
const feathers = (x: number): Leg[] => [
  go(x, 178, 16),
  leap([x, 176.3], [x, 170], 16),
  go(x, 167, 16),
  leap([x, 166.3], [x, 160], 14),
];
const home = (x: number): Leg[] => [
  leap([x, 161.7], [x, 167], 16),
  go(x, 171, 16),
  leap([x, 171.7], [x, 178], 16),
  // The perch is wide and nothing is jumped after it: a dash on the floor to the flag.
  go(40, 184, 16, true, true),
];

/**
 * The Halo: the feathers, the Quill's four kicks between its two faces up to its ledge (passage
 * 3), the Pinion's wall-run, dash and second jump onto the back (2); back the same way, the Quill
 * come down along one wall.
 */
export const HALO: Route = {
  mid: [57, 22, 100],
  start: 6,
  flag: [],
  out: [
    ...feathers(55),
    go(53.9, 160, 14),
    leap([53.9, 156.4], [55, 135], 22, { kicks: [0, 0, 0, 0] }),
    go(57.5, 131, 22),
    leap([57.5, 128.3], [57, 108], 22, { run: true, dash: 1, double: 12 }),
    go(57, 100, 22),
  ],
  in: [
    go(57.5, 106, 22),
    leap([57.5, 110.7], [57, 131], 22, { run: true, dash: 1, double: 12 }),
    go(56.1, 134, 22),
    leap([56.1, 137.7], [55.5, 159], 14, { run: true, dash: 1, double: 30 }),
    go(55, 159.5, 14),
    ...home(55),
  ],
};

/**
 * The Halo's spur, from the back up to the ring and its double damage (passage 8): a pull-up onto
 * the skull, a wall-run along the crest kicked off toward the arc, a dash, a second jump, the
 * arc's edge caught; then round the ring to the crown, and down by a drop to the skull and the
 * back. On the centre line: one spur for both teams, entered from red's side of the crest (its
 * twin from blue's).
 */
export const CROWN: { from: [number, number, number]; up: Leg[]; down: Leg[] } = {
  from: [57, 22, 103],
  up: [
    leap([58.6, 103], [61, 103], 25, { sprint: false }),
    go(60.8, 101.1, 25, false),
    leap([63, 101.1], [73, 111], 31, { kicks: [60], via: [90, 101.1], dash: 22, double: 30 }),
    go(75, 111, 31),
    go(75, 100, 31),
  ],
  down: [go(75, 104, 31), go(71, 104, 25), go(57, 103, 22)],
};

/**
 * The Ribs: the feathers, the bone, the Collarbone's slide under its lintel and the jump out of it
 * with a second jump to the shoulder's edge (passage 4), the arcade's two wall-runs and the kick
 * between them (5); back the same way, the Collarbone's gap landed sliding.
 */
export const RIBS: Route = {
  mid: [41.5, 12, 100],
  start: 3,
  flag: [],
  out: [
    ...feathers(40),
    leap([40, 156.3], [40, 151], 12),
    slide([40, 148.5], [40, 141.2], [2.6, 7.2], 12),
    leap([40, 140.3], [40, 128], 12, { double: 30 }),
    go(38.1, 128.5, 12),
    leap([38.1, 124.3], [41.5, 100.5], 12, { kicks: [32] }),
    go(41.5, 100, 12),
  ],
  in: [
    go(41.9, 98, 12),
    leap([41.9, 103.7], [38.5, 127.5], 12, { kicks: [34] }),
    go(40, 128.5, 12),
    leap([40, 130.2], [40, 141], 12, { double: 30 }),
    slide([40, 141], [40, 147.5], [0, 5], 12),
    go(40, 149, 12),
    leap([40, 151.7], [40, 158], 14),
    go(40, 159.5, 14),
    ...home(40),
  ],
};

/**
 * The Chains: down the stair at a run, the anchor's tongue, the sprint jump and the dash to the
 * sword's guard, caught and climbed (9); back by the jump down to the tongue and up the stair.
 */
export const CHAINS: Route = {
  mid: [37.5, -4, 100],
  start: 0,
  flag: [],
  out: [
    go(28, 178, 16),
    go(28, 144.8, -6),
    go(40, 136, -6),
    leap([40, 126.3], [40, 114], -4, { dash: 26 }),
    go(37.5, 100, -4),
  ],
  in: [
    go(38, 108, -4),
    leap([38, 115.7], [38.5, 131], -6),
    go(39, 139.5, -6),
    go(28, 141, -6),
    go(28, 144.5, -6),
    go(28, 178, 16),
    go(40, 184, 16, true, true),
  ],
};

/**
 * The Chains' spur, from the stair's landing to the facing chain's deck and the anchor (passage 6): a
 * hang from the landing's flank and a vault. The stair is quicker: no route goes by it.
 */
export const VAULT: { from: [number, number, number]; legs: Leg[] } = {
  from: [28, 4, 159.5],
  legs: [hang([29.4, 159.5], [37.5, 159.5], -6.25), go(39, 148, -6.25), go(40, 136, -6)],
};

/**
 * Hell's islets (seraph/hell.ts), red's: how each is reached and how it is left, a spur each,
 * nobody's route. Every one starts standing at `from`, on the floor it leaves. Back from the
 * crust is the mesh's: its stair up to the walk round.
 */
export const ISLETS: { from: [number, number, number]; legs: Leg[] }[] = [
  // The ember, off the tongue, and back.
  { from: [39, -6, 134], legs: [leap([42.7, 134], [48.5, 134], -5.5)] },
  { from: [50, -5.5, 134], legs: [leap([46.8, 134], [40, 134], -6)] },
  // The anvil, past the ember, and back.
  { from: [47, -5.5, 135], legs: [leap([50.2, 135], [57.5, 136], -5)] },
  { from: [61, -5, 135], legs: [leap([53.8, 135], [48.5, 135], -5.5)] },
  // The cinder, off the walk round, and back.
  { from: [29.5, -6, 116], legs: [leap([26.3, 116], [21, 116], -6.5)] },
  { from: [19.5, -6.5, 116], legs: [leap([22.7, 116], [28, 116], -6)] },
  // The forge, off the anchor with a second jump, and back the same way.
  { from: [34, -6, 145], legs: [leap([26.3, 145], [17.5, 145.5], -6.5, { double: 20 })] },
  { from: [14, -6.5, 145], legs: [leap([20.7, 145], [30, 145], -6, { double: 20 })] },
  // The brand, off the crust by red's bank, and back.
  { from: [54, -14, 121], legs: [leap([54, 115.3], [54, 111.5], -12.5, { double: 20 })] },
  { from: [54, -12.5, 110], legs: [leap([54, 113.2], [54, 119], -14)] },
];

/** Seraphfall's routes: the Halo, the Ribs, the Chains. */
export const WAYS = [HALO, RIBS, CHAINS];
