// The title page's game modes (the user, 2026-11-30), every card in sight at once: a card is a
// pixel-art picture and a name alone, and the rules, facts and story of the one pointed at show in
// a panel under them (the user, 2026-12-22). Picking one goes on to the maps.
import { DEATHMATCH_TIME, FRAG_LIMIT } from '../src/shared/deathmatch';
import { MAP_LIST, modeOn } from '../src/client/catalog';
import { mapOf } from '../src/shared/maps';
import { MODES as MODE_KEYS, defaultModeOn, modeOf, playsOn } from '../src/shared/mode';
import type { GameMode } from '../src/shared/mode';
import { cardOf } from '../src/shared/revolt/card';
import { tacticsOn } from '../src/shared/tactics/maps';
import { paint } from './art';
import { ART_H, ART_W, CTF, DEATHMATCH, LANDING, SURVIVAL, TACTICS } from './mode-art';
import type { ModePicture } from './mode-art';

/** A game mode as its card tells it; `key` is `Rules.mode`. */
type Mode = {
  key: 'ctf' | 'survival' | 'deathmatch' | 'assault' | 'tactics';
  /** The short badge, also shown beside the settings on the map screen. */
  tag: string;
  name: string;
  /** One line under the name: who plays against whom. */
  pitch: string;
  /** The rules, a line each. */
  rules: string[];
  /** Three facts at a glance. */
  facts: string[];
  lore: string;
  /** The pixel-art picture; none yet: the card shows its word instead, as the first step's cards. */
  picture?: ModePicture;
};

/**
 * Every game mode's name, zone, assassination, escort, the Dictator's fight and the landing included:
 * a Record over GameMode, so that a new mode fails to compile until it is named. The cards below are
 * what the title page offers (king of the hill, assassination, escort, the Dictator and the landing
 * have none yet).
 */
const NAMES: Record<GameMode, string> = {
  ctf: 'Capture the flag',
  survival: 'Survival',
  deathmatch: 'Deathmatch',
  zone: 'King of the hill',
  assassination: 'Assassination',
  escort: 'Escort',
  boss: 'The Dictator',
  assault: 'The landing',
  tactics: 'Tactics',
};

/** The name of a map of the menus by its key; an unknown key is shown as it is. */
export const mapName = (key: string): string => MAP_LIST.find(m => m.key == key)?.name ?? key;

/** The name of a mode by its key; an unknown key is shown as it is. */
export const modeName = (key: string): string => NAMES[key as GameMode] ?? key;

export const MODES: Mode[] = [
  {
    key: 'ctf',
    tag: 'CTF',
    name: 'Capture the flag',
    pitch: 'Team against team, across the rooftops.',
    rules: [
      'Two teams, two flags. Take the enemy flag from its base and run it home.',
      'A capture counts only while your own flag is at home.',
      'First to 3 captures wins, or the team ahead after 8 minutes.',
    ],
    facts: ['2 teams', '8 min', 'Players and bots'],
    lore:
      'When the old district closed, the runners kept its roofs. Each crew flies a flag over its tower, ' +
      'and a flag is only worth what it costs to carry home. Tonight two crews want the same wind.',
    picture: CTF,
  },
  {
    key: 'survival',
    tag: 'SRV',
    name: 'Survival',
    pitch: 'Everyone together, against the hive.',
    rules: [
      'One side of players and allied bots against waves of xenos.',
      'Each wave is stronger than the last. Hold out 5 minutes.',
      'If everyone is down at once, the match is lost. Their acid blood burns: kill them at range.',
    ],
    facts: ['Co-op', '5 min', 'Endless waves'],
    lore:
      'The colony stopped answering three days ago, and your ship was the nearest. What met you at ' +
      'the airlock was not the colonists. It climbs the walls and bleeds acid, and there is more of ' +
      'it every minute. The dropship is coming back. Be alive when it lands.',
    picture: SURVIVAL,
  },
  {
    key: 'deathmatch',
    tag: 'DM',
    name: 'Deathmatch',
    pitch: 'Everyone for himself, on the rooftops.',
    rules: [
      'No teams and no flag: every other player is a foe, and each has his own colour.',
      `First to ${FRAG_LIMIT} frags wins, or the most frags after ${DEATHMATCH_TIME / 60} minutes.`,
      'A tie at the top is a draw. Every class can be picked, the xeno too.',
    ],
    facts: ['Free for all', `${DEATHMATCH_TIME / 60} min`, `${FRAG_LIMIT} frags`],
    lore:
      'The crews are gone and the flags are down. What is left on the roofs is a handful of runners ' +
      'and one rule: the last name on the board is nobody. Pick a colour, pick a gun, and make the ' +
      'ranking say yours.',
    picture: DEATHMATCH,
  },
  // The landing: Landfall's own mode (the user, 2026-12-19: "Landfall partout").
  {
    key: 'assault',
    tag: 'LND',
    name: 'The landing',
    pitch: 'Attack from the sea, take a bunker, then the summit.',
    rules: [
      'Landfall only. One side lands from the barges under fire, the other holds the hill.',
      'The attackers take a bunker, then the command post on the summit.',
      'The sides swap after each round.',
    ],
    facts: ['2 teams', 'Landfall', 'Players and bots'],
    lore:
      'The tide is the only road in. Behind the wire, two bunkers and a hill that has not yet been ' +
      'taken. The barges drop their ramps at dawn.',
    picture: LANDING,
  },
  // Tactics (the user, 2026-12-21): the conquest's offensive as a Battle of its own, and commander
  // against commander in Multiplayer since 2026-12-21.
  {
    key: 'tactics',
    tag: 'TAC',
    name: 'Tactics',
    pitch: 'Command squads from above, fight in the hero’s boots.',
    rules: [
      'Start with a squad of Scouts and build your army during the match, against the AI or another player’s commander.',
      'Hold the majority of 3 strategic points: two flanks that land your drops and show the enemy near them, and a generator.',
      'Command from above; Tab takes the hero in his squad, Tab again goes back.',
    ],
    facts: ['Squads', '3 points', 'Players and AI'],
    lore:
      'The front has no lines left, only three sites worth holding. Your squads drop where you send ' +
      'them, and the one you lead in person is the one that must not fall.',
    picture: TACTICS,
  },
];

/**
 * The card of each mode and the panel that tells the one pointed at, appended to `root`; `pick` runs
 * with the mode's key on a click. Without a hover (a phone) the first tap tells, the next one picks.
 * Returns what shows a mode's panel by its key; a mode with no card shows the first one's.
 */
export const modeCards = (root: HTMLElement, pick: (key: string) => void) => {
  const row = document.createElement('div');
  row.className = 'mode-row';
  const panel = document.createElement('div');
  panel.className = 'mode-info';
  let shown = '';
  const pairs = MODES.map(mode => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'mode-card';
    card.dataset.game = mode.key;
    card.setAttribute('aria-describedby', `mode-${mode.key}`);
    card.innerHTML =
      (mode.picture
        ? `<span class="art"><canvas width="${ART_W}" height="${ART_H}"></canvas><b>${mode.tag}</b></span>`
        : `<span class="art text"><span class="pic"><i>${mode.name.toUpperCase()}</i></span><b>${mode.tag}</b></span>`) +
      `<span class="body"><strong>${mode.name}</strong></span>`;
    if (mode.picture) {
      paint(card.querySelector('canvas')!.getContext('2d')!, mode.picture);
    }
    // Every mode's text lies in the same cell, so the panel keeps the tallest one's height.
    const info = document.createElement('div');
    info.id = `mode-${mode.key}`;
    info.innerHTML =
      `<div><em>${mode.pitch}</em>` +
      `<span class="facts">${mode.facts.map(f => `<span>${f}</span>`).join('')}</span>` +
      `<span class="rules">${mode.rules.map(r => `<span>${r}</span>`).join('')}</span></div>` +
      `<span class="lore"><small>Story</small>${mode.lore}</span>` +
      `<button type="button" class="choose">Choose ${mode.name.toLowerCase()} →</button>`;
    info.querySelector('button')!.addEventListener('click', () => pick(mode.key));
    card.addEventListener('pointerenter', e => e.pointerType == 'mouse' && show(mode.key));
    card.addEventListener('click', e => {
      const told = shown == mode.key;
      show(mode.key);
      // detail is 0 for a key press, which has shown the panel on focus.
      if (told || e.detail == 0 || !matchMedia('(hover: none)').matches) {
        pick(mode.key);
      }
    });
    card.addEventListener('focus', () => card.matches(':focus-visible') && show(mode.key));
    row.append(card);
    panel.append(info);
    return { key: mode.key as string, card, info };
  });
  const show = (key: string) => {
    shown = pairs.some(p => p.key == key) ? key : pairs[0].key;
    for (const p of pairs) {
      p.card.classList.toggle('on', p.key == shown);
      p.info.classList.toggle('on', p.key == shown);
    }
  };
  root.append(row, panel);
  return show;
};

/** `mode` as the map plays it: the landing off Landfall is capture the flag, a mode the insurgent city does not play its default, every other mode stays. */
export const landingOn = (mode: string, map: string): GameMode =>
  mode == 'assault' || !playsOn(modeOf(mode), map) ? modeOn(mode, map) : modeOf(mode);

/** The mode a link or the last visit asks for on `map`: none or an unknown one plays the map's default (the landing on Landfall). */
export const askedMode = (asked: string | null | undefined, map: string): GameMode =>
  MODE_KEYS.find(m => m == asked) ? landingOn(asked!, map) : defaultModeOn(map);

/** The landing's one map. */
export const LANDING_MAP = 'landfall';

/** Whether the map step offers `map` once `mode` is picked: Landfall alone for the landing (the user, 2026-12-22), the tactics' own (tactics/maps.ts), and for the others every map that plays them (the insurgent city: deathmatch and survival). */
export const offersMap = (mode: string, map: string): boolean =>
  mode == 'assault'
    ? map == LANDING_MAP
    : mode == 'tactics'
      ? tacticsOn(map)
      : playsOn(modeOf(mode), map);

/** The world `map`'s card tells once `mode` is picked: the landing is its own level, the beachhead; every other mode tells the map itself, the insurgent city by its card: its map comes in a chunk, for the match alone. */
export const cardDef = (mode: string, map: string) =>
  cardOf(map, modeOf(mode)) ?? mapOf(map, mode == 'assault' ? modeOf(mode) : undefined);
