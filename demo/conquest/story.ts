// The conquest's words, provisional (the user, 2026-12-16; the pictures come later). A mad
// dictator rules a planet and pits three factions against each other for it, for the amusement of
// his people, who watch every battle. Whoever holds the whole planet is let into his palace: the
// final boss, and each faction's victory over him (VICTORY_TEXT, 2026-12-20).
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

/**
 * The advisor's words before an offensive (the user, 2026-12-20: the tactics layer in the
 * conquest), by the player's faction (its class): his squads to requisition and command.
 */
export const OFFENSIVE_ADVICE: Readonly<Record<number, string>> = {
  [ROLE.MARINE]:
    'This one is a battle, commander, not a skirmish. Requisition your squads, send them onto the points, and drop in beside them when it counts.',
  [ROLE.NINJA]:
    'The clan wins this one together, not one blade alone. Choose your squads, take the points, and walk among your warriors when they need you.',
  [ROLE.HUNTER]:
    'A war band hunts as one. Pick your squads, drive them onto the points, and take the kill in your own hands when the prey is close.',
};

/** The offensive's name on the briefing and its goal (src/shared/tactics/data.ts WIN_HOLD, 240 s). */
export const OFFENSIVE_NAME = 'Offensive';
export const OFFENSIVE_GOAL =
  'Hold most of the control points for 4 minutes in all, or wipe out the enemy. Your hero fights among your squads: Tab switches between them.';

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
  'The Dictator waits on his throne, in the hall where his crowd has watched so many die.',
];

/**
 * The end of the conquest, by faction (its class): the Dictator beaten in his palace, and his last
 * words, calm (Claude on the user's delegation, 2026-12-20; the pictures in
 * scripts/art/conquest/victory_*.py).
 */
export const VICTORY_TEXT: Readonly<Record<number, string[]>> = {
  [ROLE.MARINE]: [
    'The Dictator kneels below his empty throne. “You have taken my world,” he says softly. “Now try to keep it.”',
    'The crowd rises to its feet, and the Terran banner goes up over the palace.',
  ],
  [ROLE.NINJA]: [
    'The hall falls silent. The master lowers his blade before the empty throne, the Dictator’s broken collar at his feet.',
    '“I chose my fighters well,” the old man whispers. Ash falls like snow on the steps.',
  ],
  [ROLE.HUNTER]: [
    'The chief takes the throne, the Dictator’s coat thrown over it like a pelt, his claw raised to the stands.',
    '“Good hunting,” the old man says, almost smiling. Every territory was a trophy; this one is the last.',
  ],
};

/** What each victory picture shows, for its label. */
export const VICTORY_LABELS: Readonly<Record<number, string>> = {
  [ROLE.MARINE]:
    'The Dictator kneels below his empty throne as a marine raises the Terran banner and the crowd rises',
  [ROLE.NINJA]:
    'The Hyōkō master stands before the empty throne, blade lowered, ash falling on the broken collar',
  [ROLE.HUNTER]:
    'The Krigare chief sits on the throne under the Dictator’s coat, his claw raised, his band on guard',
};

/**
 * The advisor's line before the palace fight, by faction (its class): short, the last briefing of
 * the conquest (the main session on the user's delegation, 2026-12-20).
 */
export const PALACE_ADVICE: Readonly<Record<number, string>> = {
  [ROLE.MARINE]:
    'This is it, commander. Three waves of his guards, then the man himself. Take your squad in and end his show.',
  [ROLE.NINJA]:
    'The old man has hidden behind his guards long enough. Cut through them, and he must face you himself.',
  [ROLE.HUNTER]:
    'The last trophy sits on that throne. His guards first, then him. Hunt well, chief.',
};

/** The briefing's line after a defeat in the palace: the Dictator laughs (the user, 2026-12-19). */
export const LAUGH_TEXT =
  'The Dictator laughs from his throne, and the crowd laughs with him. “Again!” he calls. “Come again!”';

/** What a defeat in the palace costs: nothing but the fight. */
export const PALACE_STAKE =
  'A defeat costs nothing: the planet stays yours and the palace stays open. Quitting the fight counts as a defeat.';

/** The pause menu's Quit note in the palace. */
export const PALACE_QUIT =
  'Quitting counts as a defeat: the Dictator laughs, and you may try again.';

/** What the palace briefing's picture shows, for its label. */
export const PALACE_LABEL = 'The gates of the Dictator’s palace open on his throne room';

/** One line of the credits (cinema/credits.ts): a heading, a name in large type, or a plain line. */
export type CreditLine = readonly ['title' | 'head' | 'line', string];

/**
 * The end credits after the Dictator's fall (the user, 2026-12-19): the game, the factions and
 * their advisors, the Dictator, the crowd, and thanks. No personal names.
 */
export const CREDITS: readonly CreditLine[] = [
  ['title', 'TINY FPS'],
  ['line', 'The Dictator’s game is over.'],
  ['head', 'The Terran'],
  ['line', 'The fleet’s marines, called down by a distress call'],
  ['line', 'Their advisor: the veteran officer on the bridge'],
  ['head', 'The Hyōkō'],
  ['line', 'The clan of the old chapel'],
  ['line', 'Their advisor: the clan’s weapon-master'],
  ['head', 'The Krigare'],
  ['line', 'The war band snared on the hunt'],
  ['line', 'Their advisor: the band’s old chief'],
  ['head', 'The Dictator'],
  ['line', 'On his throne, in his saber duel, in his bunker'],
  ['line', 'And his guards, three waves of them'],
  ['head', 'The crowd'],
  ['line', 'Every seat, every fight, every night'],
  ['title', 'Thanks for playing'],
];
