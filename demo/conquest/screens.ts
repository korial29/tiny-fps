// The screens of a conquest under way: the map with its panel, the briefing, the end.
import {
  FACTION_COLOURS,
  FACTION_NAMES,
  FACTIONS,
  NEUTRAL,
  TERRITORIES,
} from '../../src/client/conquest/data';
import { held } from '../../src/client/conquest/enemy';
import type { Conquest } from '../../src/client/conquest/types';
import { loadProfile, standing } from '../../src/client/profile/store';
import { advisorFirst, showPortrait } from './advisor/screen';
import { levelName } from './levels';
import { briefingOf, sceneOf } from './briefing';
import type { Briefing } from './briefing';
import { drawCrest } from './crest';
import { briefed } from './narrator/briefed';
import type { Narrator } from './narrator/narrator';
import { showPicture } from './cinema/picture';
import type { StoryArt } from './cinema/picture';
import type { Stage } from './cinema/stage';
import { esc } from './frame';
import { createConquestMap } from './map';
import { showPanel } from './war/panel';
import type { ConquestMap } from './map';
import { recolour } from './recolour';
import { DONE_TEXT, OVER_TEXT, SCENE_LABELS, VICTORY_LABELS, VICTORY_TEXT } from './story';
import { factionKey } from './start';
import { briefingArt, loadStory } from './story/load';

/** Territories held by each faction and by none. */
export const countsOf = (c: Conquest): { faction: number; n: number }[] => [
  ...FACTIONS.map(f => ({ faction: f, n: held(c, f).length })),
  { faction: NEUTRAL, n: TERRITORIES.length - FACTIONS.reduce((s, f) => s + held(c, f).length, 0) },
];

export interface MapScreen {
  map: ConquestMap;
  /** What a screen reader hears of the turn. */
  say(text: string): void;
  /** Shows or hides the way to a waiting match's briefing. */
  brief(show: boolean): void;
}

/**
 * The map, full screen (the user, 2027-01-01): who holds what over its sky, and over its sea the
 * panel of the war (war/panel.ts), the way on and Abandon (asked twice).
 */
export const mapScreen = (
  stage: Stage,
  c: Conquest,
  on: { pick(id: string): void; brief(): void; abandon(): void },
): MapScreen => {
  const rows = countsOf(c)
    .map(
      ({ faction, n }) =>
        `<li class="${faction == c.role ? 'me' : ''}${n ? '' : ' out'}" style="--faction:${faction == NEUTRAL ? '#aeb6c0' : FACTION_COLOURS[faction].main}">` +
        `${faction == NEUTRAL ? '<i class="none"></i>' : '<canvas></canvas>'}` +
        `<span>${faction == NEUTRAL ? 'Neutral' : FACTION_NAMES[faction]}${faction == c.role ? ' (you)' : ''}</span><b>${n}</b></li>`,
    )
    .join('');
  stage.frame.innerHTML =
    `<div class="mapbox"></div>` +
    `<div class="war-score"><div><b class="turn">Turn ${c.turn + 1}</b><span class="who">${esc(levelName(c.skill))}</span></div>` +
    `<ul class="held" aria-label="Territories held">${rows}</ul></div>`;
  stage.actions.innerHTML =
    `<button type="button" class="primary" data-brief hidden>Briefing</button>` +
    `<button type="button" data-abandon>Abandon…</button>` +
    `<div class="confirm" hidden role="alertdialog" aria-label="Abandon the conquest"><p>Abandon this conquest? The territories, your faction and the turns are lost.</p>` +
    `<button type="button" class="danger" data-yes>Yes, abandon</button><button type="button" data-no>Keep playing</button></div>`;
  FACTIONS.forEach((f, i) =>
    drawCrest(stage.frame.querySelectorAll<HTMLCanvasElement>('.held canvas')[i], f),
  );
  const panel = showPanel(stage.head, c, standing(loadProfile().xp).rank, {
    pick: on.pick,
    point: id => map.point(id),
  });
  const map = createConquestMap(stage.frame.querySelector<HTMLElement>('.mapbox')!, c, {
    onPick: on.pick,
    onHover: id => panel.light(id),
  });
  const ask = stage.actions.querySelector<HTMLElement>('.confirm')!;
  const brief = stage.actions.querySelector<HTMLButtonElement>('[data-brief]')!;
  brief.addEventListener('click', on.brief);
  stage.actions
    .querySelector('[data-abandon]')!
    .addEventListener('click', () => (ask.hidden = false));
  stage.actions.querySelector('[data-no]')!.addEventListener('click', () => (ask.hidden = true));
  stage.actions.querySelector('[data-yes]')!.addEventListener('click', on.abandon);
  stage.own(() => map.destroy());
  return {
    map,
    // For a screen reader: the panel says it to the eyes, so nothing is typed, nor blips.
    say: text => stage.say([text], () => ({ to: text.length, by: 'voice', silent: true })),
    brief: show => {
      brief.hidden = !show;
      stage.next = show ? on.brief : undefined;
    },
  };
};

/** A story picture: the briefings' and the endings' (scripts/art/conquest), loaded on demand. */
const story = (stage: Stage, label: string, load: () => Promise<StoryArt>, motion: string) =>
  stage.own(showPicture(stage.frame, label, load, motion));

/** The match waiting: its scene in the player's colours (and the rival's), the territory, the mode, the goal, the foe, and Fight (and Back for an attack), the advisor's portrait beside the words. At a big `moment` he speaks first, full screen: the briefing then goes on with his words if he is still saying them, and does not say them again if he is done. */
export const briefingScreen = (
  stage: Stage,
  c: Conquest,
  on: { fight(): void; back?(): void },
  narrator: Narrator,
  moment = false,
) => {
  const b = briefingOf(c, standing(loadProfile().xp).rank);
  // On the frigate the mentor is in the picture: he speaks there, never full screen first.
  if (moment && sceneOf(c.pending!) != 'landing') {
    advisorFirst(stage, narrator, c.role, b.read, [b.advice], speaking =>
      briefing(stage, c, b, on, narrator, speaking ? 'speaking' : 'heard'),
    );
  } else {
    briefing(stage, c, b, on, narrator);
  }
};

/** The briefing itself; `said`: the advisor has said his words already, or is saying them. */
const briefing = (
  stage: Stage,
  c: Conquest,
  b: Briefing,
  on: { fight(): void; back?(): void },
  narrator: Narrator,
  said?: 'heard' | 'speaking',
) => {
  const p = c.pending!;
  const scene = sceneOf(p);
  const art = briefingArt(scene, factionKey(c.role));
  story(
    stage,
    SCENE_LABELS[scene],
    () => loadStory(art).then(a => ({ ...a, pick: recolour(a.pick, c.role, p.enemy) })),
    art,
  );
  if (scene != 'landing') {
    showPortrait(stage, c.role);
  }
  stage.head.innerHTML =
    `<div class="stage-head"><span class="badge">${esc(b.headline)}</span><h3>${esc(b.territory)}</h3>` +
    `<span class="mode">${esc(b.mode)}</span></div>` +
    `<dl class="facts"><div><dt>Region</dt><dd>${esc(b.region)}</dd></div><div><dt>Foe</dt><dd>${esc(b.foe)}</dd></div>` +
    `<div><dt>Bots</dt><dd>${esc(b.bots)}</dd></div></dl>`;
  const cut = briefed(stage, narrator, said == 'speaking' ? undefined : said ? [] : b.read, [
    ...(said == 'heard' ? [] : [b.advice]),
    ...(b.champion ? [b.champion] : []),
    ...(b.nemesis ? [b.nemesis] : []),
    `The challenge: ${b.objective}`,
    `${b.stake} Quitting a match counts as a defeat.`,
    b.bonuses,
  ]);
  const fight = cut(on.fight);
  stage.actions.innerHTML =
    `<button type="button" class="primary" data-go>Fight</button>` +
    `${on.back ? '<button type="button" data-back>Back</button>' : ''}`;
  stage.next = fight;
  stage.actions.querySelector('[data-go]')!.addEventListener('click', fight);
  stage.actions.querySelector('[data-back]')?.addEventListener(
    'click',
    cut(() => on.back?.()),
  );
};

/** A way on from an ending: its button's words and what it does. */
interface Way {
  label: string;
  go(): void;
}

/**
 * An ending: its picture, its words and its ways on, the first the primary one. A press takes
 * `next` when given; a new conquest is never one (on its button alone: a press does not wipe the save).
 */
const ending = (
  stage: Stage,
  label: string,
  text: readonly string[],
  load: () => Promise<StoryArt>,
  motion: string,
  ways: readonly Way[],
  next?: () => void,
) => {
  story(stage, label, load, motion);
  stage.say(text);
  stage.actions.innerHTML = ways
    .map((w, i) => `<button type="button"${i ? '' : ' class="primary"'}>${esc(w.label)}</button>`)
    .join('');
  stage.actions
    .querySelectorAll('button')
    .forEach((b, i) => b.addEventListener('click', ways[i].go));
  stage.next = next;
};

const AGAIN = 'Start a new conquest';

/** The capital has fallen. */
export const overScreen = (stage: Stage, again: () => void) =>
  ending(stage, 'The capital has fallen', OVER_TEXT, () => loadStory('conquest-lost'), 'lost', [
    { label: AGAIN, go: again },
  ]);

/** Every territory held: the palace opens, the Dictator waits; the way on is his palace (the user, 2026-12-19). */
export const doneScreen = (stage: Stage, storm: () => void, again: () => void) =>
  ending(
    stage,
    'The palace opens',
    DONE_TEXT,
    () => loadStory('the-palace'),
    'palace',
    [
      { label: 'Storm the palace →', go: storm },
      { label: AGAIN, go: again },
    ],
    storm,
  );

/** The Dictator beaten in his palace: the faction's own victory scene (2026-12-20), then the credits. */
export const victoryScreen = (
  stage: Stage,
  faction: number,
  credits: () => void,
  again: () => void,
) => {
  const name = `victory-${factionKey(faction) as 'terran' | 'hyoko' | 'krigare'}` as const;
  ending(
    stage,
    VICTORY_LABELS[faction],
    VICTORY_TEXT[faction],
    () => loadStory(name),
    name,
    [
      { label: 'Credits →', go: credits },
      { label: AGAIN, go: again },
    ],
    credits,
  );
};
