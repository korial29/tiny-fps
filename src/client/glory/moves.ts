// The moves there are, and which one a kill plays. A new one: its Move (types.ts) in a folder of its
// own, added here.
import { KICK } from './kick/kick';
import { TWIST } from './twist/twist';
import { STOMP } from './stomp/stomp';
import { CRUSH } from './crush/crush';
import { TEMPLE } from './temple/temple';
import { SKEWER } from './skewer/skewer';
import { SKEWER_SABRE, TROPHY_SABRE } from './sabre/sabre';
import { TROPHY, TROPHY_BLADES } from './trophy/trophy';
import { FELL } from './boss/fell';
import { FELL_SABRE } from './boss/fell-sabre';
import { RAKE } from './boss/rake';
import { SMITE } from './boss/smite';
import type { Arm, Move } from './types';

export const MOVES: readonly Move[] = [
  KICK,
  TWIST,
  STOMP,
  CRUSH,
  TEMPLE,
  SKEWER,
  TROPHY,
  TROPHY_BLADES,
  // In the katana's order: a seed picks the same of the two for either blade.
  SKEWER_SABRE,
  TROPHY_SABRE,
];

/** On a boss (boss/marks.ts), one to each arm: he lives through it, in an act of his own. */
export const BOSS_MOVES: readonly Move[] = [SMITE, FELL, FELL_SABRE, RAKE];

/** The page's `?glory=<name>`: every kill plays that one. */
const forced = () => told ?? new URLSearchParams(globalThis.location?.search ?? '').get('glory');

let told: string | undefined;
/** Has every kill play the move `name`, until told none: the reports' own runs (pose/report/). */
export const force = (name?: string) => {
  told = name;
};

/** What the killer `by` does it with: a Hunter's blades are on his wrist (`claws`), the marine's is the `sabre`, anyone else's the katana. */
export const armOf = (by: { wield?: boolean }, hunter: boolean, sabre = false): Arm =>
  by.wield ? (hunter ? 'claws' : sabre ? 'sabre' : 'katana') : 'fists';

/** Whether the weapon stays in hand through `m`: the fists' moves put it away. */
export const armed = (m: Move): boolean => !!m.with && !m.with.includes('fists');

/**
 * The move of the kill seeded `fate` (feast/flex.ts fateOf(), 0 to 1) with `arm` in hand, or the one
 * `name`d if it is one of that arm's; none for an arm without a move, which keeps its old kill.
 */
export const pick = (
  fate: number,
  name: string | null = forced(),
  arm: Arm = 'fists',
): Move | undefined => {
  const all = MOVES.filter(m => (m.with ?? ['fists']).includes(arm));
  return all.find(m => m.name === name) ?? all[Math.floor(fate * all.length) % all.length];
};

/** The move `arm` executes a boss with. */
export const pickBoss = (arm: Arm): Move | undefined =>
  BOSS_MOVES.find(m => (m.with ?? ['fists']).includes(arm));
