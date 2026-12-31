// The marine's guns' sounds by their id, rendered once a page and banked as the match loads
// (weapons/weapons.ts bankGuns, play/match.ts), never in the frame of the first shot.
import type { Audio } from '../audio';
import { CROSSBOW_SOUNDS, crossbowSamples } from '../crossbow/bank';
import { SOUND } from '../sounds';
import { TAKES } from './data/levels';
import { READY, RELOAD } from './data/reloads';
import { PISTOL, RIFLE } from './data/shots';
import { renderShot } from './beam';
import { once } from './once';
import { renderGun } from './render';
import type { Recipe, Reload } from './types';

const shots = (first: number, r: Recipe, seed: number) =>
  Array.from({ length: TAKES }, (_, i) => [first + i, () => renderShot(r, seed, i)] as const);
const reload = (first: number, { out, into, home }: Reload, ready: Recipe, seed: number) =>
  [out, into, home, ready].map((r, i) => [first + i, () => renderGun(r, seed + i)] as const);

/** The seeds are those heard and chosen by the user (2026-12-30). */
const ALL = new Map([
  ...shots(SOUND.PISTOL_SHOT, PISTOL, 500),
  ...shots(SOUND.RIFLE_SHOT, RIFLE, 1500),
  ...reload(SOUND.PISTOL_OUT, RELOAD.pistol, READY.pistol, 2500),
  ...reload(SOUND.RIFLE_OUT, RELOAD.rifle, READY.rifle, 3500),
]);

export const MARINE_SOUNDS: readonly number[] = [...ALL.keys()];

export const marineSamples = once(ALL);

/** Each sound to render and bank, a step each, the ninja's crossbow's (sfx/crossbow/) too: behind the match's loading bar. */
export const bankGuns = (audio: Pick<Audio, 'bank'>): (() => void)[] => [
  ...MARINE_SOUNDS.map(id => () => audio.bank(id, marineSamples(id))),
  ...CROSSBOW_SOUNDS.map(id => () => audio.bank(id, crossbowSamples(id))),
];
