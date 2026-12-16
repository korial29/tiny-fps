// What the moon's scenery (client/moonscape/) draws a crater from, past what the brushes and the
// relief say: the hand-made Tranquility's (moon.ts CRATER), or a generated one's
// (WorldDef.crater, gen/moon/). No DOM, no Node API.
import type { Rift } from './rift';
import type { Crag } from './rocks';

export interface Crater {
  /** The rille's lips, the cracks and the sinkholes (rift.ts). */
  rift: Rift;
  /** Red's boulders, each with the boxes it collides with: blue's are their mirrors. */
  crags: Crag[];
  /** Where boulders stood, red's (x, z, radius): the pebbles lie thickest there. */
  sites: number[][];
  /** The craters of the relief, both sides: x, z, radius, depth as a share of it, and 1 to draw its rim's ring under 12 m (a generated field's: the hand-made map rings those of 12 m and more). */
  bowls: number[][];
  /** The stepping stones in the rille, x0, z0, x1, z1 and the top: a rock pillar each. */
  pillars: number[][];
  /** The spires in the rille, the power-ups on them, drawn as the stones are. */
  spires: number[][];
  /** Where the ground stays level, x0, z0, x1, z1 with z from the centre line: no pebble there. */
  flats: number[][];
  /** The strips of the measured jumps, as `flats`: no pebble there. */
  strips: number[][];
  /** The tint of the regolith, one of WorldDef.tints: a generated map's palette's. Absent: none. */
  regolith?: [number, number, number];
  /** Where the scenery's small craters fall on their hash: a generated map's own. Absent: the hand-made map's, 0. */
  scatter?: number;
}
