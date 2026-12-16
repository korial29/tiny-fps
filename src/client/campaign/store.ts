// The campaign kept in the browser (the user, 2026-12-16): a return to the page goes on where it
// was left. Anything unreadable is no campaign at all.
import { CLASSES, LIVES, SKILLS, STAGES } from './data';
import type { Campaign } from './state';

const KEY = 'tiny-fps-campaign';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const whole = (v: unknown, lo: number, hi: number): v is number =>
  Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

/** A saved value that is a campaign, else undefined. */
export const parse = (v: unknown): Campaign | undefined => {
  const c = v as Partial<Campaign> | null;
  if (
    !c ||
    typeof c != 'object' ||
    !CLASSES.includes(c.role as number) ||
    !whole(c.skill, 0, SKILLS - 1) ||
    !whole(c.stage, 0, STAGES.length) ||
    !whole(c.lives, 0, LIVES) ||
    !Array.isArray(c.results) ||
    !c.results.every(r => r && whole(r.stage, 0, STAGES.length - 1) && typeof r.won == 'boolean')
  ) {
    return undefined;
  }
  const { role, skill, stage, lives, results } = c as Campaign;
  return { role, skill, stage, lives, results: results.map(r => ({ stage: r.stage, won: r.won })) };
};

// The storage is reached inside each try: a page whose site data is blocked throws on `localStorage` itself.
export const load = (store?: Store): Campaign | undefined => {
  try {
    return parse(JSON.parse((store ?? localStorage).getItem(KEY) ?? 'null'));
  } catch {
    return undefined;
  }
};

export const save = (c: Campaign, store?: Store) => {
  try {
    (store ?? localStorage).setItem(KEY, JSON.stringify(c));
  } catch {
    // No storage (a private window): the campaign lasts as long as the page.
  }
};

/** Forgets the campaign: a new one picks its class again. */
export const clear = (store?: Store) => {
  try {
    (store ?? localStorage).removeItem(KEY);
  } catch {
    // No storage: nothing kept.
  }
};
