// The word over the view (page.ts `note`) when a side's last chance's plane comes (the user,
// 2026-12-22: both sides are told). Pure but for its clock and what it told (news.test.ts).
import { NEWS_TIME } from './data';

const OURS = '<h1>LAST CHANCE</h1>Our plane is here: it covers us on its own.';
const THEIRS = '<h1>ENEMY PLANE</h1>Their last chance is here: shoot it down.';

/** The news to show, '' for none: each side in `planes` told to `team`'s page once, for NEWS_TIME seconds. */
export const createNews = (now = () => performance.now() / 1000) => {
  let told: readonly number[] = [];
  let word = '';
  let till = -Infinity;
  return (planes: readonly number[], team: number): string => {
    const come = planes.find(t => !told.includes(t));
    // None left: a new match, whose planes are to be told afresh.
    told = [...planes];
    if (come !== undefined) {
      word = come === team ? OURS : THEIRS;
      till = now() + NEWS_TIME;
    }
    return planes.length && now() < till ? word : '';
  };
};
