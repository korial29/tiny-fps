// The palace's briefing (the user, 2026-12-19): the conquest's last fight, over the palace's story
// picture with the advisor's line, and Fight (Retry after a defeat) or Quit to the title page.
import type { Conquest } from '../../../src/client/conquest/types';
import { briefed } from '../narrator/briefed';
import type { Narrator } from '../narrator/narrator';
import { showPicture } from '../cinema/picture';
import type { Stage } from '../cinema/stage';
import { esc } from '../frame';
import { PALACE_LABEL } from '../story';
import { loadStory } from '../story/load';
import { palaceBriefingOf } from './briefing';

export const palaceScreen = (
  stage: Stage,
  c: Conquest,
  on: { fight(): void; quit(): void },
  narrator: Narrator,
) => {
  const b = palaceBriefingOf(c);
  // No briefing scene of its own: the palace opening's picture (the-palace).
  stage.own(showPicture(stage.frame, PALACE_LABEL, () => loadStory('the-palace'), 'palace'));
  stage.head.innerHTML =
    `<div class="stage-head"><span class="badge">${esc(b.headline)}</span><h3>The Dictator’s palace</h3>` +
    `<span class="mode">${esc(b.mode)}</span></div>` +
    `<dl class="facts"><div><dt>Region</dt><dd>${esc(b.region)}</dd></div><div><dt>Foe</dt><dd>${esc(b.foe)}</dd></div>` +
    `<div><dt>Bots</dt><dd>${esc(b.bots)}</dd></div></dl>`;
  const cut = briefed(stage, narrator, b.read, b.lines);
  const fight = cut(on.fight);
  stage.actions.innerHTML =
    `<button type="button" class="primary" data-go>${b.retry ? 'Retry' : 'Fight'}</button>` +
    `<button type="button" data-quit>Quit to title</button>`;
  stage.next = fight;
  stage.actions.querySelector('[data-go]')!.addEventListener('click', fight);
  stage.actions.querySelector('[data-quit]')!.addEventListener('click', cut(on.quit));
};
