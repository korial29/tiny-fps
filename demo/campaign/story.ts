// The campaign's story, provisional (the user, 2026-12-16; the pictures come later). A mad
// dictator stages an intergalactic tournament: his quantum teleporter gathered the galaxy's best
// fighters, and he makes them fight for survival to amuse his people and himself. The final boss
// is the dictator, fought after the four stages.
import { ROLE } from '../../src/shared/kit';
import { STAGES } from '../../src/client/campaign/data';

/** What the player reads on the first screen, by class (ROLE): why this fighter was taken. */
export const INTRO: Readonly<Record<number, string[]>> = {
  [ROLE.MARINE]: [
    'You were on patrol when the sky folded. One breath later your squad was gone and you stood in a floodlit arena, a rifle in your hands and a crowd howling above you.',
    'A voice booms from every speaker: the Dictator welcomes the finest fighters of the galaxy to his tournament. Win, and you live to fight again. Lose, and the crowd forgets you.',
    'You were trained for worse days than this one. You pick up the rifle.',
  ],
  [ROLE.NINJA]: [
    'The temple was silent when the light took you. Now the stones are cold steel and the incense is gunsmoke. Thousands cheer a thing they call a tournament.',
    'The Dictator watches from his throne, laughing. He gathered warriors from a hundred worlds with his quantum teleporter, to see them bleed for his amusement.',
    'You bow, once. Not to him: to the fight. The blade is already in your hand.',
  ],
  [ROLE.XENO]: [
    'The hive was dark and warm, and then it was not. A cage, a roar of lights, a thousand screaming faces: the Dictator has taken you from your nest for his games.',
    'He thinks you a monster to put on display. He is right, and he will learn what that costs him.',
    'The crowd wants a show. You will give them one.',
  ],
  [ROLE.HUNTER]: [
    'You were tracking prey across a dead moon when the teleporter snared you, trophy and all. A cheering crowd now fills the stands you were never meant to see.',
    'The Dictator calls it a tournament. You call it a hunt, and he does not yet know he is on the list.',
    'Every fighter in this arena is a trophy. You start with the first.',
  ],
};

/** One text per stage, in STAGES' order: the story so far and the next challenge. */
export const STAGE_TEXT: readonly string[] = [
  'The gates open on Highline, a district of rooftops the Dictator bought and cleared for the games. Six fighters, one winner: the others are as lost as you, and as dangerous.',
  'The survivors are moved to Landfall, a beach under a dying sun. The crowd wants a different show: the hive is loosed from its cages, and your side must hold the line against the waves.',
  'Tranquility, the Dictator’s private moon. Two teams, two flags, and no air outside the suits. The people bet on this one, so the guards watch closer.',
  'Seraphfall, the last arena before the throne: a gothic ruin the Dictator built for himself. Win this, and the tournament has nothing left to throw at you but him.',
];

/** Shown after every stage is won: the Dictator is next, fought in a later chapter. */
export const WON_TEXT: readonly string[] = [
  'The crowd is silent. For the first time, the Dictator is on his feet.',
  'The arena doors at the end of the field grind open. Beyond them, his throne room.',
  'The Dictator awaits… To be continued.',
];

if (STAGE_TEXT.length != STAGES.length) {
  throw new Error('the story needs one text per stage');
}
