// The screens of a campaign under way: the next challenge, the progress, the game over and the end.
import { LIVES, STAGES, SURVIVE_WAVES } from '../../src/client/campaign/data';
import type { Stage } from '../../src/client/campaign/data';
import { stageOf, tally } from '../../src/client/campaign/state';
import type { Campaign } from '../../src/client/campaign/state';
import { MAPS } from '../../src/shared/maps';
import { TRAITS } from '../../src/client/hud/lobby';
import { DEATHMATCH_TIME, FRAG_LIMIT } from '../../src/shared/deathmatch';
import { LEVELS } from '../lobby/labels';
import { MODES } from '../modes';
import { STAGE_TEXT, WON_TEXT } from './story';
import { esc, frame } from './frame';

/** What wins a stage, in words: deathmatch alone at the top, survival the waves, flags the captures. */
export const goalOf = (s: Stage): string =>
  s.mode == 'deathmatch'
    ? `Finish first, alone, against ${s.bots - 1} fighters: ${FRAG_LIMIT} frags, or the most after ${DEATHMATCH_TIME / 60} minutes. A tie is a defeat.`
    : s.mode == 'survival'
      ? `Hold out ${SURVIVE_WAVES} waves with ${s.bots / 2 - 1} allied bots at your side. If all of you fall, it is a defeat.`
      : `Score more captures than the enemy team, ${s.bots / 2} against ${s.bots / 2}. A draw is a defeat.`;

const modeName = (s: Stage) => MODES.find(m => m.key == s.mode)!.name;

/** The lives as hearts, the ones lost greyed. */
export const hearts = (lives: number): string =>
  `<span class="lives" role="img" aria-label="${lives} of ${LIVES} lives left">${Array.from(
    { length: LIVES },
    (_, i) => `<i class="${i < lives ? 'on' : ''}">♥</i>`,
  ).join('')}</span>`;

/** The next challenge: the story so far, the map, the mode, what wins it, and Fight. */
export const stageScreen = (root: HTMLElement, c: Campaign, fight: () => void) => {
  const s = stageOf(c)!;
  const map = MAPS[s.map].name;
  root.innerHTML =
    frame(`stage-${s.map}`) +
    `<div class="stage-head"><span class="badge">Stage ${c.stage + 1} of ${STAGES.length}</span>` +
    `<h3>${esc(map!)}</h3><span class="mode">${modeName(s)}</span>${hearts(c.lives)}</div>` +
    `<div class="story"><p>${esc(STAGE_TEXT[c.stage])}</p></div>` +
    `<p class="goal"><b>The challenge</b> ${esc(goalOf(s))}</p>` +
    `<p class="note">A defeat costs one life and replays this stage. Quitting a match counts as a defeat.</p>` +
    `<div class="actions"><button type="button" class="primary" data-go>Fight</button></div>`;
  root.querySelector('[data-go]')!.addEventListener('click', fight);
};

/** The four stages and the dictator's locked door, the lives, and Continue or Abandon (asked twice). */
export const progressScreen = (
  root: HTMLElement,
  c: Campaign,
  next: () => void,
  abandon: () => void,
) => {
  const rows = STAGES.map((s, i) => {
    const t = tally(c, i);
    const state = i < c.stage ? 'won' : i == c.stage ? 'now' : 'todo';
    return (
      `<li class="${state}"><b>${i + 1}</b><span><strong>${esc(MAPS[s.map].name!)}</strong>` +
      `<small>${modeName(s)}</small></span>` +
      `<em>${state == 'won' ? 'Won' : state == 'now' ? 'Next' : 'Locked'}</em>` +
      `<span class="tally">${t.won} won · ${t.played} ${t.played == 1 ? 'attempt' : 'attempts'}</span></li>`
    );
  }).join('');
  root.innerHTML =
    `<div class="who">${hearts(c.lives)}<span>${TRAITS[c.role].name} · ${LEVELS[c.skill]} bots</span></div>` +
    `<ol class="stages">${rows}<li class="boss"><b>★</b><span><strong>The dictator</strong><small>Final battle</small></span><em>Locked</em><span class="tally">To come</span></li></ol>` +
    `<div class="actions"><button type="button" class="primary" data-go>Continue</button>` +
    `<button type="button" data-abandon>Abandon…</button></div>` +
    `<div class="confirm" hidden role="alertdialog" aria-label="Abandon the campaign"><p>Abandon this campaign? Your progress, your class and your lives are lost.</p>` +
    `<button type="button" class="danger" data-yes>Yes, abandon</button><button type="button" data-no>Keep playing</button></div>`;
  const ask = root.querySelector<HTMLElement>('.confirm')!;
  root.querySelector('[data-go]')!.addEventListener('click', next);
  root.querySelector('[data-abandon]')!.addEventListener('click', () => (ask.hidden = false));
  root.querySelector('[data-no]')!.addEventListener('click', () => (ask.hidden = true));
  root.querySelector('[data-yes]')!.addEventListener('click', abandon);
};

/** No life left: the campaign is gone, a new one starts at Highline. */
export const overScreen = (root: HTMLElement, c: Campaign, again: () => void) => {
  const won = c.results.filter(r => r.won).length;
  root.innerHTML =
    frame('game-over') +
    `<div class="story"><p>The crowd roars as you fall. The Dictator does not even look up: another fighter, another night.</p>` +
    `<p>${won} ${won == 1 ? 'match' : 'matches'} won in ${c.results.length}. The tournament starts over from Highline, and you pick your fighter again.</p></div>` +
    `<div class="actions"><button type="button" class="primary" data-go>Start a new campaign</button></div>`;
  root.querySelector('[data-go]')!.addEventListener('click', again);
};

/** Every stage won: the Dictator is to come. */
export const wonScreen = (root: HTMLElement, c: Campaign, again: () => void) => {
  root.innerHTML =
    frame('the-dictator') +
    `<div class="who">${hearts(c.lives)}<span>${TRAITS[c.role].name} · ${LEVELS[c.skill]} bots</span></div>` +
    `<div class="story">${WON_TEXT.map(p => `<p>${esc(p)}</p>`).join('')}</div>` +
    `<div class="actions"><button type="button" class="primary" data-go>Start a new campaign</button></div>`;
  root.querySelector('[data-go]')!.addEventListener('click', again);
};
