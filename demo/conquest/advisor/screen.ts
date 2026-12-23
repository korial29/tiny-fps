// The advisor on a briefing (the user, 2026-12-21): his portrait in the band, beside the words he
// says, and his picture full screen before the briefing at a big moment (moment.ts).
import { decode } from '../../art';
import { FACTION_COLOURS } from '../../../src/client/conquest/data';
import { showPicture } from '../cinema/picture';
import type { Stage } from '../cinema/stage';
import { esc } from '../frame';
import { briefed } from '../narrator/briefed';
import type { Narrator } from '../narrator/narrator';
import type { Reading } from '../narrator/reading';
import { loadStory } from '../story/load';
import { ADVISORS, PORTRAIT } from './data';
import './advisor.css';

/** Puts the portrait of `role`'s advisor beside the band's words; the frame shows empty until its picture is in. */
export const showPortrait = (stage: Stage, role: number) => {
  const { art, name, at } = ADVISORS[role];
  const figure = document.createElement('figure');
  figure.className = 'advisor';
  figure.style.setProperty('--faction', FACTION_COLOURS[role].main);
  figure.innerHTML = `<canvas width="${PORTRAIT}" height="${PORTRAIT}" aria-hidden="true"></canvas><figcaption>${esc(name)}</figcaption>`;
  stage.root.querySelector('.cine-band')!.prepend(figure);
  // Without the picture (a failed load) the briefing reads as well: no more than an empty frame.
  void loadStory(art)
    .then(({ pick, STORY_KEYS, size: [w, h] }) => {
      const g = figure.querySelector('canvas')!.getContext('2d');
      if (g && pick) {
        const img = g.createImageData(w, h);
        img.data.set(decode(pick, STORY_KEYS));
        g.putImageData(img, -at[0], -at[1]);
      }
    })
    .catch(() => {});
};

/** The advisor full screen, saying `lines` (the narrator reads `ids`); a press more and `then` lays out the briefing, told whether he is still speaking: his voice then goes on there (the user, 2026-12-23: the first words of a briefing are always heard). */
export const advisorFirst = (
  stage: Stage,
  narrator: Narrator,
  role: number,
  ids: readonly Reading[],
  lines: readonly string[],
  then: (speaking: boolean) => void,
) => {
  const { art, name, label } = ADVISORS[role];
  const stop = showPicture(stage.frame, label, () => loadStory(art), art);
  stage.own(stop);
  stage.head.innerHTML = `<div class="stage-head"><h3>${esc(name)}</h3></div>`;
  briefed(stage, narrator, ids, lines);
  const go = () => {
    stop();
    stage.frame.replaceChildren();
    then(narrator.speaking());
  };
  stage.actions.innerHTML = `<button type="button" class="primary" data-on>The briefing →</button>`;
  stage.next = go;
  stage.actions.querySelector('[data-on]')!.addEventListener('click', go);
};
