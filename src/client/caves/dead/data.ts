// The numbers of the dead marines on the finds (dead/index.ts).
import type { WeaponFind } from '../../../shared/caves/data';
import type { Choice } from '../../../shared/types';
import type { RackSet } from '../../render/props';
import type { PoseName } from './poses';

/**
 * The bodies: their ids (the first, then one less each: no player's, his face and moles come from it), metres they lie
 * over their find, their armour's colour, a dull khaki of no team's; metres within which one is drawn, near, and close.
 */
export const BODY = {
  id: -40,
  up: 0.02,
  color: [0.24, 0.25, 0.2],
  far: 34,
  near: 14,
  close: 5,
};

/** What is beside: metres it shows from, a weapon's ring over the uneven floor, its radius, its width, its glow, the weapon's height. */
export const ITEM = { far: 40, ring: 0.13, r: 0.5, wide: 0.05, glow: 1.1, up: 0.62 } as const;

/** The second weapon, more in view than the rest (the user, 2026-12-29): its ring's radius and glow, its height, and its size to the others'. */
export const PRIZE = { r: 0.62, glow: 1.9, up: 1, size: 1.7 } as const;

/**
 * The third weapon (prize.ts), meant to be seen from anywhere in the plain: metres it shows from, its ring's height, radius, width and
 * glow, its light's reach and power, the weapon's height, its bob, its turn (radians a second), the beat of its light and the seconds
 * it takes to come; the sabre's middle over its grip, and how far off its light's lines are made for. By class: what it is among the
 * racks' weapons (render/props.ts rackWeapon(); none: the sabre), its size to theirs, and the colour of its light.
 */
export const THIRD = {
  ...{ far: 60, ring: 0.13, r: 0.8, wide: 0.07, glow: 2.2, range: 7, power: 2.6 },
  ...{ up: 1.15, bob: 0.05, turns: 0.8, beats: 2.5, comes: 1.2, mid: 0.32, away: 12 },
  gear: { kind: undefined, size: 1, rgb: [0.25, 0.55, 1] },
  ninja: { kind: 1, size: 1.5, rgb: [1, 0.62, 0.2] },
  hunter: { kind: 3, size: 2.2, rgb: [1, 0.25, 0.1] },
} as const;

/** The light that rises off it (shaft.ts): its half width and height, metres, and the least half width a metre it is seen from. */
export const SHAFT = { r: 0.42, h: 3.6, least: 0.014 } as const;

/** The squad's men, by their build, tone, hair and rank, which brings their pieces of armour (rank/data.ts). */
export const MEN: readonly (Choice & { build: number })[] = [
  { build: 0, role: 0, tone: 0, hair: 1, rank: 5 },
  { build: 0, role: 0, tone: 3, hair: 2, rank: 2 },
  { build: 1, role: 0, tone: 1, hair: 0, rank: 5 },
  { build: 0, role: 0, tone: 2, hair: 0, rank: 9 },
  // One of the Dictator's guards, in their outfit (guards/state.ts FALLEN).
  { build: 0, role: 0, tone: 1, hair: 0, rank: 1 },
];

/** One find's man: his pose, which of MEN, and what he carries, metres to his right and behind his middle. */
export interface Lie {
  pose: PoseName;
  man: number;
  item: readonly [number, number];
  /** Sat against the wall by his find: x, z and yaw in place of the find's, what he carries on the find itself. */
  sat?: readonly [x: number, z: number, yaw: number];
  /** His legs under fallen rock (dead/fall.ts). */
  under?: true;
}

/** Which of MEN is the guard. */
export const GUARD = 4;

/** In the order of CavesDef.finds (shared/caves/places.ts): no two alike in a row. */
export const LAIN: readonly Lie[] = [
  { pose: 'sat', man: 0, item: [0, 0], sat: [-8.56, 45.62, -0.09] },
  { pose: 'back', man: 1, item: [0.95, 0.1] },
  { pose: 'prone', man: 2, item: [0.85, -0.2] },
  { pose: 'heap', man: 3, item: [-0.85, -0.1] },
  { pose: 'back', man: 1, item: [0.95, 0.1], under: true },
  // Before him, in the middle of the way: who comes sees the weapon first.
  { pose: 'prone', man: 3, item: [-0.15, 1] },
  { pose: 'flung', man: 0, item: [0.9, 0.1] },
  { pose: 'side', man: 2, item: [-0.8, 0.1] },
  { pose: 'sat', man: 3, item: [0, 0], sat: [-21.8, -30.1, 0.6] },
  { pose: 'sat', man: 1, item: [0, 0], sat: [-13.1, -36.82, 2] },
  { pose: 'still', man: 0, item: [0.8, 0] },
  { pose: 'side', man: 3, item: [0.8, 0.2] },
  { pose: 'flung', man: 2, item: [0.9, 0.1] },
  { pose: 'heap', man: 0, item: [0.85, 0] },
  { pose: 'back', man: 2, item: [0.95, 0.1] },
  { pose: 'side', man: 1, item: [-0.8, 0.1], under: true },
  { pose: 'still', man: 3, item: [-0.8, 0] },
  { pose: 'prone', man: 0, item: [0.85, -0.2] },
  { pose: 'heap', man: 1, item: [0.85, 0] },
  { pose: 'back', man: GUARD, item: [-1, 0] },
];

/** The first two weapons each class finds, by what its racks show (render/props.ts rackWeapon()). */
export const ARMS: Record<
  Exclude<RackSet, 'none'>,
  Record<Exclude<WeaponFind, 'third'>, readonly [number | 'katana', RackSet]>
> = {
  gear: { first: [0, 'gear'], second: [3, 'gear'] },
  ninja: { first: ['katana', 'gear'], second: [0, 'ninja'] },
  hunter: { first: [0, 'hunter'], second: [4, 'hunter'] },
};
