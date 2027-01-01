// The bosses' bar's numbers and words (hud/boss/; the bar asked by the main session, 2026-12-19;
// a segment for each phase's bar and the line on what he does, the user's new fight, 2026-12-24).
import { ACT, PHASE } from '../../../shared/boss/data';
import { BOSSES, BOSS_KINDS } from '../../../shared/boss/kinds';
import type { BossKind } from '../../../shared/boss/kinds';

/** The name over each boss's bar. */
export const NAMES: Readonly<Record<BossKind, string>> = {
  dictator: 'The Dictator',
  jarl: 'The Jarl',
  dreadnought: 'The Dreadnought',
  kazehime: 'Kazehime',
};

/** The bar of the chief of the Dictator's guards (docs/CAVES.md "The chief"; the user, 2026-12-30: "a visible health bar in yellow"). */
export const GUARD_BAR = { name: 'Captain of the Guard', color: '#ffe11f' } as const;

/** In its place while he hunts this player, and the rest of the warning. */
export const HUNTED = 'Hunting you';

/** What each PHASE is called under the bar. */
export const PHASE_NAMES: Readonly<Record<number, string>> = {
  [PHASE.THRONE]: 'ON HIS THRONE',
  [PHASE.SABER]: 'THE SABER',
  [PHASE.STORM]: 'THE STORM',
  [PHASE.SHELL]: 'THE STONE SHELL',
  [PHASE.HUNT]: 'THE HUNT',
  [PHASE.RAGE]: 'THE RAGE',
  [PHASE.FORTRESS]: 'THE FORTRESS',
  [PHASE.CORE]: 'THE CORE',
  [PHASE.SUMMONING]: 'THE SUMMONING',
  [PHASE.EYE]: 'THE EYE OF THE CYCLONE',
};

/** The phases of `kind` with a bar, a segment each, in their order. */
export const barred = (kind: BossKind): number[] =>
  BOSSES[kind].phases.filter(p => p !== PHASE.THRONE);

/** The most segments a boss has: as many are made, the others hidden. */
export const SEGMENTS = Math.max(...BOSS_KINDS.map(k => barred(k).length));

/** What each ACT calls for, in place of the phase's name; the others keep it. */
export const ACT_LINES: Readonly<Record<number, string>> = {
  [ACT.REST]: 'OUT OF BREATH · STRIKE',
  [ACT.WINDUP]: 'HE WINDS UP · STEP ASIDE',
  [ACT.AIM]: 'HE LINES UP A CHARGE · STEP ASIDE',
  [ACT.HEAVY]: 'HEAVY BLOW',
  [ACT.CHARGE]: 'HE CHARGES · STEP ASIDE',
  [ACT.KNEEL]: 'ON HIS KNEE · STRIKE',
  [ACT.RISE]: 'HE RISES · STAND BACK',
  [ACT.HOVER]: 'HE GATHERS THE STORM',
  [ACT.CAST]: 'LIGHTNING · LEAVE THE MARKS',
  [ACT.SINK]: 'SPENT · STRIKE',
  [ACT.ORBS]: 'BALLS OF ENERGY · FIND THE GAP',
  [ACT.GATHER]: 'HE GATHERS HIS ENERGY · SHOOT',
  // The Jarl's (docs/JARL.md).
  [ACT.ROAR]: 'THE JARL ROARS · GET READY',
  [ACT.SWEEP_WIND]: 'WIDE SWEEP · STEP BACK',
  [ACT.SWEEP]: 'WIDE SWEEP',
  [ACT.THROW_WIND]: 'HE THROWS HIS AXE · STEP ASIDE',
  [ACT.BARE]: 'THE AXE IS OUT · STRIKE',
  [ACT.LEAP_WIND]: 'HE LEAPS · LEAVE THE MARK',
  [ACT.LEAP]: 'HE LEAPS · LEAVE THE MARK',
  [ACT.GRAB_WIND]: 'THE OPEN HAND · STEP BACK',
  [ACT.FLURRY]: 'HIS CLAWS · STAY OUT OF REACH',
  [ACT.HOWL_WIND]: 'HE HOWLS · HIDE FROM HIM',
  [ACT.HOWL]: 'HE HOWLS',
  // The Dreadnought's (docs/DREADNOUGHT.md).
  [ACT.WAKE]: 'THE DREADNOUGHT WAKES · GET READY',
  [ACT.SPIN]: 'THE GUN SPINS UP · TAKE COVER',
  [ACT.SPRAY]: 'THE GUN SWEEPS · TAKE COVER',
  [ACT.MISSILES]: 'MISSILES · LEAVE THE MARKS',
  [ACT.STOMP_WIND]: 'IT STOMPS · STAND BACK',
  [ACT.STOMP]: 'IT STOMPS',
  [ACT.VENT]: 'OVERHEATED · STRIKE',
  [ACT.RAM_WIND]: 'IT CHARGES · STEP ASIDE',
  [ACT.RAM]: 'IT CHARGES · STEP ASIDE',
  [ACT.SLAM_WIND]: 'ITS FIST IS UP · READY TO JUMP',
  [ACT.SLAM]: 'JUMP THE WAVE',
  [ACT.BEAM_WIND]: 'A LASER · CROUCH OR TAKE COVER',
  [ACT.BEAM]: 'GET UNDER THE BEAM',
  // Kazehime's (docs/KAZEHIME.md).
  [ACT.SUMMON]: 'THE WIND TAKES SHAPE · GET READY',
  [ACT.CRESCENTS]: 'WIND BLADES · FLAT: JUMP · TALL: ASIDE',
  [ACT.GUST]: 'A GUST · TAKE COVER OR RUN AGAINST IT',
  [ACT.FALLEN]: 'SHE HAS FALLEN · STRIKE',
  [ACT.FEATHERS]: 'FEATHERS · STEP BETWEEN THEM',
  [ACT.WHEEL]: 'THE WHEEL · STAND IN A DOOR',
  [ACT.DIVE_WIND]: 'SHE DIVES · LEAVE THE LANE',
  [ACT.DIVE]: 'SHE DIVES · LEAVE THE LANE',
  [ACT.SPENT]: 'SPENT · STRIKE',
};

/** The lines Kazehime has in place of a man's; between her attacks, behind her shrines, past them, in the eye, and while an updraft blows. */
export const HER_LINES: Readonly<Record<number, string>> = {
  [ACT.KNEEL]: 'ON HER KNEE · STRIKE',
  [ACT.RISE]: 'SHE RISES · STAND BACK',
};
export const shrinesLine = (left: number): string => `BREAK THE SHRINES · ${left} LEFT`;
export const BARE_LINE = 'HER SHRINES ARE GONE · STRIKE';
export const EYE_LINE = 'STAY IN THE EYE';
export const RIDE_LINE = 'RIDE THE WIND TO HER';

/** The lines the Dreadnought has in place of a man's, and between its attacks where to hit it, by its phase. */
export const IT_LINES: Readonly<Record<number, string>> = {
  [ACT.KNEEL]: 'STUNNED · STRIKE',
  [ACT.RISE]: 'IT RISES · STAND BACK',
};
export const PLATE_LINES: Readonly<Record<number, string>> = {
  [PHASE.FORTRESS]: 'ARMOURED · HIT ITS BACK',
  [PHASE.CORE]: 'CORE BARE · HIT CHEST OR BACK',
};

/** Whom the Jarl holds up: this player, or a mate by his name. */
export const HELD_LINE = 'HE HOLDS YOU';
export const holdsLine = (name: string): string => `HE HOLDS ${name.toUpperCase()} · FREE THEM`;

/** While he hunts this player with the saber. */
export const HUNT_LINE = 'HE HUNTS YOU · BREAK HIS SIGHT';

/** He sends his guards, and while he watches them fight (boss/wave.ts; the user, 2027-01-01: "the boss sends his guards"). */
export const GUARD_LINES: Readonly<Record<BossKind, string>> = {
  dictator: 'HE SENDS HIS GUARD · BEAT THEM',
  jarl: 'HE SENDS HIS GUARD · BEAT THEM',
  dreadnought: 'IT SENDS ITS GUARD · BEAT THEM',
  kazehime: 'SHE SENDS HER GUARD · BEAT THEM',
};

/** Stunned: anyone may execute him with the glory kill's key. */
export const BROKEN_LINE = 'BROKEN · E TO EXECUTE';

/** The champions' gold (survival/look.ts gilds them): the bar's fill and the name. */
export const GOLD = '#ffc93c';

/** The warning's red: his name and the screen's edges while he hunts this player. */
export const ALARM = '#ff4a3d';

/** The edges of the screen of a player the Jarl's howl slows (the user, 2026-12-25: discreet): the cold dark of dried blood. */
export const SLOWED = '#1c0a14b8';

/** The warning's words, lighter than ALARM, on their dark strip: ALARM alone is lost on the palace's red sky (2026-12-25). */
export const [ALARM_INK, ALARM_STRIP] = ['#ffc2b8', '#1a0000d9'];

/** The bar's width, in px at most and in vw on a narrow screen. */
export const BAR_W = 360;

/** Pixels from the top of the screen to the bar: under the score bar. */
export const BAR_TOP = 62;

/**
 * Pixels from the top of the screen to the event's banner, and to the own frag under it, while the
 * bar shows, at least: under the bar's line, which they hid on a low screen (2026-12-25).
 */
export const [BANNER_TOP, FRAG_TOP] = [BAR_TOP + 50, BAR_TOP + 94];
