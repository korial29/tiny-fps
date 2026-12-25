// The page's runner as the Dictator (cfg.boss, the boss fight's PHASE, shared/boss/data.ts): his id
// told to the look (survival/look.ts setBoss()) and his phase to his model (dictator/state.ts). A
// tree from before his model draws the placeholder a match drew: the marine in the champions' gold
// (Renderer.gild()), wearing the whole armour (armourRank(), net.ts).
import type { Renderer } from '../src/client/render';
import type { Move } from '../src/client/pose/report/moves';
import type { executioner } from '../src/client/pose/report/execution';
import { victim } from '../src/client/pose/report/jarl';
import { jarlFights } from './shots-jarl';
import { setBoss } from '../src/client/survival/look';
import type { PlayerState } from '../src/shared/types';
import type { World } from '../src/shared/world';

/** The Dictator's model's state where the tree has it (dictator/state.ts). */
const model = Object.values(
  import.meta.glob<{
    setPhase: (phase: number) => void;
    setAct?: (act: number, left: number) => void;
  }>('../src/client/dictator/state.ts', { eager: true }),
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

/** Who executes him in a report's move, where the tree has it (pose/report/execution.ts). */
const exec = Object.values(
  import.meta.glob<{ KILLER: number; executioner: typeof executioner }>(
    '../src/client/pose/report/execution.ts',
    { eager: true },
  ),
)[0];
/** His killer's id. */
export const KILLER = exec?.KILLER ?? 9;

/** The played move `m`'s acts and its killer (Move.acts, Move.killer) for the runner `p`: `step` after each physics tick. */
export const fought = (m: Move, p: PlayerState, world: World) => {
  const grabbed = m.jarl?.held;
  const other =
    grabbed !== undefined
      ? victim(p, m.jarl!, world)
      : m.killer && exec?.executioner(p, m.killer.blade, m.killer.from, world);
  model?.setAct?.(0, 0);
  return {
    others: other ? [other.me] : [],
    /** The other one's class: the red the Jarl holds; else a marine. */
    role: grabbed,
    step: (k: number) => {
      if (m.jarl) {
        jarlFights(p, m.jarl, k);
      }
      other?.step(k);
      if (m.acts) {
        model?.setAct?.(...m.acts(k));
      }
    },
  };
};
