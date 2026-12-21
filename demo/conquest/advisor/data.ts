// The faction's advisor (the user, 2026-12-21): his portrait beside every briefing's words, and his
// picture full screen first at the conquest's big moments (moment.ts), in his own hall
// (scripts/art/conquest/adv_*.py). By the player's faction (its class).
import { ROLE } from '../../../src/shared/kit';

export interface Advisor {
  /** His picture, and its motion (cinema/data.ts). */
  art: 'advisor-terran' | 'advisor-hyoko' | 'advisor-krigare';
  /** Who speaks, under the portrait: the credits' words (story.ts). */
  name: string;
  /** What his picture shows, for its label. */
  label: string;
  /** The portrait's corner on the 960 x 360 picture: a square of PORTRAIT pixels on the face. */
  at: readonly [number, number];
}

/** The portrait's side, in the picture's pixels: shown at one CSS pixel each (advisor.css). */
export const PORTRAIT = 160;

export const ADVISORS: Readonly<Record<number, Advisor>> = {
  [ROLE.MARINE]: {
    art: 'advisor-terran',
    name: 'Veteran officer',
    label: 'The veteran Terran officer on his ship’s bridge, a globe of the planet on the desk',
    at: [600, 26],
  },
  [ROLE.NINJA]: {
    art: 'advisor-hyoko',
    name: 'Weapon-master',
    label: 'The Hyōkō clan’s weapon-master by candlelight, her hand on the map scroll',
    at: [652, 2],
  },
  [ROLE.HUNTER]: {
    art: 'advisor-krigare',
    name: 'Old chief',
    label: 'The Krigare band’s old chief at his table between two torches, his claws raised',
    at: [399, 30],
  },
};
