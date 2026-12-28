// The neutral look of survival (the user, 2026-11-29): no red, no blue. The scene of a survival room
// draws the runners, the bases, their lights and the HUD in white; the room's teams stay as they are.
import { ZONE_SCORE } from '../../shared/zone/data';
import { OFFICER_DOWNS } from '../../shared/assassination/data';
import { VIP_DOWNS } from '../../shared/vip/data';
import { RULES, TEAM_COLOR } from '../../shared/constants/core';
import { ROLE, roleOf, rolesOf } from '../../shared/kit';
import { TEAM_TINT } from '../../shared/map';
import { FFA, playerColor } from '../../shared/deathmatch';
import type { BossKind } from '../../shared/boss/kinds';
import type { GameMode } from '../../shared/mode';
import { NEUTRAL_COLOR, XENOS, XENO_COLOR } from '../../shared/survival';
import type { Vec3 } from '../mesh';
import type { WorldDef } from '../../shared/world';

/** The brush tint in place of a team's: off white, so that it stays a lit accent in the palette (white is its first, unlit slot). */
export const NEUTRAL_TINT: Vec3 = [0.92, 0.94, 0.96];

let mode: GameMode = 'ctf';

/** The game the scene that mounts next, and the HUD, show: survival and deathmatch wear the neutral look. */
export const setLook = (m: GameMode): void => {
  mode = m;
};

/** The game the scene and the HUD show (setLook()). */
export const lookMode = (): GameMode => mode;

/** What the Game mode panel tells: a mode, or the conquest's escape, a level of its own (docs/ESCAPE.md, 2026-12-28). */
export type Told = GameMode | 'escape';

let told: Told | undefined;

/**
 * The mode the HUD's Game mode panel tells in place of the mode played (TinyFpsOptions.goal):
 * tactics, whose room plays capture the flag under the squads (demo/rts/, 2026-12-21). Unset, the
 * mode played.
 */
export const setTold = (m?: Told): void => {
  told = m;
};

/** The mode the Game mode panel tells (setTold(), else lookMode()). */
export const toldMode = (): Told => told ?? mode;

/** No flag, white bases, neutral map accents: survival and deathmatch. Survival-only things use isSurvival. */
export const isNeutral = (): boolean => mode === 'survival' || mode === 'deathmatch';

/** The flags are played, drawn and marked: capture the flag alone (king of the hill keeps the team colours, not the flags). */
export const hasFlags = (): boolean => mode === 'ctf';

/** King of the hill (zone/): two teams round one zone, no flag. */
export const isZoneLook = (): boolean => mode === 'zone';

/** Assassination (assassination/): red hunts blue's officer, no flag. */
export const isAssassinationLook = (): boolean => mode === 'assassination';

/** Escort (vip/): red walks its VIP to blue's stand, no flag. */
export const isEscortLook = (): boolean => mode === 'escort';

/** The Dictator's fight (boss/): red against him and his guards, his bar at the top, no flag. */
export const isBossLook = (): boolean => mode === 'boss';

/** The xeno horde, its waves, the downed runners' 8 s and the white-and-red teams. */
export const isSurvival = (): boolean => mode === 'survival';

export const isFfa = (): boolean => mode === 'deathmatch';

let limit: number | undefined;

/** The score that wins a team match, as the roster told it (undefined: an older host, the mode's default). */
export const setScoreLimit = (n: number | undefined): void => {
  limit = n;
};

/** The score that wins the match shown: the roster's, else king of the hill's, assassination's, escort's (the VIP's downs) or capture the flag's default. */
export const scoreLimitOf = (): number =>
  limit ??
  (mode === 'zone'
    ? ZONE_SCORE
    : mode === 'assassination'
      ? OFFICER_DOWNS
      : mode === 'escort'
        ? VIP_DOWNS
        : RULES.scoreLimit);

let officer: number | undefined;

/** Assassination: the officer's id as the roster told it; none in other modes or before one is chosen. */
export const setOfficer = (id: number | undefined): void => {
  officer = id;
};

/** The officer's id (setOfficer()), or undefined. */
export const officerId = (): number | undefined => officer;

let boss: number | undefined;
let chief: BossKind = 'dictator';

/** A boss's fight: his id as the roster told it, and who he is; none in other modes or before he comes in. */
export const setBoss = (id: number | undefined, kind: BossKind = 'dictator'): void => {
  [boss, chief] = [id, kind];
};

/** The Dictator's id (setBoss()), or undefined, in another boss's fight too: his model, his sounds and his drawings ask it. */
export const bossId = (): number | undefined => (chief === 'dictator' ? boss : undefined);

/** The Jarl's id (setBoss()), or undefined. */
export const jarlId = (): number | undefined => (chief === 'jarl' ? boss : undefined);

/** The Dreadnought's id (setBoss()), or undefined. */
export const dreadId = (): number | undefined => (chief === 'dreadnought' ? boss : undefined);

/** Kazehime's id (setBoss()), or undefined. */
export const kazeId = (): number | undefined => (chief === 'kazehime' ? boss : undefined);

/** Who is fought (setBoss()): the Dictator till the page or the roster says another. */
export const chiefTold = (): BossKind => chief;

/** The id of the boss fought, whoever he is, or undefined. */
export const foughtId = (): number | undefined => boss;

let zoneAt: [number, number, number] | undefined;

/** King of the hill: the zone's foot as the roster told it; none in other modes or from an older host. */
export const setZoneAt = (at: [number, number, number] | undefined): void => {
  zoneAt = at;
};

/** The zone to draw and mark: its foot (the roster's) and who holds it (`holder`, Snapshot.zone); none until both are known. */
export const zoneHeld = (holder: number | undefined) =>
  holder === undefined || !zoneAt ? undefined : { at: zoneAt, holder };

let wave = 0;

/** Survival's wave as the last roster told it: 0 before the first. */
export const setWave = (n: number): void => {
  wave = n;
};

export const waveOf = (): number => wave;

/**
 * The classes a person may pick on the map: in survival the xeno is the bots' alone. With
 * `lock`, the one class he plays.
 */
export const offered = (def: WorldDef, lock?: number): number[] => {
  const all = rolesOf(def).filter(r => !isSurvival() || r != ROLE.XENO);
  if (lock === undefined) {
    return all;
  }
  // Locked (TinyFpsOptions.lockRole): the one class, as the map plays it (the moon's astronaut), or
  // the map's default where the mode keeps the class out (the xeno in survival).
  const own = roleOf(lock, def);
  return [all.includes(own) ? own : all[0]];
};

/** A team's CSS colour: in survival white for the humans, red for the xenos, in deathmatch the player's own. */
export const teamColor = (team: number): string =>
  mode === 'deathmatch'
    ? team >= FFA
      ? playerColor(team)
      : NEUTRAL_COLOR
    : mode === 'survival'
      ? team === XENOS
        ? XENO_COLOR
        : NEUTRAL_COLOR
      : TEAM_COLOR[team];

/** A team's brush tint, the neutral one in survival. */
export const teamTint = (team: number): Vec3 => (isNeutral() ? NEUTRAL_TINT : TEAM_TINT[team]);

const team = (t: Vec3 | undefined): boolean => !!t && TEAM_TINT.some(k => `${k}` === `${t}`);
const copies = new WeakMap<WorldDef, WorldDef>();

/**
 * The map as the scene draws it: in survival a copy whose team-tinted brushes and props wear the
 * neutral tint. The room's own definition, the host tab's too, is never touched.
 */
export const looked = (def: WorldDef): WorldDef => {
  if (!isNeutral()) {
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
