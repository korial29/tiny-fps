// The palace's parkour lines (WorldDef.jumps): each a run-up point and its legs, flown with the real
// physics by palace.test.ts and linked by the bots' mesh (nav/build.ts). Written on the east side
// and mirrored west. Where each lands, measured with the physics: data.ts has the heights.
import { go, leap } from '../routes/legs';
import type { Leg, P } from '../routes/legs';
import { BUNKER, GALLERY, ROSTRUM } from './data';
import type { Vec3 } from './data';

export interface Jump {
  from: Vec3;
  legs: Leg[];
}

const { top: G } = GALLERY;
const R = ROSTRUM.top;
const ROOF = BUNKER.roof;

/** The east lines. */
const EAST: Jump[] = [
  // The floor onto the gallery by its edge, through the parapet's gap at z 8 to 12: a jump and a
  // ledge caught 1 m over the feet.
  { from: [15, 0, 10], legs: [leap([18.3, 10], [21, 10], G)] },
  // The gallery's north end to the guards' rostrum: 3.5 m over, 0.4 m up.
  { from: [23, G, -25.5], legs: [leap([19.2, -25.5], [13.5, -26], R)] },
  // The rostrum to the bunker's roof: 3 m over, a ledge 1.8 m up.
  { from: [15, R, -26], legs: [leap([11.2, -26], [5.5, -26], ROOF)] },
  // The floor up the glacis's steps onto the bunker's slab, a ledge 4.4 m up: taken off from the top
  // step against the wall (the slab flush with the front, lip 0; flown from -20 to -21.5 in z,
  // only -21.5 lands, 2026-12-19).
  { from: [6.75, 0, -15], legs: [leap([6.75, -21.5], [6.75, -25], ROOF)] },
  // The bunker's roof into its hatch, down onto the Dictator.
  { from: [5.5, ROOF, -26], legs: [go(0, -27, 0)] },
  // Into the bunker by its east door.
  { from: [11, 0, -28], legs: [go(4, -28, 0)] },
];

/** A point across x = 0. */
const flip = ([x, z]: P): P => [-x, z];

/** A leg across x = 0. */
const flipLeg = (l: Leg): Leg =>
  l.k === 'go'
    ? { ...l, to: flip(l.to) }
    : l.k === 'leap'
      ? { ...l, at: flip(l.at), to: flip(l.to), ...(l.via ? { via: flip(l.via) } : {}) }
      : l.k === 'slide'
        ? { ...l, from: flip(l.from), to: flip(l.to) }
        : { ...l, at: flip(l.at), to: flip(l.to) };

/** Every line, east then west. */
export const JUMPS: Jump[] = [
  ...EAST,
  ...EAST.map(({ from: [x, y, z], legs }): Jump => ({ from: [-x, y, z], legs: legs.map(flipLeg) })),
];
