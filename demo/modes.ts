// The first screen of the title page (the user, 2026-11-30): the game modes as large cards, each a
// pixel-art picture, what the mode is in a few lines and a short story under it. Picking one goes
// on to the maps.
import { DEATHMATCH_TIME, FRAG_LIMIT } from '../src/shared/deathmatch';
import { modeOn } from '../src/client/catalog';
import { MODES as MODE_KEYS, OFFLINE_MODES, defaultModeOn, modeOf } from '../src/shared/mode';
import type { GameMode } from '../src/shared/mode';
import { paint } from './art';
import type { Kind } from './lobby/path';
import { ART_H, ART_W, CTF, DEATHMATCH, SURVIVAL } from './mode-art';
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
      'One side of players and allied bots against waves of xenomorphs.',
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
      'A tie at the top is a draw. Every class can be picked, the xenomorph too.',
    ],
    facts: ['Free for all', `${DEATHMATCH_TIME / 60} min`, `${FRAG_LIMIT} frags`],
    lore:
      'The crews are gone and the flags are down. What is left on the roofs is a handful of runners ' +
      'and one rule: the last name on the board is nobody. Pick a colour, pick a gun, and make the ' +
      'ranking say yours.',
    picture: DEATHMATCH,
  },
  // The landing: Landfall's own mode (the user, 2026-12-19: "Landfall partout"). Its picture is the
  // capture the flag's for now; a hand-drawn one is open (the pixel artist's).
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
    picture: CTF,
  },
  // Tactics (the user, 2026-12-21): the conquest's offensive as a Battle of its own, offline alone
  // until the multiplayer lots (OFFLINE_MODES). No picture yet: the pixel artist draws it.
  {
    key: 'tactics',
    tag: 'TAC',
    name: 'Tactics',
    pitch: 'Command squads from above, fight in the hero’s boots.',
    rules: [
      'Requisition your squads, then deploy them against an AI commander.',
      'Hold the majority of 3 strategic points: two flanks that land your drops and show the enemy near them, and a generator.',
      'Command from above; Tab takes the hero in his squad, Tab again goes back.',
    ],
    facts: ['Squads', '3 points', 'Offline'],
    lore:
      'The front has no lines left, only three sites worth holding. Your squads drop where you send ' +
      'them, and the one you lead in person is the one that must not fall.',
  },
];

/** The card of each mode, appended to `root`; `pick` runs with the mode's key on a click. */
export const modeCards = (root: HTMLElement, pick: (key: string) => void) =>
  MODES.map(mode => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'mode-card';
    card.dataset.game = mode.key;
    card.innerHTML =
      (mode.picture
        ? `<span class="art"><canvas width="${ART_W}" height="${ART_H}"></canvas><b>${mode.tag}</b></span>`
        : `<span class="art text"><span class="pic"><i>${mode.name.toUpperCase()}</i></span><b>${mode.tag}</b></span>`) +
      `<span class="body"><strong>${mode.name}</strong><em>${mode.pitch}</em>` +
      `<span class="facts">${mode.facts.map(f => `<span>${f}</span>`).join('')}</span>` +
      `<span class="rules">${mode.rules.map(r => `<span>${r}</span>`).join('')}</span>` +
      `<span class="lore"><small>Story</small>${mode.lore}</span>` +
      `<span class="cta">Choose ${mode.name.toLowerCase()} →</span></span>`;
    if (mode.picture) {
      paint(card.querySelector('canvas')!.getContext('2d')!, mode.picture);
    }
    card.addEventListener('click', () => pick(mode.key));
    root.append(card);
    return card;
  });

/** `mode` as the map plays it: the landing off Landfall is capture the flag, every other mode stays. */
export const landingOn = (mode: string, map: string): GameMode =>
  mode == 'assault' ? modeOn(mode, map) : modeOf(mode);

/** The mode a link or the last visit asks for on `map`: none or an unknown one plays the map's default (the landing on Landfall). */
export const askedMode = (asked: string | null | undefined, map: string): GameMode =>
  MODE_KEYS.find(m => m == asked) ? landingOn(asked!, map) : defaultModeOn(map);

/** Whether the way to play `kind` offers the mode `key`: multiplayer leaves the offline ones (tactics) out. */
export const offered = (key: string, kind: Kind): boolean =>
  kind == 'solo' || !OFFLINE_MODES.includes(key as GameMode);
