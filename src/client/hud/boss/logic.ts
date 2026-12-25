// What a boss's bar says (hud/boss/view.ts draws it): a segment for each phase's bar (the past
// ones empty, his own draining, the next ones full), one line on what he does and what to do about
// it, and whether he hunts this player. No DOM.
import { barOf } from '../../../shared/boss';
import { ACT, PHASE, WAVES } from '../../../shared/boss/data';
import { bossIn } from '../../../shared/boss/kinds';
import type { BossState } from '../../../shared/types';
import {
  ACT_LINES,
  BROKEN_LINE,
  HELD_LINE,
  HUNT_LINE,
  PHASE_NAMES,
  barred,
  holdsLine,
} from './data';

/** The bar's state, as the view writes it. */
export interface BossLine {
  /** The share of each phase's bar left, 0 to 1 (barred()'s order). */
  fills: number[];
  /** Nothing hurts him: on his throne, roaring, rising. */
  shield: boolean;
  /** He may be executed. */
  broken: boolean;
  /** This player is his mark. */
  hunted: boolean;
  /** The line under the bar. */
  text: string;
}

/** Whether he is after the player `you` now: his mark, while he is on the hunt, with saber or lightning, the Jarl in both his phases. */
export const hunts = (b: BossState, you: number): boolean =>
  b.foe >= 0 &&
  b.foe === you &&
  (b.phase === PHASE.SABER ||
    b.phase === PHASE.STORM ||
    b.phase === PHASE.HUNT ||
    b.phase === PHASE.RAGE) &&
  b.act !== ACT.KNEEL &&
  b.act !== ACT.BROKEN &&
  b.act !== ACT.RISE;

const lineOf = (
  b: BossState,
  hunted: boolean,
  you: number,
  nameOf: (id: number) => string,
): string => {
  const held = b.jarl?.held;
  if (held) {
    return held.id === you ? HELD_LINE : holdsLine(nameOf(held.id));
  }
  if (b.act === ACT.BROKEN) {
    return BROKEN_LINE;
  }
  if (b.phase === PHASE.THRONE) {
    const guards = `${b.left} GUARD${b.left === 1 ? '' : 'S'} LEFT`;
    return `${PHASE_NAMES[b.phase]} · WAVE ${b.wave}/${WAVES.length} · ${guards}`;
  }
  if (hunted && b.act === ACT.FIGHT) {
    return HUNT_LINE;
  }
  const act = ACT_LINES[b.act];
  if (act) {
    return act;
  }
  return `${PHASE_NAMES[b.phase] ?? ''} · ${b.hp}/${barOf(b.phase)}`;
};

/** The bar of the fight `b`, as the player `you` reads it, `nameOf` the players' names. */
export const bossLine = (
  b: BossState,
  you = -1,
  nameOf: (id: number) => string = () => 'A MATE',
): BossLine => {
  const kind = bossIn(b.phase) ?? 'dictator';
  const hunted = hunts(b, you);
  return {
    fills: barred(kind).map(phase =>
      b.phase > phase ? 0 : b.phase < phase ? 1 : Math.max(0, Math.min(1, b.hp / barOf(phase))),
    ),
    shield: b.phase === PHASE.THRONE || b.act === ACT.RISE || b.act === ACT.ROAR,
    broken: b.act === ACT.BROKEN,
    hunted,
    text: lineOf(b, hunted, you, nameOf),
  };
};
