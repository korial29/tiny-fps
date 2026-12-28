// The prologue's words (the user, 2026-12-28: "add lore", each faction on its own planet before
// the teleportation, the Dictator's game introduced, then a welcome by each mentor, who tells the
// situation and what is expected of the player). By the player's faction (its class), the mentors
// each in his own temper (story.ts ADVICE). The user kept the names (Ludus, Mercer,
// Tsurara, Torgrim) the same day. The narrator reads home and game, each mentor his own welcome (the user, 2026-12-28):
// scripts/narrator.py and scripts/advisors.py hold the same words; change both, then record them again.
import { ROLE } from '../../../src/shared/kit';

/** The last evening at home: what each faction was doing when the light came for it. */
export const HOME_TEXT: Readonly<Record<number, readonly string[]>> = {
  [ROLE.MARINE]: [
    'Terra Nova, the last evening. A distress call has come in from a planet on no chart, and the last marines cross the quay to join the fleet.',
    'They have answered a hundred calls like this one. Nobody asks who sent it.',
    'A thin ring of gold draws itself around a soldier’s boots, then fades. He blames the landing lights.',
  ],
  [ROLE.NINJA]: [
    'Shirayuki, under the aurora. The Hyōkō guard an old chapel there, raised to the goddess of the wind, and ask the stars for nothing but silence.',
    'Tonight the wind drops, for the first time in ten thousand years. The sentries look up.',
    'Snow should be falling. It is light that falls, and it is gold.',
  ],
  [ROLE.HUNTER]: [
    'Jaktmark, under the broken moon. The Jarl has called the hunt: a beast no one can name has left its tracks across the red forest.',
    'The trail is fresh, and every print glows faintly gold.',
    'A wiser band would wonder why. A hungry one runs.',
  ],
};

/** What each home picture shows, for its label. */
export const HOME_LABELS: Readonly<Record<number, string>> = {
  [ROLE.MARINE]:
    'Marines board a dropship on a quay of Terra Nova at dusk, a ring of gold light at one man’s boots',
  [ROLE.NINJA]:
    'Hyōkō warriors before a chapel in the ice of Shirayuki, under the aurora, gold light falling among the snow',
  [ROLE.HUNTER]:
    'Krigare hunters on a trail of glowing tracks in the red forest of Jaktmark, under a broken moon',
};

/** The man behind the light, and why he does it: the same for the three factions. */
const GAME: readonly string[] = [
  'The light belongs to one man. The Dictator ended every war on his world, and his people thanked him. Then they grew bored, and he saw what his peace was missing.',
  'So he made his planet a board and named it Ludus: in a dead tongue, the word means both game and school. His quantum teleporter fetches the players from the stars.',
];

/** How he drew each of them in. */
const LURE: Readonly<Record<number, string>> = {
  [ROLE.MARINE]: 'The distress call was his. He knew the Terran would come: they always do.',
  [ROLE.NINJA]: 'He had heard of warriors whom nobody hears. He wished to hear them.',
  [ROLE.HUNTER]: 'The golden tracks were his. To catch hunters, he only had to be prey.',
};

/** The Dictator's game, as `faction` meets it. */
export const gameText = (faction: number): readonly string[] => [...GAME, LURE[faction]];

export const GAME_LABEL =
  'The Dictator, serene in his box above the arena, a model of his planet in three colours floating before him';

/** The mentor's welcome: who speaks, the situation, then what is expected of the player. */
export const WELCOME_TEXT: Readonly<Record<number, readonly string[]>> = {
  [ROLE.MARINE]: [
    'Colonel Mercer, Terran fleet. Good to see you standing, commander. His teleporter swallows every ship we send down, so the marines he took are all we have. They are yours.',
    'The situation: twelve territories, three factions. The Hyōkō and the Krigare were taken like us, but they will not step aside, and the crowd wants blood.',
    'What I expect: take ground every turn, and never lose Cinder Roof, our capital. If it falls, we are finished. Hold all twelve, and his palace opens. Then we end this and go home.',
  ],
  [ROLE.NINJA]: [
    'Sit, the tea is still warm. I am Tsurara, weapon-master of the clan. The light carried our chapel here stone by stone. So we are at home, and we are in a cage.',
    'Twelve territories lie on this board, and three hands reach for them. The Terran march, the Krigare howl. The old man watches, and believes that he alone is playing.',
    'Here is what I ask of you. Take one stone, then the next. Keep Ash Chapel, our capital, for a tree without roots does not see spring. When all twelve are ours, his door will open by itself.',
  ],
  [ROLE.HUNTER]: [
    'You stand. Good! I am Torgrim, and I have buried four chiefs. Do not be the fifth. The old man baited us like beasts, and he will choke on it.',
    'Twelve hunting grounds, and two other packs on them: the Terran in their iron, the Hyōkō in their shadows. The crowd came to see us bleed. Show them whose blood it is!',
    'Hear what the band wants from you, chief. Take a territory, then another! Guard Driftwood Cove, our den: lose it, and the hunt is over. Bring me all twelve, and we go and take his skull!',
  ],
};

/** What each welcome picture shows, for its label. */
export const WELCOME_LABELS: Readonly<Record<number, string>> = {
  [ROLE.MARINE]:
    'The veteran Terran officer stands on the bridge, marines in rank behind him, the Dictator’s planet in the window',
  [ROLE.NINJA]: 'The Hyōkō clan’s weapon-master welcomes you in the chapel, by lantern light',
  [ROLE.HUNTER]:
    'The Krigare band’s old chief welcomes you aboard his ship, his hunters raising their blades',
};
