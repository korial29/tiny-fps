// Where and when a player put down comes back in capture the flag and deathmatch (the user,
// 2026-12-23). The places are the host's alone (room/haven.ts): the client cannot tell where the
// foes are. This file is light: the client reads the wait for its HUD without the bots' mesh.
import { TICK_HZ } from '../constants/core';
import { isDeathmatch } from '../deathmatch';
import type { Kit } from '../kit';
import { modeOf } from '../mode';
import type { Rules } from '../types';
import type { WorldDef } from '../world';
import { RESPAWN_DOWN } from './data';

/** Whether the room's downed come back in their camp, far from the flag (World.camps): capture the flag. */
export const hasCamps = (rules: Pick<Rules, 'mode'>, def: Pick<WorldDef, 'assault'>): boolean =>
  modeOf(rules.mode) === 'ctf' && !def.assault;

/** Whether the room's downed lie RESPAWN_DOWN: capture the flag and deathmatch. */
export const isLong = (rules: Pick<Rules, 'mode'>, def: Pick<WorldDef, 'assault'>): boolean =>
  isDeathmatch(rules) || hasCamps(rules, def);

/** Ticks a player of `kit` lies there, seraphfall's bonus (Kit.early) taken off. */
export const lyingTicks = (kit: Pick<Kit, 'early'>): number =>
  RESPAWN_DOWN * TICK_HZ - (kit.early ?? 0);
