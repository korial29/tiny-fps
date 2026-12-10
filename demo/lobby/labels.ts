// The words of the bot choices, by game mode.
/** The bots' levels, `Rules.botSkill` 0 to 7 (bot.ts's `personaOf()`), and what they mean in a fight. */
export const LEVELS = [
  'Novice',
  'Average',
  'Experienced',
  'Skilled',
  'Adept',
  'Masterful',
  'Inhuman',
  'Godlike',
];
export const FEEL = [
  'They are slow to react and aim badly.',
  'They react in time and aim fairly.',
  'They are quick and accurate, and often dash out of the way of a shot.',
  'They react at once, aim true and dodge almost every shot.',
];
export const BOTS: Record<string, string> = {
  0: 'No bots: the teams are the people who join.',
  4: 'Bots fill each team up to 2 players and make way when people join.',
  8: 'Bots fill each team up to 4 players and make way when people join.',
};

/** Deathmatch has no sides: the bots are more players of the free for all, up to 4 or 8 in the room. */
export const FFA_BOTS: Record<string, [string, string]> = {
  0: ['None', 'No bots: the players are the people who join.'],
  4: ['3 bots', 'Bots fill the room up to 4 players and make way when people join.'],
  8: ['7 bots', 'Bots fill the room up to 8 players and make way when people join.'],
};

/**
 * Survival has one side of people, so the same picks read as the allied bots beside you: a side of
 * 2 or of 4 (room/bots.ts, allies()), not two teams (the user, 2026-11-29).
 */
export const ALLIES: Record<string, [string, string]> = {
  0: ['None', 'No bots: your side is the people who join.'],
  4: ['1 bot', 'One allied bot fights beside you and makes way when someone joins.'],
  8: ['3 bots', 'Three allied bots fight beside you and make way when people join.'],
};
export const VERSUS: Record<string, string> = { 0: 'None', 4: '2 v 2', 8: '4 v 4' };
