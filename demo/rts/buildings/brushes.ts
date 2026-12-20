// The buildings' collision (data.ts): ghost brushes under the drawn mesh (mesh.ts), so players,
// bots, shots and the cover finder (cover.ts, which reads the world's brushes) meet them. Added to
// Highline on the tactics page alone (main.ts, shots.ts with `rts`): the map of every other mode
// keeps its own brushes. Pure, no DOM (buildings.test.ts).
import { TEX } from '../../../src/shared/types';
import type { Brush, WorldDef } from '../../../src/shared/world';
import {
  CABINET,
  CRATES,
  DECK,
  GENSET_ON,
  GENSET_OUT,
  MAST,
  PACK_ON,
  PACK_UNDER,
  ROOF,
  SOCK_POST,
  SHED,
  STACK,
  STEP_RISE,
  STEP_RUN,
  STEP_X0,
  STEP_X1,
  TANK,
  TRANSFORMERS,
} from './data';
import type { Box } from './data';

/** The pad's steps: at each z end of the deck, a box per rise, stacked, each one run shorter. */
export const steps = (): Box[] => {
  const [z0, z1] = [DECK[0][2], DECK[1][2]];
  const n = Math.round((DECK[1][1] - ROOF) / STEP_RISE) - 1;
  return Array.from({ length: n }, (_, i): Box[] => {
    const [y0, y1] = [ROOF + i * STEP_RISE, ROOF + (i + 1) * STEP_RISE];
    const out = (n - i) * STEP_RUN;
    return [
      [
        [STEP_X0, y0, z0 - out],
        [STEP_X1, y1, z0],
      ],
      [
        [STEP_X0, y0, z1],
        [STEP_X1, y1, z1 + out],
      ],
    ];
  }).flat();
};

/** Every box of the three buildings. */
export const boxes = (): Box[] => [
  MAST,
  SHED,
  CABINET,
  GENSET_ON,
  GENSET_OUT,
  STACK,
  ...TRANSFORMERS,
  DECK,
  ...steps(),
  TANK,
  ...CRATES,
  SOCK_POST,
];

/** The boxes as ghost brushes: collided with, not drawn by the city (mesh.ts draws them). */
export const buildingBrushes = (): Brush[] =>
  boxes().map(([min, max]) => ({
    min: [...min],
    max: [...max],
    top: TEX.METAL,
    side: TEX.METAL,
    ghost: true,
  }));

/**
 * Puts the buildings into Highline's own definition, in place: its brushes' list gets theirs and
 * its pack under the deck moves (PACK_ON). In place, not a copy, because the bots' mesh (nav/build.ts
 * `w.def === HIGHLINE`, its routes' links) and the city's dressing (highline/dress.ts
 * `def.brushes === HIGHLINE.brushes`) know Highline by identity. Only the tactics page (main.ts)
 * and the shots page with `rts` call it, before any world is built; a test calls the returned
 * function to put Highline back.
 */
export const installBuildings = (def: WorldDef): (() => void) => {
  const [n, packs] = [def.brushes.length, def.packs];
  def.brushes.push(...buildingBrushes());
  def.packs = packs?.map(p => (p.every((v, i) => v === PACK_UNDER[i]) ? [...PACK_ON] : p));
  return () => {
    def.brushes.length = n;
    def.packs = packs;
  };
};
