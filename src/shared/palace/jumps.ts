// The palace's parkour lines (WorldDef.jumps): each a run-up point and its legs, flown with the real
// physics by palace.test.ts and linked by the bots' mesh (nav/build.ts). Written on the east side
// and mirrored west. Where each lands, measured with the physics: data.ts has the heights.
import { leap } from '../routes/legs';
import type { Leg, P } from '../routes/legs';
import { GALLERY, ROSTRUM, STAIR } from './data';
import type { Vec3 } from './data';

export interface Jump {
  from: Vec3;
  legs: Leg[];
}

const { top: G } = GALLERY;
const R = ROSTRUM.top;
const LANDING = STAIR.top;

/** The east lines. */
const EAST: Jump[] = [
  // The floor onto the gallery by its edge, through the parapet's gap at z 8 to 12: a jump and a
  // ledge caught 1 m over the feet.
  { from: [15, 0, 10], legs: [leap([18.3, 10], [21, 10], G)] },
  // The gallery's north end to the guards' rostrum: 3.5 m over, 0.4 m up.
  { from: [23, G, -25.5], legs: [leap([19.2, -25.5], [13.5, -26], R)] },
  // The rostrum to the stair's landing: 3 m over, 1 m up.
  { from: [15, R, -26], legs: [leap([11.2, -26], [6.8, -26], LANDING)] },
  // Back down from the landing's shoulder to the rostrum, the way across to the far gallery.
  { from: [3, LANDING, -28.4], legs: [leap([7.8, -26.4], [13, -26], R)] },
  // The floor onto the plinth by its outer side, a ledge 2 m up, behind its obelisk.
  { from: [10.2, 0, -23.85], legs: [leap([8.9, -23.85], [7.4, -23.85], STAIR.plinth)] },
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
