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
import { LEVELS } from '../lobby/labels';
import { briefingOf, sceneOf } from './briefing';
import { drawCrest } from './crest';
import { showPicture } from './cinema/picture';
import type { StoryArt } from './cinema/picture';
import type { Stage } from './cinema/stage';
import { esc } from './frame';
import { createConquestMap } from './map';
import type { ConquestMap } from './map';
import { recolour } from './recolour';
import { DONE_TEXT, OVER_TEXT, SCENE_LABELS } from './story';

/** Territories held by each faction and by none. */
export const countsOf = (c: Conquest): { faction: number; n: number }[] => [
  ...FACTIONS.map(f => ({ faction: f, n: held(c, f).length })),
  { faction: NEUTRAL, n: TERRITORIES.length - FACTIONS.reduce((s, f) => s + held(c, f).length, 0) },
];

export interface MapScreen {
  map: ConquestMap;
  /** The line under the panel's numbers. */
  say(text: string): void;
  /** Shows or hides the way to a waiting match's briefing. */
  brief(show: boolean): void;
}

/** The map, its counts in the band (the turn, who holds what, the level), the way on and Abandon (asked twice). */
export const mapScreen = (
  stage: Stage,
  c: Conquest,
  on: { pick(id: string): void; brief(): void; abandon(): void },
): MapScreen => {
  const rows = countsOf(c)
    .map(
      ({ faction, n }) =>
        `<li class="${faction == c.role ? 'me' : ''}" style="--faction:${faction == NEUTRAL ? '#8d9aa7' : FACTION_COLOURS[faction].main}">` +
        `${faction == NEUTRAL ? '<i class="none"></i>' : '<canvas></canvas>'}` +
        `<span>${faction == NEUTRAL ? 'Neutral' : FACTION_NAMES[faction]}${faction == c.role ? ' (you)' : ''}</span><b>${n}</b></li>`,
    )
    .join('');
  stage.frame.innerHTML = `<div class="mapbox"></div>`;
  stage.head.innerHTML =
    `<div class="panel"><b class="turn">Turn ${c.turn + 1}</b>` +
    `<ul class="held" aria-label="Territories held">${rows}</ul>` +
    `<span class="who">${esc(LEVELS[c.skill])} bots</span></div>`;
  stage.actions.innerHTML =
    `<button type="button" class="primary" data-brief hidden>Briefing</button>` +
    `<button type="button" data-abandon>Abandon…</button>` +
    `<div class="confirm" hidden role="alertdialog" aria-label="Abandon the conquest"><p>Abandon this conquest? The territories, your faction and the turns are lost.</p>` +
    `<button type="button" class="danger" data-yes>Yes, abandon</button><button type="button" data-no>Keep playing</button></div>`;
  FACTIONS.forEach((f, i) =>
    drawCrest(stage.head.querySelectorAll<HTMLCanvasElement>('.held canvas')[i], f),
  );
  const map = createConquestMap(stage.frame.querySelector<HTMLElement>('.mapbox')!, c, {
    onPick: on.pick,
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
    say: text => stage.say([text]),
    brief: show => {
      brief.hidden = !show;
      stage.next = show ? on.brief : undefined;
    },
  };
};

/** A story picture: the briefings' and the endings' (scripts/art/conquest), loaded on demand. */
const story = (stage: Stage, label: string, load: () => Promise<StoryArt>, motion: string) =>
  stage.own(showPicture(stage.frame, label, load, motion));

/** The match waiting: its scene in the player's colours (and the rival's), the territory, the mode, the goal, the foe, and Fight (and Back for an attack). */
export const briefingScreen = (stage: Stage, c: Conquest, fight: () => void, back?: () => void) => {
  const b = briefingOf(c, standing(loadProfile().xp).rank);
  const p = c.pending!;
  const scene = sceneOf(p);
  story(
    stage,
    SCENE_LABELS[scene],
    () =>
      import('./story-briefings').then(a => {
        const name = (
          {
            assault: 'ASSAULT',
            frontier: 'FRONTIER',
            defence: 'DEFENCE',
            uprising: 'UPRISING',
            raid: 'RAID',
          } as const
        )[scene];
        return { ...a, pick: recolour(a[name], c.role, p.enemy), size: a.SIZES[name] };
      }),
    `briefing-${scene}`,
  );
  stage.head.innerHTML =
    `<div class="stage-head"><span class="badge">${esc(b.headline)}</span><h3>${esc(b.territory)}</h3>` +
    `<span class="mode">${esc(b.mode)}</span></div>` +
    `<dl class="facts"><div><dt>Region</dt><dd>${esc(b.region)}</dd></div><div><dt>Foe</dt><dd>${esc(b.foe)}</dd></div>` +
    `<div><dt>Bots</dt><dd>${esc(b.bots)}</dd></div></dl>`;
  stage.say([
    b.advice,
    ...(b.champion ? [b.champion] : []),
    ...(b.nemesis ? [b.nemesis] : []),
    `The challenge: ${b.objective}`,
    `${b.stake} Quitting a match counts as a defeat.`,
    b.bonuses,
  ]);
  stage.actions.innerHTML =
    `<button type="button" class="primary" data-go>Fight</button>` +
    `${back ? '<button type="button" data-back>Back</button>' : ''}`;
  stage.next = fight;
  stage.actions.querySelector('[data-go]')!.addEventListener('click', fight);
  stage.actions.querySelector('[data-back]')?.addEventListener('click', () => back?.());
};

/** An ending: its picture, its words and a new conquest (on its button alone: a press does not wipe the save). */
const ending = (
  stage: Stage,
  label: string,
  text: readonly string[],
  load: () => Promise<StoryArt>,
  motion: string,
  again: () => void,
) => {
  story(stage, label, load, motion);
  stage.say(text);
  stage.actions.innerHTML = `<button type="button" class="primary" data-go>Start a new conquest</button>`;
  stage.actions.querySelector('[data-go]')!.addEventListener('click', again);
};

/** The capital has fallen. */
export const overScreen = (stage: Stage, again: () => void) =>
  ending(
    stage,
    'The capital has fallen',
    OVER_TEXT,
    () =>
      import('./story-ends').then(a => ({
        ...a,
        pick: a.CONQUEST_LOST,
        size: a.SIZES.CONQUEST_LOST,
      })),
    'lost',
    again,
  );

/** Every territory held: the palace opens, the Dictator is to come. */
export const doneScreen = (stage: Stage, again: () => void) =>
  ending(
    stage,
    'The palace opens',
    DONE_TEXT,
    () =>
      import('./story-ends').then(a => ({ ...a, pick: a.THE_PALACE, size: a.SIZES.THE_PALACE })),
    'palace',
    again,
  );
