// The conquest's words, provisional (the user, 2026-12-16; the pictures come later). A mad
// dictator rules a planet and pits three factions against each other for it, for the amusement of
// his people, who watch every battle. Whoever holds the whole planet is let into his palace: the
// final boss, and each faction's victory over him (VICTORY_TEXT, 2026-12-20).
import { HOLD, ONLY_ROUND, TAKE } from '../../src/shared/assault/data';
import { INFILTRATION_TIME, LIVES } from '../../src/shared/infiltration/data';
import { ROLE } from '../../src/shared/kit';
import { LIVES as REBEL_LIVES, RELAYS, UPRISING_TIME } from '../../src/shared/uprising/data';
import { TICK_HZ } from '../../src/shared/constants/core';
import { PERK_ARMOR, PERK_EARLY, PERK_HP } from '../../src/shared/perks/data';
import type { Perk } from '../../src/shared/perks/data';
import type { Pending } from '../../src/client/conquest/types';

/** The opening, by faction (its class): the dictator's game, and what this faction wants of it.
 * Read by the narrator (the user, 2026-12-23): a change here goes to scripts/narrator.py too. */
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

/** The factions by name, as the advisors' words and voices are filed. */
export type FactionKey = 'terran' | 'hyoko' | 'krigare';

/** What the match is: the advisor has a line for each. */
export type AdviceKey =
  | 'attack'
  | 'neutral'
  | 'counter'
  | 'raid'
  | 'uprising'
  | 'assassination'
  | 'escort'
  | 'zone'
  | 'landing';

/**
 * The advisor’s words in the briefing, by faction and by what the match is (the user, 2026-12-23:
 * each in his own temper): the Terran plain, the Hyōkō subtle and a philosopher, the Krigare fierce.
 * Read aloud: a change here goes to scripts/narrator.py too, and the line is read again.
 * The landing's are said on the frigate's deck, the first barges under way (the user, 2026-12-31).
 * The assassination's are a night infiltration's (the user, 2026-12-28): its takes are in scripts/night.py.
 */
export const ADVICE: Readonly<Record<FactionKey, Readonly<Record<AdviceKey, string>>>> = {
  terran: {
    attack: 'Our scouts say this ground can be taken. Strike while the rivals look elsewhere.',
    neutral: 'Mercenaries hold this ground and sell it to whoever beats them. Beat them.',
    counter: 'The enemy has struck back and wants it back. Hold the line, commander!',
    raid: 'Xenos are crawling out of the rift and heading for our land. Hold them off!',
    uprising: 'The people we conquered have risen against us. Put the rebellion down.',
    assassination:
      'Intelligence has located one of their officers. This chance will not come twice. Go in by night, find a way into his base, and take him down.',
    escort:
      'The rebels hold the road to their base. Bring our man through: stay at his side, he will not walk alone.',
    zone: 'The fight is for one patch of ground. Take the zone, keep the enemy out of it, and watch the clock.',
    landing:
      'There they go, commander: the first wave is on the water. I have watched this from a deck four times, and I never found the right words. So here is the job. Cross the sand, take the bunkers, reach the command post on that hill. Every marine in those boats is looking for someone to follow. Go and be that someone.',
  },
  hyoko: {
    attack:
      'A wall guards only where its watchman looks. Their eyes are elsewhere: let us enter there.',
    neutral: 'These men fight for coin, and coin has no roots. Be the wind, and they will scatter.',
    counter: 'They want back what they lost. Be the rock, and let the wave break on you.',
    raid: 'The rift opens, and hunger climbs out of it. Hunger has no patience. We have.',
    uprising:
      'Those we conquered still remember the sky. Calm the storm, and do not hate the rain.',
    assassination:
      'Our eyes in the dark have found one of their officers. Such a door opens only once. Enter with the night, pass his guards like a shadow, and cut the thread.',
    escort:
      'A lone lantern goes out in the wind. Walk beside our man, for he moves only in company.',
    zone: 'An empty circle, and everyone wants to fill it. Stand in it alone, and time will be yours.',
    landing:
      'Watch the rain on the sea. Each drop vanishes, and still the tide rises. Our first boats are that rain. The enemy trusts his walls of stone, but no tide ever asked a wall for its leave. Cross the sand without stopping, open the bunkers, then climb to the light. I will watch from here. Do not make me watch for long.',
  },
  krigare: {
    attack: 'Their walls are thin and their guards are soft. Tear them open and take this ground!',
    neutral: 'Sellswords squat on our hunting ground. Break them, and leave none to be paid.',
    counter: 'They dare come back for what we took. Let them come, and bury them here!',
    raid: 'Xenos pour out of the rift, and they smell meat. Show them who does the eating!',
    uprising: 'The prey has picked up stones against the hunter. Crush them, chief!',
    assassination:
      'Our spies have sniffed out one of their officers! He sleeps behind his walls and thinks himself safe. Slip in, get past his guards, and kill him before he can howl!',
    escort:
      'Rebels hold the road to their base. Stay close to our man, he stops without you, and kill all that moves.',
    zone: 'One patch of ground, and two packs want it. Sink your claws in, and throw them all out!',
    landing:
      'Smell that, chief? Salt, powder and fear! Our first boats are on the water, and the band is singing. The prey hides up there in its holes of stone. Run over the sand, rip open their bunkers, and plant your foot on top of that hill! The sea is at our backs. The only way home is through them!',
  },
};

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

/** A capital's boss on the briefing: what the player meets there, and what it is worth. */
export const BOSS_BRIEFS = {
  // docs/JARL.md
  jarl: {
    foe: 'The Jarl, chief of the Krigare',
    stake:
      'His den: bring the Jarl down and the Krigare surrender all their land. A defeat only costs the turn.',
    goal: (minutes: number): string =>
      `Bring down the Jarl: empty his two bars, the great axe then the claws, and execute him. If the ${minutes} minutes run out, it is a defeat.`,
  },
  // docs/DREADNOUGHT.md
  dreadnought: {
    foe: 'The Dreadnought, war machine of the Terrans',
    stake:
      'Its yard: bring the Dreadnought down and the Terrans surrender all their land. A defeat only costs the turn.',
    goal: (minutes: number): string =>
      `Bring down the Dreadnought: empty its two bars, behind its armour then at its bare core, and execute it. If the ${minutes} minutes run out, it is a defeat.`,
  },
  // docs/KAZEHIME.md
  kazehime: {
    foe: 'Kazehime, goddess of the wind of the Hyōkō',
    stake:
      'Her chapel: bring Kazehime down and the Hyōkō surrender all their land. A defeat only costs the turn.',
    goal: (minutes: number): string =>
      `Bring down Kazehime: empty her two bars, breaking her shrines first, then riding the wind to her, and execute her. If the ${minutes} minutes run out, it is a defeat.`,
  },
} as const;

/**
 * The advisor's words before the Jarl, by the player's faction (its class), each in his own temper.
 * No Krigare line: the den is their own capital.
 */
export const JARL_ADVICE: Readonly<Record<number, string>> = {
  [ROLE.MARINE]:
    'Their chief, the Jarl, waits in his den on the beach. Two fights in one, commander: the axe first, then the claws. Watch him, step clear, then hit back.',
  [ROLE.NINJA]:
    'The tallest pine still falls to a patient blade. Their Jarl swings an axe, then claws like a beast: be where the blow is not, and strike when he is empty.',
};

/**
 * The advisor's words before the Dreadnought, by the player's faction; no Terran line: the yard is
 * their own capital. Typed only: no voice has read them yet.
 */
export const DREADNOUGHT_ADVICE: Readonly<Record<number, string>> = {
  [ROLE.HUNTER]:
    'Their iron giant stands in its yard! Its front laughs at your fire. Get round it, break its back, and tear out that burning heart!',
  [ROLE.NINJA]:
    'Even a mountain of iron has a side it cannot watch. Let it turn toward your allies, then strike the fire it carries on its back.',
};

/**
 * The advisor's words before Kazehime, by the player's faction; no Hyōkō line: the chapel is their
 * own capital. Both give her weakness: the shrines, then the wind. Typed only: no voice has read
 * them yet.
 */
export const KAZEHIME_ADVICE: Readonly<Record<number, string>> = {
  [ROLE.MARINE]:
    'Their wind goddess waits in the chapel, commander. Down her priests and break the three shrines first. Then, in the storm, ride the wind up to her and strike.',
  [ROLE.HUNTER]:
    'A goddess made of wind! Gut her priests and smash her shrines first! Then throw yourself on the rising wind and rip her out of her own sky!',
};

/** The offensive's name on the briefing and its goal (src/shared/tactics/data.ts WIN_HOLD, 240 s). */
/**
 * The night infiltration's place and goal (the user, 2026-12-28, docs/INFILTRATION.md), what the
 * conquest's assassination is played as.
 */
export const FORT_NAME = 'Night fort';
export const INFILTRATION_GOAL = `Go in alone, by night: the fort has several ways in. Kill the officer. From behind, a glory kill takes a guard who has not noticed you without a sound. If the alarm sounds, hide until it calms down. You have ${LIVES} lives and ${INFILTRATION_TIME / 60} minutes.`;

/** The insurgent city's place, name and goal (docs/UPRISING.md; the user, 2027-01-01): a rebellion's match. */
export const CITY_NAME = 'Insurgent city';
export const UPRISING_NAME = 'Insurrection';
export const UPRISING_GOAL = `Go in alone. Break the rebels' ${RELAYS} transmitters by hand, then kill their leader. You have ${REBEL_LIVES} lives and ${UPRISING_TIME / 60} minutes.`;

/** The landing (docs/ASSAULT.md), one round in the conquest: the side that lands, then the one that holds. */
export const LANDING_GOAL = `Land from the barges and take a bunker: hold its zone alone for ${TAKE} s. Then hold the summit for ${HOLD} s. You have ${ONLY_ROUND / 60} minutes.`;
export const LANDED_GOAL = `They land from the sea. Hold the bunkers and the summit for ${ONLY_ROUND / 60} minutes: ${HOLD} s of theirs on the summit and the territory falls.`;

export const OFFENSIVE_NAME = 'Offensive';
export const OFFENSIVE_GOAL =
  'Hold most of the control points for 4 minutes in all, or wipe out the enemy. Your hero fights among your squads: Tab switches between them.';

/** Two wins in a row, three or four, five or more; a defeat that ended three or more. */
export type StreakKey = 'two' | 'three' | 'five' | 'broke';

/** The advisor's line, by faction, after wins in a row, and after a defeat that ended three or more (2026-12-18). */
export const STREAK_ADVICE: Readonly<Record<FactionKey, Readonly<Record<StreakKey, string>>>> = {
  terran: {
    two: 'Two wins in a row. Three would shake them.',
    three: 'Three in a row! The troops believe in you, and the XP flows.',
    five: 'Five wins and counting: the whole planet knows your name. Do not stumble now.',
    broke: 'The streak is broken. Shake it off: the next win starts a new one.',
  },
  hyoko: {
    two: 'Two wins, like two steps in fresh snow. The third will show the path.',
    three: 'Three in a row. The blade is warm, and the XP flows like meltwater.',
    five: 'Five wins, and the planet whispers your name. The highest branch is the first to feel the wind.',
    broke: 'The streak is broken, as every thread must be. The next win ties a new one.',
  },
  krigare: {
    two: 'Two wins, still warm. One more, and they will run from our scent.',
    three: 'Three in a row! The band howls your name, and the XP runs like blood.',
    five: 'Five wins, five skulls on the wall. Stay hungry, chief: a full hunter is a dead one.',
    broke: 'They made us bleed. Good. Now make them pay for every drop!',
  },
};

/** What the player's foe is called in the briefing, for a match that is not against a rival faction. */
export const FOE = { neutral: 'Mercenaries', raid: 'Xenos', uprising: 'Rebels' } as const;

/** What each region bonus gives, in the briefing (shared/perks/data.ts; the user, 2026-12-18). */
export const PERK_WORDS: Record<Perk, string> = {
  highline: `Highline: +${PERK_ARMOR} armour at each spawn`,
  landfall: `Landfall: +${PERK_HP} health`,
  tranquility: 'Tranquility: your escort from the first rank, infiltrations aside',
  seraphfall: `Seraphfall: back on your feet ${PERK_EARLY / TICK_HZ} s sooner`,
};

/** The briefing's line when no region is held whole. */
export const NO_PERK = 'No region bonus: hold all three territories of a region to earn its own.';

/** The briefing's headline: what is at stake. */
export const HEADLINE: Record<Pending['kind'], string> = {
  attack: 'Attack',
  counter: 'Counter-attack',
  raid: 'Xeno raid',
  uprising: 'Uprising',
};

/** What each briefing scene shows, for its label (scripts/art/conquest: assault.py and the others). */
export const SCENE_LABELS = {
  assault: 'Our soldiers charge up the slope at a rival fort flying their flag',
  frontier:
    'Our soldiers look over a mercenary camp on the frontier, our banner staked beside them',
  defence: 'Our defenders hold the line round our banner as the enemy wave comes on',
  uprising: 'A crowd with torches and fists raised behind a barricade, our banner torn on the hall',
  raid: 'Xenos pour out of a burning rift towards our outpost',
  infiltration:
    'Our lone fighter hides behind a rock by moonlight, a searchlight sweeping the slope before the rival fort, its officer in the one lit window',
  landing:
    'Our mentor on the deck of a frigate in the storm, watching the first barges full of soldiers head for a hill lit by one sunbeam',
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
    'The master raises his blade before the empty throne. Around him the last champions fall; at his feet the Dictator kneels.',
    '“I chose my fighters well,” the old man whispers. The first fireworks open over the stands.',
  ],
  [ROLE.HUNTER]: [
    'The chief takes the throne, the Dictator’s coat thrown over it like a pelt, both claws raised to the stands.',
    '“Good hunting,” the old man says, almost smiling. Every territory was a trophy; this one is the last.',
  ],
};

/** What each victory picture shows, for its label. */
export const VICTORY_LABELS: Readonly<Record<number, string>> = {
  [ROLE.MARINE]:
    'The Dictator kneels below his empty throne as marines raise the Terran banner and the crowd rises',
  [ROLE.NINJA]:
    'The Hyōkō master raises his blade before the empty throne, the Dictator on his knees behind him',
  [ROLE.HUNTER]:
    'The Krigare chief sits on the throne under the Dictator’s coat, his claws raised, the old man on his knees before him',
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

/** The pause menu's Quit note in the caves. */
export const ESCAPE_QUIT = 'Quitting starts the caves again from the pit';

/** The pause menu's Quit note in the insurgent city played from the dev URL, no territory at stake. */
export const UPRISING_QUIT = 'Quitting leaves the city to the rebels';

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
