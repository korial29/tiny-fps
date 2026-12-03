import { tinyFps } from '../src/client';
import type { TinyFps } from '../src/client';
import { localSocket } from '../src/local';
import { MAPS } from '../src/shared/maps';
import { MODES as MODE_KEYS, modeOf } from '../src/shared/mode';
import { MODES, modeCards } from './modes';
import { createTheme } from './theme';

/** When this page was built or served (vite.config.ts): tabs of another build do not share a local room. */
declare const __BUILD__: string;

const q = new URLSearchParams(location.search);

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = $<HTMLFormElement>('form');
const fields = form.elements as unknown as Record<'name' | 'url' | 'skill', HTMLInputElement> &
  Record<'map' | 'bots' | 'mode' | 'game', RadioNodeList>;
const status = $('status');
/** Shown while playing; the menu the rest of the time. */
/** The menus' theme while the title page shows; the game plays its own. */
const theme = createTheme($('menu'));
const playing = (on: boolean) => {
  ['game', 'bar'].forEach(id => ($(id).hidden = !on));
  $('menu').hidden = on;
  theme.on(!on);
};

/** The last choices, so a return to the page starts where it was left. */
const SAVED = 'tiny-fps-setup';
type Setup = {
  name: string;
  map: string;
  bots: string;
  skill: string;
  mode: string;
  game: string;
  url: string;
};
const load = (): Partial<Setup> => {
  try {
    return JSON.parse(localStorage.getItem(SAVED) ?? '{}') as Partial<Setup>;
  } catch {
    return {};
  }
};
const save = () => {
  try {
    localStorage.setItem(
      SAVED,
      JSON.stringify({
        name: fields.name.value.trim(),
        map: fields.map.value,
        bots: fields.bots.value,
        skill: fields.skill.value,
        mode: fields.mode.value,
        game: fields.game.value,
        url: fields.url.value,
      } satisfies Setup),
    );
  } catch {
    // No storage (a private window): the page still works, it just forgets.
  }
};

/** The bots' levels, `Rules.botSkill` 0 to 7 (bot.ts's `personaOf()`), and what they mean in a fight. */
const LEVELS = [
  'Novice',
  'Average',
  'Experienced',
  'Skilled',
  'Adept',
  'Masterful',
  'Inhuman',
  'Godlike',
];
const FEEL = [
  'They are slow to react and aim badly.',
  'They react in time and aim fairly.',
  'They are quick and accurate, and often dash out of the way of a shot.',
  'They react at once, aim true and dodge almost every shot.',
];
const BOTS: Record<string, string> = {
  0: 'No bots: the teams are the people who join.',
  4: 'Bots fill each team up to 2 players and make way when people join.',
  8: 'Bots fill each team up to 4 players and make way when people join.',
};

/** Deathmatch has no sides: the bots are more players of the free for all, up to 4 or 8 in the room. */
const FFA_BOTS: Record<string, [string, string]> = {
  0: ['None', 'No bots: the players are the people who join.'],
  4: ['3 bots', 'Bots fill the room up to 4 players and make way when people join.'],
  8: ['7 bots', 'Bots fill the room up to 8 players and make way when people join.'],
};

/**
 * Survival has one side of people, so the same picks read as the allied bots beside you: a side of
 * 2 or of 4 (room/bots.ts, allies()), not two teams (the user, 2026-11-29).
 */
const ALLIES: Record<string, [string, string]> = {
  0: ['None', 'No bots: your side is the people who join.'],
  4: ['1 bot', 'One allied bot fights beside you and makes way when someone joins.'],
  8: ['3 bots', 'Three allied bots fight beside you and make way when people join.'],
};
const VERSUS: Record<string, string> = { 0: 'None', 4: '2 v 2', 8: '4 v 4' };

let game: TinyFps | undefined;

/** The mode last shown over the maps: its picture is painted again only when it changes. */
let shown = '';
/** The map screen's banner: the mode picked, its picture small, its facts and its rules in a line. */
const chosen = (key: string) => {
  const mode = MODES.find(m => m.key == key)!;
  if (key != shown) {
    shown = key;
    $('game-tag').textContent = mode.tag;
    $('game-name').textContent = mode.name;
    $('game-hint').textContent = mode.pitch;
    $('game-facts').innerHTML = mode.facts.map(f => `<span>${f}</span>`).join('');
    $('game-rules').textContent = mode.rules.join(' ');
    mode.paint($<HTMLCanvasElement>('game-art').getContext('2d')!);
  }
  return mode;
};

/** The hints, the server URL and the summary under Play follow the choices, kept for the next visit. */
const sync = () => {
  save();
  const server = fields.mode.value == 'server';
  $('url').hidden = !server;
  // A server plays its own map (MAP) and fills with its own bots (BOTS, BOT_SKILL): the choices
  // here do nothing.
  ($('maps') as HTMLFieldSetElement).disabled = server;
  ($('bots') as HTMLFieldSetElement).disabled = server;
  // A server plays its own game (MODE) too.
  ($('games') as HTMLFieldSetElement).disabled = server;
  const title = chosen(fields.game.value).name;
  const survival = fields.game.value == 'survival';
  const ffa = fields.game.value == 'deathmatch';
  for (const input of document.querySelectorAll<HTMLInputElement>('input[name="bots"]')) {
    input.nextSibling!.textContent = survival
      ? ALLIES[input.value][0]
      : ffa
        ? FFA_BOTS[input.value][0]
        : VERSUS[input.value];
  }
  const none = fields.bots.value == '0';
  // The level waits with no bots, kept for when some come back.
  $('skill').classList.toggle('off', none);
  fields.skill.disabled = none;
  const level = LEVELS[+fields.skill.value];
  $('skill-name').textContent = level;
  $('bots-hint').textContent = server
    ? 'Set by the server.'
    : none
      ? survival
        ? ALLIES[0][1]
        : ffa
          ? FFA_BOTS[0][1]
          : BOTS[0]
      : `${survival ? ALLIES[fields.bots.value][1] : ffa ? FFA_BOTS[fields.bots.value][1] : BOTS[fields.bots.value]} ${FEEL[+fields.skill.value >> 1]}`;
  $('mode-hint').textContent = server
    ? 'Join a tiny-fps server. It picks the map and the bots.'
    : survival
      ? 'Open this page in another tab to join your side.'
      : ffa
        ? 'Open this page in another tab to join the free for all.'
        : 'Open this page in another tab to join the other team.';
  const bots = none
    ? 'no bots'
    : survival
      ? ALLIES[fields.bots.value][0].replace('bot', `${level.toLowerCase()} bot`)
      : ffa
        ? FFA_BOTS[fields.bots.value][0].replace('bot', `${level.toLowerCase()} bot`)
        : `${level.toLowerCase()} bots ${VERSUS[fields.bots.value]}`;
  $('summary').textContent = server
    ? `On ${fields.url.value || 'a server'}`
    : `${MAPS[fields.map.value].name} · ${title.toLowerCase()} · ${bots}`;
};

const join = () => {
  const name = fields.name.value.trim();
  const server = fields.mode.value == 'server';
  const url = fields.url.value;
  const map = fields.map.value;
  const bots = +fields.bots.value;
  const mode = modeOf(fields.game.value);
  const botSkill = +fields.skill.value;
  playing(true);
  // A local room per map picked and per build of the page: a tab left open on another map, or on
  // an older build, hosted the one room there was, and its map and its rules won over the choice
  // made here (the user, 2026-11-11: always Tranquility whatever I pick). A server has its own
  // map (MAP) and its bots (BOTS). In a game, the host picks the next map. The character is the
  // game's title screen's to pick (the user, 2026-11-14); ?body=1 still starts as the woman.
  game = tinyFps($('game'), {
    name,
    map,
    mode,
    body: q.get('body') == '1' ? 1 : 0,
    // The character screen first, the map loading after its Start (the user, 2026-11-24); ?cast=0 skips it.
    cast: q.get('cast') != '0',
    ...(server
      ? { url }
      : {
          socket: localSocket(`demo-${mode}-${map}-${bots}-${botSkill}-${__BUILD__}`, {
            map,
            mode,
            bots,
            botSkill,
          }),
        }),
  });
  status.textContent = server ? `Playing on ${url}` : 'Playing locally';
  const bar = $('bar');
  bar.classList.toggle('cast', q.get('cast') != '0');
  game.on('start', () => bar.classList.remove('cast'));
  game.on('close', () => (status.textContent = 'Disconnected'));
  // Quit, from the game's pause menu: back to this page's menu.
  game.on('quit', leave);
};

/**
 * The title page's three steps (the user, 2026-11-30): the game mode on cards of its own, then the
 * map, then the settings and Play. Each step is a history entry, so the browser's Back goes a step
 * back.
 */
const STEPS = ['mode', 'map', 'setup'] as const;
const TITLES = ['Select your game mode!', 'Select the map!', 'Set up your game!'];
/** The step on screen, 0 to 2. */
const at = (): number => history.state?.step ?? 0;
/** The step the page opened on: the history holds no entry before it. */
let first = 0;
const step = (n: number) => {
  $('modes').hidden = n != 0;
  form.hidden = n == 0;
  form.dataset.step = `${n}`;
  $('keys').hidden = n != 2;
  STEPS.forEach((s, i) => $(`step-${s}`).classList.toggle('on', i == n));
  $('step-title').textContent = TITLES[n];
  // On the settings step the map picked, a reminder in a tile like the mode's.
  const def = MAPS[fields.map.value];
  $<HTMLImageElement>('map-art').src =
    form.querySelector<HTMLImageElement>('.map:has(:checked) img')!.src;
  $('map-tag').textContent = def.tag ?? '';
  $('map-name').textContent = def.name ?? '';
  $('map-lore').textContent = def.lore ?? '';
  for (const card of document.querySelectorAll<HTMLElement>('.mode-card')) {
    card.classList.toggle('last', card.dataset.game == fields.game.value);
  }
};
/** Forward to step `n`, a history entry. */
const ahead = (n: number) => {
  history.pushState({ step: n }, '');
  step(n);
  scrollTo(0, 0);
};
/** Back to the earlier step `n`: through the history while it has the entries. */
const back = (n: number) => {
  if (n >= first) {
    history.go(n - at());
  } else {
    history.replaceState({ step: n }, '');
    first = n;
    step(n);
  }
};
const pickMode = (key: string) => {
  fields.game.value = key;
  sync();
  ahead(1);
};
modeCards($('modes'), pickMode);
$('back').addEventListener('click', () => back(0));
$('next').addEventListener('click', () => ahead(2));
$('back-map').addEventListener('click', () => back(1));
// The breadcrumb's earlier steps go back too.
$('crumb-mode').addEventListener('click', () => at() > 0 && back(0));
$('crumb-map').addEventListener('click', () => at() > 1 && back(1));
addEventListener('popstate', () => step(at()));

const leave = () => {
  game?.destroy();
  game = undefined;
  playing(false);
};

form.addEventListener('input', sync);
form.addEventListener('change', sync);
form.addEventListener('submit', e => {
  e.preventDefault();
  join();
});
$('leave').addEventListener('click', leave);
// In play the frags and the radio's screen are top left: the bar goes to the bottom left then, and
// back up on the title screen and the pause menu (no pointer lock), whose panel covers that corner.
document.addEventListener('pointerlockchange', () =>
  $('bar').classList.toggle('play', !!document.pointerLockElement),
);

// A map card's words are the map's own: the game's title screen tells the same.
for (const card of document.querySelectorAll('.map')) {
  const def = MAPS[card.querySelector('input')!.value];
  [def.tag, def.name, def.lore].forEach(
    (text, i) => (card.querySelectorAll('em, strong, p')[i].textContent = text ?? ''),
  );
}

// ?name=…&mode=local|server&game=ctf|survival|deathmatch&map=highline|tranquility|landfall|seraphfall&body=0|1&bots=0|4|8&skill=0…7&url=… joins
// right away;
// without it, the choices of the last visit.
const was = load();
const pick = <T extends string>(v: string | null | undefined, ok: T[], or: T): T =>
  ok.includes(v as T) ? (v as T) : or;
fields.name.value =
  q.get('name') ?? (was.name || `Player ${Math.floor(Math.random() * 900) + 100}`);
fields.mode.value = pick(q.get('mode') ?? was.mode, ['local', 'server'], 'local');
fields.game.value = pick(q.get('game') ?? was.game, [...MODE_KEYS], 'ctf');
fields.map.value = pick(q.get('map') ?? was.map, Object.keys(MAPS), 'highline');
fields.url.value = q.get('url') ?? was.url ?? fields.url.value;
fields.bots.value = pick(q.get('bots') ?? was.bots, ['0', '4', '8'], '0');
fields.skill.value = pick(
  q.get('skill') ?? was.skill,
  ['0', '1', '2', '3', '4', '5', '6', '7'],
  '4',
);
sync();
// A link that names the game opens on the maps; otherwise the modes come first.
first = +(q.has('game') || q.has('name'));
history.replaceState({ step: first }, '');
step(first);
if (q.has('name')) {
  join();
}
