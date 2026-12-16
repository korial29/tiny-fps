// The screens of a conquest under way: the map with its panel, the briefing, the end.
import {
  FACTION_COLOURS,
  FACTION_NAMES,
  FACTIONS,
  NEUTRAL,
  TERRITORIES,
} from '../../src/client/conquest/data';
import { held } from '../../src/client/conquest/enemy';
import type { ModePicture } from '../mode-art';
import type { Conquest } from '../../src/client/conquest/types';
import { LEVELS } from '../lobby/labels';
import { briefingOf } from './briefing';
import { drawCrest } from './crest';
import { paint } from '../art';
import { esc } from './frame';
import { createConquestMap } from './map';
import type { ConquestMap } from './map';
import { DONE_TEXT, OVER_TEXT } from './story';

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
  destroy(): void;
}

/** The map and its panel: the turn, who holds what, the level, the way on and Abandon (asked twice). */
export const mapScreen = (
  root: HTMLElement,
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
  root.innerHTML =
    `<div class="mapbox"></div><aside class="panel"><h3>Turn ${c.turn + 1}</h3>` +
    `<ul class="held" aria-label="Territories held">${rows}</ul>` +
    `<p class="who">${esc(LEVELS[c.skill])} bots</p><p class="say" aria-live="polite"></p>` +
    `<button type="button" class="primary" data-brief hidden>Briefing</button>` +
    `<button type="button" data-abandon>Abandon…</button>` +
    `<div class="confirm" hidden role="alertdialog" aria-label="Abandon the conquest"><p>Abandon this conquest? The territories, your faction and the turns are lost.</p>` +
    `<button type="button" class="danger" data-yes>Yes, abandon</button><button type="button" data-no>Keep playing</button></div></aside>`;
  FACTIONS.forEach((f, i) =>
    drawCrest(root.querySelectorAll<HTMLCanvasElement>('.held canvas')[i], f),
  );
  const map = createConquestMap(root.querySelector<HTMLElement>('.mapbox')!, c, {
    onPick: on.pick,
  });
  const ask = root.querySelector<HTMLElement>('.confirm')!;
  const brief = root.querySelector<HTMLButtonElement>('[data-brief]')!;
  brief.addEventListener('click', on.brief);
  root.querySelector('[data-abandon]')!.addEventListener('click', () => (ask.hidden = false));
  root.querySelector('[data-no]')!.addEventListener('click', () => (ask.hidden = true));
  root.querySelector('[data-yes]')!.addEventListener('click', on.abandon);
  const say = root.querySelector('.say')!;
  return {
    map,
    say: text => (say.textContent = text),
    brief: show => (brief.hidden = !show),
    destroy: () => map.destroy(),
  };
};

/** Paints a story picture on a canvas, the data loaded on demand (scripts/art/conquest). */
const paintStory = (
  root: HTMLElement,
  load: () => Promise<{
    STORY_W: number;
    STORY_H: number;
    STORY_KEYS: string;
    pick: ModePicture | undefined;
  }>,
) =>
  void load().then(art => {
    const g = root.querySelector<HTMLCanvasElement>('.picture')?.getContext('2d');
    if (g && art.pick) {
      paint(g, art.pick, art.STORY_W, art.STORY_H, art.STORY_KEYS);
    }
  });

const picture = (label: string) =>
  `<canvas class="picture" width="480" height="180" role="img" aria-label="${label}"></canvas>`;

/** The match waiting: the advisor, the territory, the mode, the goal, the foe, and Fight (and Back for an attack). */
export const briefingScreen = (
  root: HTMLElement,
  c: Conquest,
  fight: () => void,
  back?: () => void,
) => {
  const b = briefingOf(c);
  root.innerHTML =
    picture(`The ${FACTION_NAMES[c.role]} advisor`) +
    `<div class="stage-head"><span class="badge">${esc(b.headline)}</span><h3>${esc(b.territory)}</h3>` +
    `<span class="mode">${esc(b.mode)}</span></div>` +
    `<div class="story"><p>${esc(b.advice)}</p></div>` +
    `<dl class="facts"><div><dt>Region</dt><dd>${esc(b.region)}</dd></div><div><dt>Foe</dt><dd>${esc(b.foe)}</dd></div>` +
    `<div><dt>Bots</dt><dd>${esc(b.bots)}</dd></div></dl>` +
    `<p class="goal"><b>The challenge</b> ${esc(b.objective)}</p>` +
    `<p class="note">${esc(b.stake)} Quitting a match counts as a defeat.</p>` +
    `<div class="actions"><button type="button" class="primary" data-go>Fight</button>` +
    `${back ? '<button type="button" data-back>Back</button>' : ''}</div>`;
  paintStory(root, () =>
    import('./story-advisors').then(a => ({
      ...a,
      pick: [a.TERRAN, a.HYOKO, a.KRIGARE][FACTIONS.indexOf(c.role)],
    })),
  );
  root.querySelector('[data-go]')!.addEventListener('click', fight);
  root.querySelector('[data-back]')?.addEventListener('click', () => back?.());
};

/** The capital has fallen. */
export const overScreen = (root: HTMLElement, again: () => void) => {
  root.innerHTML =
    picture('The capital has fallen') +
    `<div class="story">${OVER_TEXT.map(p => `<p>${esc(p)}</p>`).join('')}</div>` +
    `<div class="actions"><button type="button" class="primary" data-go>Start a new conquest</button></div>`;
  paintStory(root, () => import('./story-ends').then(a => ({ ...a, pick: a.CONQUEST_LOST })));
  root.querySelector('[data-go]')!.addEventListener('click', again);
};

/** Every territory held: the palace opens, the Dictator is to come. */
export const doneScreen = (root: HTMLElement, again: () => void) => {
  root.innerHTML =
    picture('The palace opens') +
    `<div class="story">${DONE_TEXT.map(p => `<p>${esc(p)}</p>`).join('')}</div>` +
    `<div class="actions"><button type="button" class="primary" data-go>Start a new conquest</button></div>`;
  paintStory(root, () => import('./story-ends').then(a => ({ ...a, pick: a.THE_PALACE })));
  root.querySelector('[data-go]')!.addEventListener('click', again);
};
