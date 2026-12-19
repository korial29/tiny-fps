// The conquest's words, provisional (the user, 2026-12-16; the pictures come later). A mad
// dictator rules a planet and pits three factions against each other for it, for the amusement of
// his people, who watch every battle. Whoever holds the whole planet is let into his palace: the
// final boss, fought in a later chapter.
import { ROLE } from '../../src/shared/kit';
import { TICK_HZ } from '../../src/shared/constants/core';
import { PERK_ARMOR, PERK_EARLY, PERK_HP } from '../../src/shared/perks/data';
import type { Perk } from '../../src/shared/perks/data';
import type { Pending } from '../../src/client/conquest/types';

/** The opening, by faction (its class): the dictator's game, and what this faction wants of it. */
export const FACTION_INTRO: Readonly<Record<number, string[]>> = {
  [ROLE.MARINE]: [
    'The Terran fleet answered a distress call and found a planet ruled by a madman. His quantum teleporter took the fleet’s best soldiers before they landed, and set them down in his arena.',
    'The Dictator offers a game: three factions, one planet, and his people watching every fight. Whoever holds it all is welcome in his palace.',
    'The Terran do not take orders from tyrants. They take territory.',
  ],
  [ROLE.NINJA]: [
    'The Hyōkō clan keeps to the ruins of an old chapel, and had never heard of the Dictator until his light took their warriors. Now their blades are part of his show.',
    'He has divided his planet among three factions and told them to fight for it, while his people cheer from the stands.',
    'The Hyōkō will play, and they will win. Then they will visit the palace.',
  ],
  [ROLE.HUNTER]: [
    'The Krigare came for the hunt and were hunted instead: the Dictator’s teleporter snared the whole war band, trophies and all, and gave them a coast to hold.',
    'Two other factions want the same planet. The Dictator watches them all from his throne and calls it sport.',
    'Every territory is a trophy. The Krigare start collecting.',
  ],
};

/** The advisor’s words in the briefing, by what the match is. */
export const ADVICE = {
  attack: 'Our scouts say this ground can be taken. Strike while the rivals look elsewhere.',
  neutral: 'Mercenaries hold this ground and sell it to whoever beats them. Beat them.',
  counter: 'The enemy has struck back and wants it back. Hold the line, commander!',
  raid: 'Xenomorphs are crawling out of the rift and heading for our land. Hold them off!',
  uprising: 'The people we conquered have risen against us. Put the rebellion down.',
  assassination:
    'Their officer is the prize. Find the one in gold, break through his guards and bring him down twice.',
  escort:
    'The rebels hold the road to their base. Bring our man through: stay at his side, he will not walk alone.',
  zone: 'The fight is for one patch of ground. Take the zone, keep the enemy out of it, and watch the clock.',
} as const;

/** The advisor's line after wins in a row, and after a defeat that ended three or more (2026-12-18). */
export const STREAK_ADVICE = {
  two: 'Two wins in a row. Three would shake them.',
  three: 'Three in a row! The troops believe in you, and the XP flows.',
  five: 'Five wins and counting: the whole planet knows your name. Do not stumble now.',
  broke: 'The streak is broken. Shake it off: the next win starts a new one.',
} as const;

/** What the player's foe is called in the briefing, for a match that is not against a rival faction. */
export const FOE = { neutral: 'Mercenaries', raid: 'Xenomorphs', uprising: 'Rebels' } as const;

/** What each region bonus gives, in the briefing (shared/perks/data.ts; the user, 2026-12-18). */
export const PERK_WORDS: Record<Perk, string> = {
  highline: `Highline: +${PERK_ARMOR} armour at each spawn`,
  landfall: `Landfall: +${PERK_HP} health`,
  tranquility: 'Tranquility: your escort from the first rank',
  seraphfall: `Seraphfall: back on your feet ${PERK_EARLY / TICK_HZ} s sooner`,
};

/** The briefing's line when no region is held whole. */
export const NO_PERK = 'No region bonus: hold all three territories of a region to earn its own.';

/** The briefing's headline: what is at stake. */
export const HEADLINE: Record<Pending['kind'], string> = {
  attack: 'Attack',
  counter: 'Counter-attack',
  raid: 'Xenomorph raid',
  uprising: 'Uprising',
};

/** What each briefing scene shows, for its label (scripts/art/conquest: assault.py and the others). */
export const SCENE_LABELS = {
  assault: 'Our soldiers charge up the slope at a rival fort flying their flag',
  frontier:
    'Our soldiers look over a mercenary camp on the frontier, our banner staked beside them',
  defence: 'Our defenders hold the line round our banner as the enemy wave comes on',
  uprising: 'A crowd with torches and fists raised behind a barricade, our banner torn on the hall',
  raid: 'Xenomorphs pour out of a burning rift towards our outpost',
} as const;

export const OVER_TEXT: readonly string[] = [
  'Your capital has fallen. The crowd roars as your banner comes down, and the Dictator does not even look up: another faction, another night.',
  'The planet is his again. A new conquest starts from nothing, and the faction is picked afresh.',
];

export const DONE_TEXT: readonly string[] = [
  'Every territory is yours. The crowd is silent, and for the first time the Dictator is on his feet.',
  'The gates of his palace grind open. Beyond them, the throne room.',
  'The Dictator awaits… To be continued.',
];
