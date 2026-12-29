// The sun's shadows (2026-12-28): the Options tab's Shadows list, kept for the next visit; Fine
// by default (the user, 2026-12-29; render/cascade/levels.ts). `?shadows=standard|fine` forces one for the visit, not kept.
import { SHADOW_DEFAULT, SHADOW_LEVELS } from '../render/cascade/levels';
import type { ShadowLevel } from '../render/cascade/levels';
import { createSetting } from './setting';

/** The choice, and Auto's pick under it (auto/). */
export const SHADOWS = createSetting<ShadowLevel>(
  SHADOW_LEVELS,
  'tiny-fps:shadows',
  'shadows',
  SHADOW_DEFAULT,
);

/** The level drawn. */
export const shadows = SHADOWS.value;
/** Sets the level, keeps the choice and tells the watchers; a name not in SHADOW_LEVELS is ignored. */
export const setShadows = SHADOWS.set;
/** Calls `watch` on every change; returns the way to stop. */
export const onShadows = SHADOWS.watch;
