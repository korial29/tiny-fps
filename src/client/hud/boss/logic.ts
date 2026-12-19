// What the Dictator's bar says (hud/boss/view.ts draws it): his health's share, the mark where he
// falls back to his bunker, his phase, and on his throne the wave and the guards left instead of a
// health that nothing can touch. No DOM.
import { BUNKER_HP } from '../../../shared/boss';
import { BOSS_HP, PHASE, WAVES } from '../../../shared/boss/data';
import type { BossState } from '../../../shared/types';
import { PHASE_NAMES } from './data';

/** The bar's state, as the view writes it. */
export interface BossLine {
  /** His health's share, 0 to 1. */
  fill: number;
  /** Where the bar is marked, a share: the bunker's threshold (BUNKER_HP). */
  mark: number;
  /** He takes no damage: on his throne. */
  shield: boolean;
  /** The line under the bar. */
  text: string;
}

/** The mark of the bunker on the bar: BUNKER_HP of BOSS_HP. */
export const BUNKER_MARK = BUNKER_HP / BOSS_HP;

/** The bar of the fight `b`. */
export const bossLine = (b: BossState): BossLine => {
  const fill = Math.max(0, Math.min(1, b.hp / BOSS_HP));
  const phase = PHASE_NAMES[b.phase] ?? '';
  if (b.phase === PHASE.THRONE) {
    const guards = `${b.left} GUARD${b.left === 1 ? '' : 'S'} LEFT`;
    return {
      fill,
      mark: BUNKER_MARK,
      shield: true,
      text: `${phase} · WAVE ${b.wave}/${WAVES.length} · ${guards}`,
    };
  }
  return { fill, mark: BUNKER_MARK, shield: false, text: `${phase} · ${b.hp}/${BOSS_HP}` };
};
