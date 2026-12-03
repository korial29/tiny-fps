// The neutral look of survival (the user, 2026-11-29): no red, no blue. The scene of a survival room
// draws the runners, the bases, their lights and the HUD in white; the room's teams stay as they are.
import { TEAM_COLOR } from '../../shared/constants/core';
import { ROLE, rolesOf } from '../../shared/kit';
import { TEAM_TINT } from '../../shared/map';
import { NEUTRAL_COLOR, XENOS, XENO_COLOR } from '../../shared/survival';
import type { Vec3 } from '../mesh';
import type { WorldDef } from '../../shared/world';

/** The brush tint in place of a team's: off white, so that it stays a lit accent in the palette (white is its first, unlit slot). */
export const NEUTRAL_TINT: Vec3 = [0.92, 0.94, 0.96];

let neutral = false;

/** The scene that mounts next, and the HUD, wear the neutral look (or the team colours again). */
export const setNeutral = (on: boolean): void => {
  neutral = on;
};

export const isNeutral = (): boolean => neutral;

let wave = 0;

/** Survival's wave as the last roster told it: 0 before the first. */
export const setWave = (n: number): void => {
  wave = n;
};

export const waveOf = (): number => wave;

/** The classes a person may pick on the map: in survival the xenomorph is the bots' alone. */
export const offered = (def: WorldDef): number[] =>
  rolesOf(def).filter(r => !neutral || r != ROLE.XENO);

/** A team's CSS colour: in survival white for the humans, red for the xenomorphs. */
export const teamColor = (team: number): string =>
  neutral ? (team === XENOS ? XENO_COLOR : NEUTRAL_COLOR) : TEAM_COLOR[team];

/** A team's brush tint, the neutral one in survival. */
export const teamTint = (team: number): Vec3 => (neutral ? NEUTRAL_TINT : TEAM_TINT[team]);

const team = (t: Vec3 | undefined): boolean => !!t && TEAM_TINT.some(k => `${k}` === `${t}`);
const copies = new WeakMap<WorldDef, WorldDef>();

/**
 * The map as the scene draws it: in survival a copy whose team-tinted brushes and props wear the
 * neutral tint. The room's own definition, the host tab's too, is never touched.
 */
export const looked = (def: WorldDef): WorldDef => {
  if (!neutral) {
    return def;
  }
  let out = copies.get(def);
  if (!out) {
    out = {
      ...def,
      brushes: def.brushes.map(b => (team(b.tint) ? { ...b, tint: NEUTRAL_TINT } : b)),
      ...(def.tints ? { tints: def.tints.map(t => (team(t) ? NEUTRAL_TINT : t)) } : {}),
    };
    copies.set(def, out);
  }
  return out;
};
