// What the hover tip of an offered target says under its name (the main session on the user's
// delegation, 2026-12-18): the kind of match, the foes and their ranks, the capital's prize and the
// streak bonus. Pure: the map only lays the lines out.
import {
  BOTS,
  CAPITAL,
  FACTION_NAMES,
  NEUTRAL,
  RANK_SPREAD,
  streakBonus,
} from '../../../src/client/conquest/data';
import { glyphs } from '../../../src/client/conquest/stars';
import { tierOf } from '../../../src/client/conquest/state';
import type { Conquest } from '../../../src/client/conquest/types';
import { RANK_MAX } from '../../../src/shared/rank/data';

/** The extra lines of an offered target `id`, for a player of rank `rank`. */
export const targetLines = (c: Conquest, id: string, rank: number): string[] => {
  const enemy = c.owners[id] ?? NEUTRAL;
  const mode = enemy == NEUTRAL ? 'deathmatch' : 'ctf';
  const bots = BOTS[mode][tierOf(c)];
  const [lo, hi] = [Math.min(...RANK_SPREAD), Math.max(...RANK_SPREAD)].map(o =>
    Math.max(1, Math.min(RANK_MAX, rank + o)),
  );
  const foes = mode == 'ctf' ? bots / 2 : bots - 1;
  const lines = [
    enemy == NEUTRAL ? 'Mercenaries deathmatch' : `${FACTION_NAMES[enemy]} capture the flag`,
    `${foes} ${foes == 1 ? 'foe' : 'foes'} · rank ${lo == hi ? lo : `${lo}-${hi}`}`,
  ];
  if (enemy != NEUTRAL && CAPITAL[enemy] == id) {
    lines.push('Capital: their faction surrenders');
  }
  const bonus = Math.round(streakBonus(c.streak) * 100);
  if (bonus > 0) {
    lines.push(`+${bonus} % XP (${c.streak} wins in a row)`);
  }
  if (c.stars?.[id]) {
    lines.push(`Best: ${glyphs(c.stars[id])}`);
  }
  return lines;
};
