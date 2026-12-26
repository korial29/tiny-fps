// The page's parameters (cfg=...) and what is read from them alone.
import { ROLE } from '../../src/shared/kit';
import type { Config } from '../shots-types';
import { KIND } from '../shots-survival';

export const cfg: Config = JSON.parse(new URLSearchParams(location.search).get('cfg') ?? '{}');
if (!KIND) {
  // A tree from before the crawlers draws the runner alone.
  cfg.kind = cfg.latch = cfg.rise = undefined;
}

export const ROLES: Record<string, number> = {
  marine: ROLE.MARINE,
  ninja: ROLE.NINJA,
  astro: ROLE.ASTRONAUT,
  xeno: ROLE.XENO,
  hunter: ROLE.HUNTER,
};
/** The `zap` or `duel` foe's class. */
export const foeRole = ROLES[(cfg.duel ?? cfg.zap)?.role ?? ''] ?? ROLE.MARINE;
/** The runner's class at the reset: `cfg.role`, absent for an empty map. */
export const role0 = cfg.role === undefined ? undefined : (ROLES[cfg.role] ?? ROLE.MARINE);
export const mapKey = cfg.map ?? (role0 === ROLE.ASTRONAUT ? 'tranquility' : 'highline');
export const color = cfg.color ?? '#e23b3b';
export const w = cfg.w ?? 800;
export const h = cfg.h ?? 450;
