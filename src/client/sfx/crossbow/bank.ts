// The repeating crossbow's sounds by their id, rendered once a page by the guns' renderer (guns/render.ts) from data.ts,
// and banked with the marine's guns' as the match loads (guns/bank.ts).
import { level } from '../air';
import { glued } from '../glue';
import { once } from '../guns/once';
import { renderGun, takeSeed } from '../guns/render';
import type { Recipe } from '../guns/types';
import { CROSSBOW_IDS as ID } from './ids';
import { DRAWN, HIT, HOME, MIX, OUT, READY, SHOT, THUD } from './data';

const mixed = (r: Recipe, seed: number, [glue, peak]: readonly [number, number]) =>
  level(glued(level(renderGun(r, seed), 1), glue), peak);

const SHOTS = [ID.CROSSBOW_SHOT, ID.CROSSBOW_SHOT_B, ID.CROSSBOW_SHOT_C, ID.CROSSBOW_SHOT_D];

const ALL = new Map<number, () => Float32Array>([
  ...SHOTS.map((id, i) => [id, () => mixed(SHOT, takeSeed(4500, i), MIX.shot)] as const),
  [ID.CROSSBOW_HIT, () => mixed(HIT, 5500, MIX.hit)],
  [ID.CROSSBOW_THUD, () => mixed(THUD, 5501, MIX.thud)],
  [ID.CROSSBOW_OUT, () => mixed(OUT, 5502, MIX.out)],
  [ID.CROSSBOW_HOME, () => mixed(HOME, 5503, MIX.home)],
  [ID.CROSSBOW_READY, () => mixed(READY, 5504, MIX.ready)],
  [ID.CROSSBOW_DRAWN, () => mixed(DRAWN, 5505, MIX.drawn)],
]);

export const CROSSBOW_SOUNDS: readonly number[] = [...ALL.keys()];
export const crossbowSamples = once(ALL);
