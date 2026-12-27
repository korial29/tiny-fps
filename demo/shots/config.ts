// The page's parameters (cfg=...) and what is read from them alone.
import { setLook } from '../../src/client/survival/look';
import { ROLE } from '../../src/shared/kit';
import type { Config } from '../shots-types';
import { KIND } from '../shots-survival';

export const cfg: Config = JSON.parse(new URLSearchParams(location.search).get('cfg') ?? '{}');
if (!KIND) {
  // A tree from before the crawlers draws the runner alone.
  cfg.kind = cfg.latch = cfg.rise = undefined;
}

if (cfg.role && (cfg.mode === 'survival' || cfg.mode === 'deathmatch')) {
  // A runner in a mode without team colours wears its look, as in a match.
  setLook(cfg.mode);
}

export const ROLES: Record<string, number> = {
  marine: ROLE.MARINE,
  ninja: ROLE.NINJA,
  astro: ROLE.ASTRONAUT,
  xeno: ROLE.XENO,
  hunter: ROLE.HUNTER,
};
/** The `zap`, `duel` or `glory` foe's class. */
export const foeRole = ROLES[(cfg.duel ?? cfg.zap ?? cfg.glory)?.role ?? ''] ?? ROLE.MARINE;
/** The runner's class at the reset: `cfg.role`, absent for an empty map. */
export const role0 = cfg.role === undefined ? undefined : (ROLES[cfg.role] ?? ROLE.MARINE);
export const mapKey = cfg.map ?? (role0 === ROLE.ASTRONAUT ? 'tranquility' : 'highline');
export const color = cfg.color ?? '#e23b3b';
export const w = cfg.w ?? 800;
export const h = cfg.h ?? 450;
