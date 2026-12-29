// What the caves write under the score (docs/CAVES.md): the objective of each part, and the hints of the
// gestures they teach, each with its key (KeyboardEvent.code, play/input.ts).
import { PART } from '../../../shared/caves/types';
import type { Part } from '../../../shared/caves/types';
import type { WeaponFind } from '../../../shared/caves/data';
import type { ClassKey } from '../../../shared/rank';

/** The objective of each part, by PART. */
export const OBJECTIVE: readonly string[] = [
  'Find a way out of the pit',
  'Follow the glowing mushrooms',
  'Cross the underground river',
  'Search the crystal cavern',
  'Get through the nest',
  'Climb to the daylight',
];
/** Once his own side has called him to its ship (CavesWire.called). */
export const CALLED = 'Reach the ship';
/** While an ambush that holds the way on is under way (CavesWire.held). */
export const HELD = 'Kill them all: the way on is shut';

/** The gestures taught, told done by hint.ts. */
export type Gesture = 'move' | 'strike' | 'fire' | 'climb' | 'second' | 'sprint';

export interface Hint {
  gesture: Gesture;
  part: Part;
  /** The gesture's keys (KeyboardEvent.code), absent for the mouse's. */
  codes?: readonly string[];
  /** What the key does, after its name. */
  text: string;
  /** Shown once this find is taken; `until`, only before it is. */
  after?: WeaponFind;
  until?: WeaponFind;
}

/** In the order they are taught: the first not done of the part shows. A weapon found comes to hand by itself. */
export const HINTS: readonly Hint[] = [
  {
    gesture: 'move',
    part: PART.PIT,
    codes: ['KeyW', 'KeyA', 'KeyS', 'KeyD'],
    text: 'move (ZQSD on AZERTY)',
  },
  {
    gesture: 'strike',
    part: PART.PIT,
    text: 'Left click: strike. A dead marine lies ahead: walk onto him to take his weapon',
    until: 'first',
  },
  { gesture: 'fire', part: PART.PIT, text: '', after: 'first' },
  { gesture: 'second', part: PART.TUNNELS, text: '', after: 'second' },
  {
    gesture: 'climb',
    part: PART.RIVER,
    codes: ['Space'],
    text: 'jump, and climb at a ledge. The dead carry ammunition',
  },
  {
    gesture: 'sprint',
    part: PART.ASCENT,
    codes: ['ShiftLeft'],
    text: 'sprint. You need not kill them all',
  },
];

/** What each class is told of the weapon just found, in place of the text of `fire` and `second`. */
export const WEAPON_TEXT: Readonly<Record<ClassKey, Readonly<Record<WeaponFind, string>>>> = {
  marine: {
    first: 'Left click: fire the pistol. Back away from the spiders, they leap at the face',
    second: 'Left click: fire the rifle. Right click: a grenade',
  },
  ninja: {
    first: 'Left click: cut. The spiders leap at the face: cut them in the air',
    second: 'Left click: throw the shuriken',
  },
  hunter: {
    first: 'Left click: strike with the blades. The wheel takes the pistol',
    second: 'Left click: the harpoon. Right click: its scope',
  },
  xeno: { first: 'Left click: strike', second: 'Left click: strike' },
};
