// The level of detail (the user, 2026-12-28): the Options tab's Details list, kept for the next visit;
// High by default (details/data.ts, which says what each level draws). `?detail=low|medium|high`
// forces one for the visit, not kept.
import { DETAILS, DETAIL_DEFAULT } from '../details/data';
import type { Detail } from '../details/data';

const STORE = 'tiny-fps:detail';

const isDetail = (v: string | null): v is Detail =>
  (DETAILS as readonly (string | null)[]).includes(v);

/** Storage throws when blocked, or is absent: none then. */
const stored = () => {
  try {
    return localStorage.getItem(STORE);
  } catch {
    return null;
  }
};

/** The visit's forced level (?detail=), then the kept one, else High. */
const first = (): Detail => {
  const v = new URLSearchParams(globalThis.location?.search).get('detail');
  const kept = stored();
  return isDetail(v) ? v : isDetail(kept) ? kept : DETAIL_DEFAULT;
};

let current = first();
const watchers = new Set<(detail: Detail) => void>();

/** The level drawn. */
export const detail = () => current;

/** Sets the level, keeps the choice and tells the watchers; a name not in DETAILS is ignored. */
export const setDetail = (next: Detail) => {
  if (!isDetail(next)) {
    return;
  }
  current = next;
  try {
    localStorage.setItem(STORE, next);
  } catch {
    // Not kept.
  }
  watchers.forEach(w => w(next));
};

/** Calls `watch` on every change; returns the way to stop. */
export const onDetail = (watch: (detail: Detail) => void) => {
  watchers.add(watch);
  return () => void watchers.delete(watch);
};
