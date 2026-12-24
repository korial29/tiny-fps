// The page's runner as the Dictator (cfg.boss, the boss fight's PHASE, shared/boss/data.ts): his id
// told to the look (survival/look.ts setBoss()) and his phase to his model (dictator/state.ts). A
// tree from before his model draws the placeholder a match drew: the marine in the champions' gold
// (Renderer.gild()), wearing the whole armour (armourRank(), net.ts).
import type { Renderer } from '../src/client/render';
import { setBoss } from '../src/client/survival/look';

/** The Dictator's model's state where the tree has it (dictator/state.ts). */
const model = Object.values(
  import.meta.glob<{ setPhase: (phase: number) => void }>('../src/client/dictator/state.ts', {
    eager: true,
  }),
)[0];

/** Makes the runner `id` the Dictator in the phase `phase` (1 the throne, 2 the saber, 3 the storm, 4 the bunker). */
export const crown = (rd: Renderer, id: number, phase: number) => {
  setBoss(id);
  if (model) {
    model.setPhase(phase);
  } else {
    (rd as Partial<Renderer>).gild?.(new Set([id]));
  }
};
