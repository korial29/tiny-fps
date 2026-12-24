// The Dictator's bar's numbers and words (hud/boss/; the bar asked by the main session, 2026-12-19;
// a segment for each phase's bar and the line on what he does, the user's new fight, 2026-12-24).
import { ACT, PHASE } from '../../../shared/boss/data';

/** The name over the bar. */
export const BOSS_NAME = 'The Dictator';

/** In its place while he hunts this player, and the rest of the warning. */
export const HUNTED = 'Hunting you';

/** What each PHASE is called under the bar. */
export const PHASE_NAMES: Readonly<Record<number, string>> = {
  [PHASE.THRONE]: 'ON HIS THRONE',
  [PHASE.SABER]: 'THE SABER',
  [PHASE.STORM]: 'THE STORM',
  [PHASE.BUNKER]: 'THE BUNKER',
};

/** The phases with a bar, a segment each, in their order. */
export const BARRED: readonly number[] = [PHASE.SABER, PHASE.STORM, PHASE.BUNKER];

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
};

/** In his bunker, his rest and his wind-up are the launcher's and the shove's. */
export const BUNKER_LINES: Readonly<Record<number, string>> = {
  [ACT.REST]: 'LAUNCHER TOO HOT · RUSH HIM',
  [ACT.WINDUP]: 'HE SHOVES · STAND BACK',
};

/** While he hunts this player with the saber. */
export const HUNT_LINE = 'HE HUNTS YOU · BREAK HIS SIGHT';

/** Stunned: anyone may execute him with the glory kill's key. */
export const BROKEN_LINE = 'BROKEN · E TO EXECUTE';

/** His last bar empty, while he flies out of his bunker. */
export const FLUNG_LINE = 'BLOWN OUT OF HIS BUNKER';

/** The champions' gold (survival/look.ts gilds them): the bar's fill and the name. */
export const GOLD = '#ffc93c';

/** The warning's red: his name and the screen's edges while he hunts this player. */
export const ALARM = '#ff4a3d';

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
