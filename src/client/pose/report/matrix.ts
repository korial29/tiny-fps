// The runs pose-report's test watches (report.test.ts): every class through every move with its
// own kit, the long guns and the katana in the marine's hands, and the woman's build. Each run's
// worst violations are frozen in known.ts; a new one, or one grown worse, fails the test.
import { group } from './format';
import { MOVES, ONLY } from './moves';
import { ROLES } from './run';
import type { Checked, Options } from './run';

export type Case = Required<Pick<Options, 'role' | 'move' | 'weapon' | 'build'>>;

const WIELDED = ['rail', 'rifle', 'flak', 'rocket', 'katana'];
const HELD_MOVES = ['idle', 'run', 'jump'];
/** Moves that fire the pistol: the marine's two-handed hold (soldier/brace.ts), with that gun only. */
const PISTOL_MOVES = ['shoot', 'runshoot'];

/**
 * Moves a role never performs in the game, left out of its runs: the xeno neither slides nor
 * rolls (the user, 2026-12-09: "the xeno never rolls or slides in the game; when crouching it goes
 * down and walks on all fours", "it is too agile to need a roll").
 */
const NEVER: Record<string, string[]> = {
  xeno: ['slide', 'roll'],
  // The Dictator moves as the marine does (dictator/): only his throne is his own, and a xeno's bite (boss/bite/).
  dictator: Object.keys(MOVES).filter(m => m !== 'throne' && m !== 'bossbite'),
  guard: Object.keys(MOVES).filter(m => !m.startsWith('pole')),
  // The Jarl has none of the men's (jarl/acts/): the host moves him.
  jarl: Object.keys(MOVES).filter(m => !m.startsWith('jarl')),
  dread: Object.keys(MOVES).filter(m => !m.startsWith('dread')),
  kaze: Object.keys(MOVES).filter(m => !m.startsWith('kaze')),
};

export const MATRIX: Case[] = [
  ...Object.keys(ROLES).flatMap(role =>
    Object.keys(MOVES)
      .filter(move => !NEVER[role]?.includes(move) && (ONLY[move]?.includes(role) ?? true))
      .filter(move => !PISTOL_MOVES.includes(move))
      .map(move => ({ role, move, weapon: 'kit', build: 0 })),
  ),
  ...WIELDED.flatMap(weapon =>
    HELD_MOVES.map(move => ({ role: 'marine', move, weapon, build: 0 })),
  ),
  ...HELD_MOVES.map(move => ({ role: 'marine', move, weapon: 'kit', build: 1 })),
  ...PISTOL_MOVES.map(move => ({ role: 'marine', move, weapon: 'pistol', build: 0 })),
];

/** A case's name in known.ts. */
export const keyOf = (c: Case) => `${c.role} ${c.move} ${c.weapon}${c.build ? ' female' : ''}`;

/**
 * A run's violations, 'joint what' to how far past its bound at worst: degrees whole, rounded up,
 * or centimetres to the millimetre, rounded up.
 */
export const worsts = (frames: Checked[]): Record<string, number> =>
  Object.fromEntries(
    group(frames).map(g => [
      `${g.joint} ${g.dof}`,
      g.unit == 'm' ? Math.ceil(g.over * 1000) / 10 : Math.ceil(g.over),
    ]),
  );

/** How much worse than frozen a known violation may get before the test fails: a share, and a floor (degrees or centimetres). */
export const SLACK = [0.25, 2];
