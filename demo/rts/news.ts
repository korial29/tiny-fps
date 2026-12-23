// The word over the view (page.ts `note`) when a side's last chance comes, its plane and the squad
// brought back with it (the user, 2026-12-22 and 23: both sides are told). Pure but for its clock
// and what it told (news.test.ts).
import { SQUAD_TYPES } from '../../src/shared/tactics/data';
import type { Kinds } from '../../src/shared/tactics/data';
import type { LastChance } from '../../src/shared/tactics/vehicles/types';
import { NEWS_TIME } from './data';

/** A kind has the same name by its index in both sides' `kinds`, whatever their classes (the conquest's armies). */
const wordOf = ({ squad }: LastChance, ours: boolean, kinds: Kinds): string => {
  const name = squad && (kinds[squad.type]?.name ?? '');
  return ours
    ? `<h1>LAST CHANCE</h1>Our plane is here: it covers us on its own.${
        squad ? ` Squad ${squad.n + 1} (${name}) drops in at full strength.` : ''
      }`
    : `<h1>ENEMY PLANE</h1>Their last chance is here: shoot it down.${
        squad ? ` Their ${name} squad drops in too.` : ''
      }`;
};

/** The news to show, '' for none: each of `chances` told to `team`'s page once, for NEWS_TIME seconds; `kinds` its shop's. */
export const createNews = (now = () => performance.now() / 1000) => {
  let told: readonly number[] = [];
  let word = '';
  let till = -Infinity;
  return (chances: readonly LastChance[], team: number, kinds: Kinds = SQUAD_TYPES): string => {
    const come = chances.find(c => !told.includes(c.team));
    // None left: a new match, whose chances are to be told afresh.
    told = chances.map(c => c.team);
    if (come) {
      word = wordOf(come, come.team === team, kinds);
      till = now() + NEWS_TIME;
    }
    return chances.length && now() < till ? word : '';
  };
};
