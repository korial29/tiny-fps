// The buildings' collision (data.ts): ghost brushes under the drawn mesh (mesh.ts), so players,
// bots, shots and the cover finder (cover.ts, which reads the world's brushes) meet them. Added to
// Highline on the tactics page alone (match.ts, shots.ts with `rts`): the map of every other mode
// keeps its own brushes. Pure, no DOM (buildings.test.ts).
import { TEX } from '../../../src/shared/types';
import type { Brush, WorldDef } from '../../../src/shared/world';
import {
  CABINET,
  CRATES,
  DECK,
  GENSET,
  GENSET_ON,
  GENSET_OUT,
  MAST,
  PACK_ON,
  PACK_UNDER,
  ROOF,
  SOCK_POST,
  SHED,
  STACKS,
  STEP_RISE,
  STEP_RUN,
  STEP_X0,
  STEP_X1,
  TANK,
  TRANSFORMERS,
  YARD,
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

/**
 * Each building's boxes, A, B, C: on Highline (`form` -1), B's on the dais, its far end and yard
 * on the plaza; else in that form on a generated Highline's flat floor (site/data.ts FORMS): B's
 * genset whole, with its switchgear (0) or without (1); C with its tank (0) or without (1).
 */
export const boxesOf = (i: number, form = -1): Box[] =>
  i === 0
    ? [MAST, SHED, CABINET]
    : i === 1
      ? form < 0
        ? [GENSET_ON, GENSET_OUT, ...STACKS, ...TRANSFORMERS, ...YARD]
        : [GENSET, ...STACKS, ...(form === 0 ? TRANSFORMERS : [])]
      : [DECK, ...steps(), ...(form === 1 ? [] : [TANK]), ...CRATES, SOCK_POST];

/** Every box of the three buildings on Highline. */
export const boxes = (): Box[] => [0, 1, 2].flatMap(i => boxesOf(i));

/** A box as a ghost brush: collided with, not drawn by the city (mesh.ts draws it). */
export const ghostOf = ([min, max]: Box): Brush => ({
  min: [...min],
  max: [...max],
  top: TEX.METAL,
  side: TEX.METAL,
  ghost: true,
});

/** The boxes as ghost brushes: collided with, not drawn by the city (mesh.ts draws them). */
export const buildingBrushes = (): Brush[] => boxes().map(ghostOf);

/**
 * Highline with the buildings: a definition of its own (`of` Highline, so the bots' routes and the
 * city's dressing take it as Highline, world.ts ownOf()), its brushes Highline's and theirs, its
 * pack under the deck moved (PACK_ON). Highline itself is left as it is: the tactics page hands
 * this one to its room and its game (match.ts), the shots page with `rts` builds it (shots.ts).
 */
export const withBuildings = (def: WorldDef): WorldDef => ({
  ...def,
  of: def,
  brushes: [...def.brushes, ...buildingBrushes()],
  packs: def.packs?.map(p => (p.every((v, i) => v === PACK_UNDER[i]) ? [...PACK_ON] : p)),
});

const built = new WeakMap<WorldDef, WorldDef>();
/** withBuildings() of `def`, built once: one identity for the room, the game and the tests. */
export const tacticsOf = (def: WorldDef): WorldDef => {
  let out = built.get(def);
  if (!out) {
    built.set(def, (out = withBuildings(def)));
  }
  return out;
};
