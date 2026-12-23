// The open maps of the tactics mode (the user, 2026-12-22: large spaces to walk, no parkour), drawn
// from a seed, the same for the room and every page: a plan (plan.ts) laid on cells (raster.ts),
// its gardens and cover (gardens.ts, clumps.ts), built by its map key's setting (highline/, seraph/, moon/, beach/) and checked (check.ts). In the
// generators' lazy chunk. No DOM, no Node API.
import { tacticsFor } from '../../tactics/buildings/site/brushes';
import type { WorldDef } from '../../world';
import { draws } from '../random';
import { BEACH_OPEN } from './beach';
import { refuse } from './check';
import { strew } from './clumps';
import { KEPT, SEEDS } from './data';
import { plant } from './gardens';
import { HIGHLINE_OPEN } from './highline';
import { MOON_OPEN } from './moon';
import { kindsOf, planOf } from './plan';
import { lay } from './raster';
import { SERAPH_OPEN } from './seraph';
import type { Kind, Laid, Setting } from './types';

/** The setting of each map key that has one. */
const SETTINGS: Record<string, Setting> = {
  highline: HIGHLINE_OPEN,
  landfall: BEACH_OPEN,
  seraphfall: SERAPH_OPEN,
  tranquility: MOON_OPEN,
};

/** One draw, unchecked: its plan (`kind` when asked, for the tests) and its map without the buildings. */
export const drawn = (key: string, seed: number, kind?: Kind): { plan: Laid; def: WorldDef } => {
  const d = draws(seed);
  const setting = SETTINGS[key];
  const shape = planOf(d, setting.plans, kind);
  const plan = lay(setting.carve?.(d, shape) ?? shape);
  plant(d, plan);
  setting.sow?.(d, plan);
  strew(d, plan, setting.clumps, setting.gap);
  return { plan, def: setting.build(plan, d) };
};

const kept = new Map<string, { plan: Laid; def: WorldDef } | undefined>();

/** The first draw from `seed` that passes refuse(), with its plan; none for a key without a setting. */
export const openPlan = (key: string, seed: number) => {
  if (!Object.hasOwn(SETTINGS, key)) {
    return undefined;
  }
  const at = `${key}:${seed >>> 0}`;
  if (kept.has(at)) {
    return kept.get(at);
  }
  // The plan is the seed's own, whatever its draws come to, so that every plan is played as often.
  const kind = draws(seed).pick(kindsOf(SETTINGS[key].plans));
  let out: { plan: Laid; def: WorldDef } | undefined;
  for (let k = 0; k < SEEDS && !out; k++) {
    const m = drawn(key, (seed + k * 0x9e3779b9) >>> 0, kind);
    out = refuse(m.plan, tacticsFor(key, m.def)).length ? undefined : m;
  }
  if (kept.size >= KEPT) {
    kept.delete(kept.keys().next().value!);
  }
  kept.set(at, out);
  return out;
};

/** The open map of `key` from `seed`, the same object while it is kept; none when it has no setting or no draw passes. */
export const openOf = (key: string, seed: number): WorldDef | undefined => openPlan(key, seed)?.def;
