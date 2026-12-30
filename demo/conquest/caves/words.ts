// The words of the caves in the conquest (docs/CAVES.md, 2026-12-28): the page before them and the
// promotion after them. The narrator reads the first (the user, 2026-12-29): scripts/narrator.py holds
// the same words; change both, then record them again. The promotion is typed, with no voice yet.
import { ROLE } from '../../../src/shared/kit';

/** The page before the caves, by faction (its class). */
export const EXILE_TEXT: Readonly<Record<number, readonly string[]>> = {
  [ROLE.MARINE]: [
    'The Dictator watched you fight, and he did not like it: too dangerous, too powerful for his games. He has you thrown, unarmed, into the caves at the far end of the planet.',
    'Nobody comes back from there: the xenomorphs nest in them. A Terran squad went down before you. Find what is left of it, and climb.',
  ],
  [ROLE.NINJA]: [
    'The Dictator watched you fight and saw his own end: too dangerous, too powerful for his games. He has you cast, without a blade, into the caves at the far end of the planet.',
    'The xenomorphs nest there in the dark. But where water runs, there is a way, and a Hyōkō knows how to follow it up to the light.',
  ],
  [ROLE.HUNTER]: [
    'The Dictator watched you fight, and he was afraid: too dangerous, too powerful for his games. He has you thrown, with bare hands, into the caves at the far end of the planet.',
    'The xenomorphs nest there, and he believes they will hunt you. He knows nothing of the Krigare.',
  ],
};

/**
 * What his own side says on the radio as he comes out into the daylight, by faction (2026-12-29): his mentor, or for the
 * Terrans the pilot who comes down for him, a woman, panicked (the user, 2026-12-29). Said by scripts/evac.py.
 */
export const CALL: Readonly<Record<number, string>> = {
  [ROLE.MARINE]:
    "Marine! They've got, they've got your position! I'm coming down, now! Run! Hurry, please! We have to get out of here!",
  [ROLE.HUNTER]: 'Ha! Alive! They have found you too. Run to the ship!',
  [ROLE.NINJA]: 'We see you. So does the enemy. Board the ship. Quickly.',
};

/**
 * What the ship's pilot says at its ramp while he is not aboard, by faction, in turn (the user, 2026-12-30: "the voice of the
 * pilot who presses you to get in, panicked"), or the Krigare's mentor himself. Said by scripts/pilot.py.
 */
export const PRESS: Readonly<Record<number, readonly string[]>> = {
  [ROLE.MARINE]: [
    "Get in, get in! We can't stay here! Come on!",
    'Marine, please! Get aboard!',
    "I can't hold her! Now! Now!",
  ],
  [ROLE.HUNTER]: [
    'Get in, chief! They are on us! We cannot stay!',
    'Move, chief! Get aboard!',
    'Now! Now! Or we all burn!',
  ],
  [ROLE.NINJA]: [
    'Board now, please. We cannot stay. We cannot!',
    'Why do you wait? Come aboard!',
    'Come! Now! I beg you!',
  ],
};

/** The way on's words: before the caves, into them, and out of them. */
export const GO = {
  caves: 'To the caves →',
  escape: 'Find the surface',
  again: 'Start over',
  welcome: 'Meet your mentor →',
} as const;

/** The promotion: the first line of a man raised to rank 2, and of one who was there already, by faction. */
export const PROMOTED: Readonly<Record<number, (rank: string) => string>> = {
  [ROLE.MARINE]: rank =>
    `Daylight. Nobody had ever climbed out of these caves. The Terrans need someone to follow, and they have found him: you are promoted to ${rank}.`,
  [ROLE.NINJA]: rank =>
    `Daylight. The dark let you go, as it had let nobody go before. The Hyōkō will walk behind you: you are promoted to ${rank}.`,
  [ROLE.HUNTER]: rank =>
    `Daylight. The nest is behind you, and the brood has learnt fear. The Krigare will follow such a hunter: you are promoted to ${rank}.`,
};
export const VETERAN =
  'Daylight. Nobody had ever climbed out of these caves. Your rank and your weapons are yours again.';
/** What he brings back with him, told under the promotion's first line. */
export const KEPT = (what: string): string =>
  `From now on you start each fight of the conquest with ${what}. Fight on to rise in rank and earn the rest.`;
