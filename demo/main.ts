import { loadClasses, loadWeapons, tinyFps, warmLobby } from '../src/client';
import type { TinyFps } from '../src/client';
import { localSocket } from '../src/local';
import { BOSS_MAP } from '../src/shared/boss/data';
import { MAP_KEYS } from '../src/client/catalog';
import { tacticsMap } from '../src/shared/tactics/maps';

import { serverBrowser } from './lobby/browser';
import { playCards } from './lobby/cards';
import { ALLIES, BOTS, FEEL, FFA_BOTS, LEVELS, VERSUS } from './lobby/labels';
import { CONQUEST_PATH, PATHS, labelOf, titleOf } from './lobby/path';
import type { Kind } from './lobby/path';
import { chooseServer, createUrl, defaultTitle, joinUrl, roomId } from './lobby/rooms';
import type { RoomRow } from './lobby/rooms';
import { load, save } from './lobby/saved';
import { playTactics } from './lobby/tactics';
import {
  LANDING_MAP,
  askedMode,
  cardDef,
  landingOn,
  mapName,
  modeCards,
  modeName,
  offersMap,
} from './modes';
import { conquestCard, markCard } from './conquest/card';
import { loadWins } from '../src/client/conquest/store';
import { createConquest } from './conquest';
import { scored } from './conquest/cinema/tracks';
import type { View } from './conquest/view';
import type { Sample } from './conquest/sample';
import './conquest/screens.css';
import './conquest/cinema/cinema.css';
import './conquest/caves/promotion.css';
import './conquest/origins/origins.css';
import { createTheme } from './theme';
import { backdrop, opening } from './title';

/** When this page was built or served (vite.config.ts): tabs of another build do not share a local room. */
declare const __BUILD__: string;

const q = new URLSearchParams(location.search);

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = $<HTMLFormElement>('form');
const fields = form.elements as unknown as Record<'name' | 'title' | 'skill', HTMLInputElement> &
  Record<'map' | 'bots' | 'game', RadioNodeList>;
/** The address typed under Advanced: empty means the automatic one. */
const serverField = $<HTMLInputElement>('server');
/** The game server: the link's, the typed one, the build's, else this page's host (rooms.ts). */
const serverNow = () =>
  chooseServer({
    param: q.get('server'),
    saved: serverField.value,
    built: import.meta.env.VITE_SERVER,
    location,
  });
const status = $('status');
/** The menus' theme while the title page shows; the game plays its own. */
const theme = createTheme($('menu'));
/** The scenery behind the menus; the game hides it and stops its embers. */
const behind = backdrop($('backdrop'));
/** Shown while playing; the menu the rest of the time. */
const playing = (on: boolean) => {
  ['game', 'bar'].forEach(id => ($(id).hidden = !on));
  $('menu').hidden = on;
  behind.on(!on);
  theme.on(!on);
  if (on) {
    games.stop();
  }
};

/** Solo or multiplayer: each keeps its own last choices. */
let kind: Kind = 'solo';
/** The game's name follows the player's name until they type their own. */
let titleAuto = true;

const remember = () =>
  save(kind, {
    name: fields.name.value.trim(),
    map: fields.map.value,
    bots: fields.bots.value,
    skill: fields.skill.value,
    game: fields.game.value,
    server: serverField.value,
  });

let game: TinyFps | undefined;
/** Takes the tactics down (lobby/tactics.ts), while they play. */
let tactics: (() => void) | undefined;

/** The hints and the summary under Play follow the choices, kept for the next visit. */
const sync = () => {
  const tactical = fields.game.value == 'tactics';
  if (tactical) {
    fields.map.value = tacticsMap(fields.map.value);
  }
  remember();
  const multi = kind == 'multi';
  $('title-field').hidden = !multi;
  fields.title.disabled = !multi;
  $('tab-hint').hidden = multi;
  $('join').textContent = multi ? 'Create game' : 'Play';
  // The chosen map's words are the world's own: the game's title screen tells the same.
  const def = cardDef(fields.game.value, fields.map.value);
  $('map-info').querySelector('em')!.textContent = def.tag ?? '';
  $('map-info').querySelector('span')!.textContent = def.lore ?? '';
  const title = modeName(fields.game.value);
  const survival = fields.game.value == 'survival';
  const ffa = fields.game.value == 'deathmatch';
  for (const input of document.querySelectorAll<HTMLInputElement>('input[name="bots"]')) {
    input.nextSibling!.textContent = survival
      ? ALLIES[input.value][0]
      : ffa
        ? FFA_BOTS[input.value][0]
        : VERSUS[input.value];
  }
  // Tactics field their own squads (bought in play): no bots to count,
  const squads = tactical;
  // but the AI commander's level in solo.
  $('bots').hidden = squads && multi;
  $('bots').classList.toggle('squads', squads);
  $('bots-legend').textContent = squads ? 'Enemy commander' : 'Bots';
  const none = !squads && fields.bots.value == '0';
  // The level waits with no bots, kept for when some come back.
  $('skill').classList.toggle('off', none);
  fields.skill.disabled = none;
  const level = LEVELS[+fields.skill.value];
  $('skill-name').textContent = level;
  $('bots-hint').textContent = squads
    ? `${FEEL[+fields.skill.value >> 1]}${+fields.skill.value < 4 ? ' Their commander has fewer points.' : ''}`
    : none
      ? survival
        ? ALLIES[0][1]
        : ffa
          ? FFA_BOTS[0][1]
          : BOTS[0]
      : `${survival ? ALLIES[fields.bots.value][1] : ffa ? FFA_BOTS[fields.bots.value][1] : BOTS[fields.bots.value]} ${FEEL[+fields.skill.value >> 1]}`;
  const bots = none
    ? 'no bots'
    : survival
      ? ALLIES[fields.bots.value][0].replace('bot', `${level.toLowerCase()} bot`)
      : ffa
        ? FFA_BOTS[fields.bots.value][0].replace('bot', `${level.toLowerCase()} bot`)
        : `${level.toLowerCase()} bots ${VERSUS[fields.bots.value]}`;
  $('summary').textContent =
    `${cardDef(fields.game.value, fields.map.value).name} · ${title.toLowerCase()} · ${squads ? (multi ? 'your squads against another commander' : `your squads against the AI commander, ${level.toLowerCase()}`) : bots}`;
};

const pick = <T extends string>(v: string | null | undefined, ok: T[], or: T): T =>
  ok.includes(v as T) ? (v as T) : or;

/** The fields take the last choices of the way to play (`k`), or its defaults: solo has bots, multiplayer none. */
const apply = (k: Kind, link = false) => {
  const was = load(k);
  const q = link ? new URLSearchParams(location.search) : new URLSearchParams();
  fields.map.value = pick(q.get('map') ?? was.map, [...MAP_KEYS], 'highline');
  // A link that names the map without a mode plays the map's own default: the landing on Landfall.
  const asked = q.get('game') ?? (q.has('map') ? undefined : was.game);
  fields.game.value = askedMode(asked, fields.map.value);
  fields.bots.value = pick(q.get('bots') ?? was.bots, ['0', '4', '8'], k == 'solo' ? '4' : '0');
  fields.skill.value = pick(
    q.get('skill') ?? was.skill,
    ['0', '1', '2', '3', '4', '5', '6', '7'],
    '4',
  );
  serverField.value = was.server ?? '';
};

/** Plays: a local room, or the server at `url` (a joined room's own mode and map with it). */
const start = (options: { url: string; room?: RoomRow } | { local: true }, text: string) => {
  const room = 'url' in options ? options.room : undefined;
  const mode = room
    ? landingOn(room.mode, room.map)
    : landingOn(fields.game.value, fields.map.value);
  // The Dictator's fight is played in his palace, whatever map the menu holds (the user,
  // 2026-12-19: a new throne room).
  const map = mode == 'boss' ? BOSS_MAP : (room?.map ?? fields.map.value);
  const bots = +fields.bots.value;
  const botSkill = +fields.skill.value;
  const crawlers = q.get('crawlers') == 'only' ? ('only' as const) : undefined;
  playing(true);
  // Tactics play in the tactics view's own game (lobby/tactics.ts): this tab's room, or a server's,
  // commander against commander (since 2026-12-21).
  if (mode == 'tactics') {
    status.textContent = 'url' in options ? text : 'Tactics';
    tactics = playTactics(
      $('game'),
      tacticsMap(map),
      leave,
      'url' in options ? { url: options.url, name: fields.name.value.trim() } : { skill: botSkill },
    );
    return;
  }
  // A local room per map picked and per build of the page: a tab left open on another map, or on
  // an older build, hosted the one room there was, and its map and its rules won over the choice
  // made here (the user, 2026-11-11: always Tranquility whatever I pick). A server has its own
  // map and its bots, from the creator's URL. In a game, the host picks the next map. The character is the
  // game's title screen's to pick (the user, 2026-11-14); ?body=1 still starts as the woman.
  game = tinyFps($('game'), {
    name: fields.name.value.trim(),
    map,
    mode,
    body: q.get('body') == '1' ? 1 : 0,
    // The display settings picked for this machine (src/client/auto/).
    auto: true,
    // The character screen first, the map loading after its Start (the user, 2026-11-24); ?cast=0 skips it.
    cast: q.get('cast') != '0',
    ...('url' in options
      ? { url: options.url }
      : {
          // ?crawlers=only, a debug switch of survival: every xeno a crawler (Rules.crawlers).
          socket: localSocket(
            `demo-${mode}-${map}-${bots}-${botSkill}${crawlers ? '-crawlers' : ''}-${__BUILD__}`,
            { map, mode, bots, botSkill, ...(crawlers ? { crawlers } : {}) },
          ),
        }),
  });
  status.textContent = text;
  const bar = $('bar');
  bar.classList.toggle('cast', q.get('cast') != '0');
  game.on('start', () => bar.classList.remove('cast'));
  game.on('close', () => (status.textContent = 'Disconnected'));
  // Quit, from the game's pause menu: back to this page's menu.
  game.on('quit', leave);
};

/** The Settings step's button: plays solo, or creates the room on the server. */
const submit = () => {
  if (kind == 'solo') {
    start({ local: true }, 'Playing locally');
    return;
  }
  const server = serverNow();
  const title = fields.title.value.trim();
  const url = createUrl(server, roomId(title), {
    title,
    map: fields.map.value,
    mode: fields.game.value,
    bots: +fields.bots.value,
    botSkill: +fields.skill.value,
  });
  start({ url }, `Playing on ${server}`);
};

/** A Join of the list: the room plays its own map, mode and bots. */
const joinRoom = (room: RoomRow, server: string) => {
  const dialog = $<HTMLDialogElement>('join-dialog');
  $('join-title').textContent = room.title;
  $('join-info').textContent =
    `${modeName(room.mode)} · ${mapName(room.map)} · ${room.players}/${room.max} players`;
  const name = $<HTMLInputElement>('join-name');
  name.value = fields.name.value;
  pending = () => {
    fields.name.value = name.value.trim();
    remember();
    start({ url: joinUrl(server, room.id), room }, `Playing on ${server}`);
  };
  dialog.showModal();
  name.select();
};
/** What the join panel's Play does: set when a Join opens it. */
let pending: (() => void) | undefined;

const games = serverBrowser({
  server: serverNow,
  address: serverField,
  list: $('rooms') as HTMLUListElement,
  note: $('rooms-note'),
  text: $('rooms-text'),
  detail: $('rooms-detail'),
  // Nothing to create a game on when the server does not answer.
  reachable: ok => ($<HTMLButtonElement>('create').disabled = !ok),
  refresh: $<HTMLButtonElement>('refresh'),
  join: joinRoom,
});

/**
 * The title page's steps (the user, 2026-11-30): the game mode on cards of its own, then the
 * map, then the settings and Play; multiplayer lists the games first (lobby/path.ts). Each step
 * is a history entry, so the browser's Back goes a step back.
 */
const at = (): number => history.state?.n ?? 0;
const wayOf = (): Kind => history.state?.kind ?? 'solo';
/** The step the page opened on: the history holds no entry before it. */
let first = 0;
/** The Conquest card, for its badge once a conquest is complete (set once the card is made). */
const conquestBadge: { card?: HTMLElement } = {};
const step = (n: number, way: Kind) => {
  if (way != kind) {
    kind = way;
    apply(kind);
  }
  // A conquest screen is the conquest's own step, past the modes (conquest/index.ts).
  const camp: View | undefined = history.state?.camp;
  const path = camp ? CONQUEST_PATH : PATHS[kind];
  const here = camp ? 1 : n;
  const id = path[here];
  $('play').hidden = id != 'play';
  $('lobby').hidden = id != 'games';
  $('modes').hidden = id != 'mode';
  form.hidden = id != 'map' && id != 'setup';
  form.dataset.step = id;
  $('keys').hidden = id != 'setup';
  $('step-title').textContent = camp ? conquest.show(camp) : titleOf(kind, id);
  if (!camp) {
    conquest.hide();
    // Back on the title page after the credits: the badge of the conquest just completed.
    if (conquestBadge.card) {
      markCard(conquestBadge.card, loadWins());
    }
  }
  form.dataset.way = kind;
  $('steps').replaceChildren(
    ...path.map((s, i) => {
      const li = document.createElement('li');
      li.classList.toggle('on', i == here);
      const label = document.createElement('button');
      label.type = 'button';
      label.textContent = labelOf(kind, s);
      // The earlier steps go back; the ones ahead are not links.
      label.addEventListener('click', () => i < at() && back(i));
      li.append(label);
      return li;
    }),
  );
  // The buttons say the steps they go to, as the breadcrumb names them.
  $('back').textContent = `← ${path[here - 1] ? labelOf(kind, path[here - 1]) : ''}`;
  $('next').textContent = `${path[here + 1] ? labelOf(kind, path[here + 1]) : ''} →`;
  showMode(fields.game.value);
  for (const card of document.querySelectorAll<HTMLElement>('.map')) {
    const map = card.querySelector('input')!.value;
    card.hidden = !offersMap(fields.game.value, map);
    card.querySelector('strong')!.textContent = cardDef(fields.game.value, map).name ?? '';
    for (const img of card.querySelectorAll<HTMLImageElement>('img[data-landing]')) {
      img.hidden = img.dataset.landing != String(fields.game.value == 'assault');
    }
  }
  if (id == 'games') {
    games.start();
  } else {
    games.stop();
  }
  sync();
};
/** Forward to step `n`, a history entry. */
const ahead = (n: number, way: Kind = kind) => {
  history.pushState({ n, kind: way }, '');
  step(n, way);
  scrollTo(0, 0);
};
/** Back to the earlier step `n`: through the history while it has the entries. */
const back = (n: number) => {
  if (n >= first) {
    history.go(n - at());
  } else {
    history.replaceState({ n, kind }, '');
    first = n;
    step(n, kind);
  }
};
const pickMode = (key: string) => {
  fields.game.value = key;
  // The landing is Landfall's alone: picking it sets the map.
  if (key == 'assault') {
    fields.map.value = LANDING_MAP;
  } else if (!offersMap(key, fields.map.value)) {
    // The map of the last choice may not play this mode (the insurgent city).
    fields.map.value = 'highline';
  }
  ahead(at() + 1);
};
// The way picked brings its own last choices (step() applies them); the name stays.
playCards($('play'), way => ahead(1, way));
const showMode = modeCards($('modes'), pickMode);
const conquest = createConquest({
  root: $('conquest'),
  at,
  change: () => step(at(), 'solo'),
  duck: theme.duck,
  build: __BUILD__,
  // The class is the conquest's to lock, and the pause menu's Quit warns of the defeat it counts as.
  launch: options => {
    playing(true);
    game = tinyFps($('game'), {
      ...options,
      name: fields.name.value.trim(),
      body: 0,
      auto: true,
    });
    status.textContent = 'Conquest';
    const bar = $('bar');
    bar.classList.add('cast');
    game.on('start', () => bar.classList.remove('cast'));
    return game;
  },
  // The offensive's tactics (conquest/index.ts offend()) mount their own game in the box.
  stage: () => {
    playing(true);
    status.textContent = 'Conquest';
    return $('game');
  },
  leave: () => leave(),
  // The first step, entry 0: back through the history when it holds it, else in its place.
  title: () => {
    if (at() > 0 && first == 0) {
      history.go(-at());
    } else {
      history.replaceState({ n: 0, kind: 'solo' }, '');
      step(0, 'solo');
    }
  },
});
// The conquest's scenes play their own themes: the title page's waits under them.
conquest.onScene(cue => theme.hold(scored(cue)));
conquestBadge.card = conquestCard($('play'), conquest.open);
markCard(conquestBadge.card, loadWins());
$('back').addEventListener('click', () => back(at() - 1));
$('next').addEventListener('click', () => ahead(at() + 1));
$('create').addEventListener('click', () => ahead(at() + 1));
$('join-cancel').addEventListener('click', () => $<HTMLDialogElement>('join-dialog').close());
$('join-form').addEventListener('submit', () => {
  pending?.();
  pending = undefined;
});
addEventListener('popstate', () => step(at(), wayOf()));

const leave = () => {
  tactics?.();
  tactics = undefined;
  game?.destroy();
  game = undefined;
  playing(false);
  // The games list asks again.
  step(at(), kind);
};

form.addEventListener('input', e => {
  if (e.target == fields.name) {
    if (titleAuto) {
      fields.title.value = defaultTitle(fields.name.value);
    }
  } else if (e.target == fields.title) {
    titleAuto = false;
  }
  sync();
});
form.addEventListener('change', e => {
  // The landing is played on Landfall alone: another map plays capture the flag.
  if (e.target instanceof HTMLInputElement && e.target.name == 'map') {
    fields.game.value = landingOn(fields.game.value, fields.map.value);
  }
  // An emptied game name goes back to following the player's.
  if (e.target == fields.title && !fields.title.value.trim()) {
    titleAuto = true;
    fields.title.value = defaultTitle(fields.name.value);
  }
  sync();
});
serverField.placeholder = chooseServer({
  param: q.get('server'),
  built: import.meta.env.VITE_SERVER,
  location,
});
serverField.addEventListener('input', sync);
$('reset').addEventListener('click', () => {
  serverField.value = '';
  sync();
  games.refresh();
});
form.addEventListener('submit', e => {
  e.preventDefault();
  submit();
});
// Leaving a conquest match is a defeat, as the pause menu's Quit.
$('leave').addEventListener('click', () => (conquest.live() ? conquest.quit() : leave()));
// In play the frags and the radio's screen are top left: the bar goes to the bottom left then, and
// back up on the title screen and the pause menu (no pointer lock), whose panel covers that corner.
document.addEventListener('pointerlockchange', () =>
  $('bar').classList.toggle('play', !!document.pointerLockElement),
);

// ?name=…&mode=local|server&game=ctf|survival|deathmatch|zone|assassination|escort|boss&map=highline|tranquility|landfall|seraphfall&body=0|1&bots=0|4|8&skill=0…7&url=… joins
// right away (mode=server joins exactly that url, anything else plays locally); without it, the
// choices of the last visit.
const direct = q.get('mode') == 'server' ? q.get('url') : null;
const way: Kind = q.get('mode') == 'server' ? 'multi' : 'solo';
kind = way;
apply(way, true);
fields.name.value =
  q.get('name') ??
  (load(way).name || load('solo').name || `Player ${Math.floor(Math.random() * 900) + 100}`);
fields.title.value = defaultTitle(fields.name.value);
// A link that names the game opens on the maps; otherwise the first step shows.
first = q.has('game') || q.has('name') ? PATHS[way].indexOf('map') : 0;
history.replaceState({ n: first, kind: way }, '');
step(first, way);
opening($('opening'), q, $('step-title'));
// ?conquest=level|faction|intro|map|briefing|defence|offensive|uprising|raid|frontier|infiltration|landing|escape|promotion|jarl|dreadnought|kazehime|over|done|palace|retry|victory|credits shows that screen on a sample
// conquest (dev server only), &fight=1 plays its waiting match at once (nothing saved), &faction=terran|hyoko|krigare picks the intro's, the briefing's and
// the palace's and the victory's faction, &territory=<id> the briefing's target;
// ?conquest=uprising plays the insurgent city at once (docs/UPRISING.md), and with &territory= shows a rising's briefing;
// &step=0..5 the part the caves start at (shared/caves/types.ts PART);
// ?conquest=map&state=start|mid|replay|won is the map alone (conquest/map/preview.ts).
if (import.meta.env.DEV && q.has('conquest')) {
  if (q.get('conquest') == 'map' && q.has('state')) {
    void import('./conquest/map/preview').then(m => m.preview(q));
  } else {
    conquest.debug(
      q.get('conquest') as Sample,
      q.get('faction') ?? undefined,
      q.get('territory') ?? undefined,
      q.get('fight') == '1',
      Number(q.get('step') ?? 0),
    );
    // The headless flow checks win a conquest match without playing it (dev server only).
    Object.assign(globalThis, { conquestWin: conquest.debugWin });
  }
}
if (q.has('name')) {
  if (direct) {
    start({ url: direct }, `Playing on ${direct}`);
  } else {
    start({ local: true }, 'Playing locally');
  }
}

// The classes' models and the weapons' code come in chunks of their own: asked for once the menu
// has its first picture, so they are in by the time the character screen shows.
requestAnimationFrame(() =>
  setTimeout(() => {
    void loadClasses();
    void loadWeapons();
    // The character screen's first picture, built while the menu idles (the user, 2026-12-20);
    // a link that plays at once has its screen open already.
    if (!game) {
      warmLobby(fields.map.value);
    }
  }),
);
