// What the hover tip of an offered target says under its name (the main session on the user's
// delegation, 2026-12-18): the kind of match, the foes and their ranks, the capital's prize and the
// streak bonus. Pure: the map only lays the lines out.
import {
  BOTS,
  CAPITAL,
  POOLS,
  FACTION_NAMES,
  NEUTRAL,
  RANK_SPREAD,
  streakBonus,
  capitalMode,
} from '../../../src/client/conquest/data';
import { glyphs } from '../../../src/client/conquest/stars';
import { poolOn } from '../../../src/client/conquest/enemy';
import type { Conquest, Mission } from '../../../src/client/conquest/types';
import { BOSSES } from '../../../src/shared/boss/kinds';
import { RANK_MAX } from '../../../src/shared/rank/data';

/** A mode in a tip's words. */
const MODE_WORDS: Record<Mission, string> = {
  ctf: 'capture the flag',
  deathmatch: 'deathmatch',
  survival: 'survival',
  zone: 'zone',
  assassination: 'assassination',
  escort: 'escort',
  // The one boss an attack plays: the Dictator's fight is the palace's.
  boss: 'the Jarl',
  assault: 'the landing',
  tactics: 'tactics',
  offensive: 'offensive',
};

/** The extra lines of an offered target `id`, for a player of rank `rank`. */
export const targetLines = (c: Conquest, id: string, rank: number): string[] => {
  const enemy = c.owners[id] ?? NEUTRAL;
  // The modes the attack may draw (state.ts attack()), the last played one left out when another
  // is possible: a neutral land says both until the pick, a rival's capture the flag or assassination (a
  // capital's only capture the flag, the Jarl on Landfall's).
  const fresh = (all: readonly Mission[]) => {
    const pool = poolOn(all, id);
    return pool.some(m => m != c.lastMode) ? pool.filter(m => m != c.lastMode) : pool;
  };
  const modes: readonly Mission[] =
    enemy == NEUTRAL
      ? fresh(POOLS.neutral)
      : CAPITAL[enemy] == id
        ? [capitalMode(id)]
        : fresh(POOLS.rival);
  const foes = [
    ...new Set(
      // The offensive's foes are squads (offensive/army.ts): the other modes' bots are counted.
      modes.flatMap(m => (m == 'offensive' ? [] : m == 'deathmatch' ? BOTS[m] - 1 : BOTS[m] / 2)),
    ),
  ].sort((x, y) => x - y);
  const count = foes.length > 1 ? `${foes[0]}-${foes.at(-1)}` : `${foes[0]}`;
  const [lo, hi] = [Math.min(...RANK_SPREAD), Math.max(...RANK_SPREAD)].map(o =>
    Math.max(1, Math.min(RANK_MAX, rank + o)),
  );
  const lines = [
    enemy == NEUTRAL
      ? `Mercenaries ${modes.map(m => MODE_WORDS[m]).join(' or ')}`
      : `${FACTION_NAMES[enemy]} ${modes.map(m => MODE_WORDS[m]).join(' or ')}`,
    // A boss has no rank and no squad: one foe, and the allies the player brings.
    modes.includes('boss')
      ? `1 boss · ${BOSSES.jarl.reds - 1} allies at your side`
      : `${count} ${foes.at(-1) == 1 ? 'foe' : 'foes'} · rank ${lo == hi ? lo : `${lo}-${hi}`}`,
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
