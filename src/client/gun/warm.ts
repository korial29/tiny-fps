// Every hand-held weapon built at load, never on the frame it first comes to hand (the user,
// 2026-12-18: "evaluate everything relevant to warm up and do it").
import { FLAK_LOAD } from '../../shared/flak/constants';
import { ROCKET_TUBES } from '../../shared/rocket/constants';
import { sword } from '../katana/sword';
import { warmed } from '../gladius/worn';
import { wristBlades, wristHousing } from '../katana/wrist';
import { ID, ORIGIN } from '../render/store';
import type { Pieces } from '../render/store';
import { Verts } from '../verts';
import { capsule } from './ammo';
import { held } from './held';
import { LOW_SHOTS } from './display';
import { CUTS, TAIL } from './rocket/data';
import { REST } from './rocket/cycle';
import type { Cycle } from './rocket/cycle';
import { drawLauncher } from './rocket/draw';
import { lights } from './rocket/screen';
import { shells } from './flak/shells';
import { insulators } from './railgun';

/** The levels a gun is drawn at: 0 far and 1 near (soldier/arms.ts), 1 and 2 in the own hands (body/draw.ts). */
const LODS = [0, 1, 2];
/** The steps of a reload drawn: the battery, cell or shells on their way out and in. */
const SWAPS = Array.from({ length: 21 }, (_, i) => (i ? i / 20 : -1));
const AXES = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
] as [number, number, number][];

/** The launcher's drum turning, its barrels' rockets at every cut (rocket.ts cutOf()). */
const turning = (from: number): Cycle => ({
  ...REST,
  still: false,
  turn: 0.5,
  reach: CUTS.slice(from, from + ROCKET_TUBES).map(c => c + TAIL),
  trough: [CUTS[0] + TAIL],
});

/**
 * The guns of the kinds 0 to 4 (pistol, its Hunter's bronze and its low red, rail gun, rifle,
 * flak), the rocket launcher (5), the katana and the wrist blades, through the same calls a frame
 * makes, into a throwaway Verts: each a step of the renderer's warm-up (render/shots.ts).
 */
export const armsSteps = (): (() => void)[] => [
  ...[0, 1, 2, 3, 4].map(w => () => {
    const out = new Verts();
    const list: Pieces = [];
    for (const lod of LODS) {
      for (const skin of w ? [false] : [false, true]) {
        for (const shots of w || skin ? [undefined] : [LOW_SHOTS + 1, LOW_SHOTS]) {
          for (const swap of SWAPS) {
            out.length = list.length = 0;
            held(out, ORIGIN, ID, lod, 1, undefined, 0, w, 0, {
              list,
              skin,
              shots,
              swap,
              flak: FLAK_LOAD,
            });
          }
        }
      }
      // The rail gun's capsules at each of their 9 levels, its insulators at each heat step.
      for (let l = 0; l <= 8; l++) {
        capsule(lod, l / 8);
      }
      for (let h = 0; h <= 4; h++) {
        insulators(lod, h / 4);
      }
      for (let n = 0; n <= FLAK_LOAD; n++) {
        shells(lod, n);
      }
    }
  }),
  () => {
    const out = new Verts();
    const list: Pieces = [];
    for (const lod of LODS) {
      for (const c of [REST, turning(0), turning(1)]) {
        out.length = list.length = 0;
        drawLauncher(out, ORIGIN, AXES, lod, 1, c, undefined, list);
      }
    }
    for (let n = 0; n <= ROCKET_TUBES; n++) {
      lights(n);
    }
  },
  () => {
    const out = new Verts();
    const list: Pieces = [];
    // The katana far and near (soldier/arms.ts), the wrist blades near, in the own view (body/draw.ts).
    for (const lod of [0, 1]) {
      out.length = list.length = 0;
      sword(out, ORIGIN, AXES, lod, undefined, 1, 1, 0, ID, list);
      wristHousing(out, ORIGIN, ID, lod, list);
      wristBlades(out, ORIGIN, ID, lod, 1, list);
    }
  },
  // The marine's sabre, his bracelet and its shield (gladius/).
  warmed,
];
