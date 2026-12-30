// The level of detail (the user, 2026-12-28): the Options tab's Details list, kept for the next visit;
// High by default (details/data.ts, which says what each level draws). `?detail=low|medium|high|ultra`
// forces one for the visit, not kept.
import { DETAILS, DETAIL_DEFAULT } from '../details/data';
import type { Detail } from '../details/data';
import { createSetting } from './setting';

/** The choice, and Auto's pick under it (auto/). */
export const DETAIL = createSetting<Detail>(DETAILS, 'tiny-fps:detail', 'detail', DETAIL_DEFAULT);

/** The level drawn. */
export const detail = DETAIL.value;
/** Sets the level, keeps the choice and tells the watchers; a name not in DETAILS is ignored. */
export const setDetail = DETAIL.set;
/** Calls `watch` on every change; returns the way to stop. */
export const onDetail = DETAIL.watch;
