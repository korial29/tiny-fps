// The prologue (the user, 2026-12-28), round the arena's picture (start.ts introScreen()): the
// faction at home on its last evening, the Dictator's game, the arena, then the mentor's welcome.
import { FACTION_NAMES } from '../../../src/client/conquest/data';
import { ADVISORS } from '../advisor/data';
import { showPicture } from '../cinema/picture';
import type { Stage } from '../cinema/stage';
import { factionKey } from '../start';
import { loadStory, prefetchStory } from '../story/load';
import type { StoryName } from '../story/load';
import {
  GAME_LABEL,
  HOME_LABELS,
  HOME_TEXT,
  WELCOME_LABELS,
  WELCOME_TEXT,
  gameText,
} from './words';

/** The prologue's own screens, in order; the arena's (the view `intro`) comes before the welcome. */
export type Chapter = 'home' | 'game' | 'welcome';

interface Page {
  art: StoryName;
  label: string;
  lines: readonly string[];
  /** The pictures to fetch while it shows. */
  ahead: readonly StoryName[];
  /** The way on's words. */
  go: string;
}

/** What `chapter` shows the faction of class `role`. */
export const pageOf = (chapter: Chapter, role: number): Page => {
  const key = factionKey(role);
  switch (chapter) {
    case 'home':
      return {
        art: `home-${key}`,
        label: HOME_LABELS[role],
        lines: HOME_TEXT[role],
        ahead: ['dictator-game', `intro-${key}`],
        go: 'Follow the light →',
      };
    case 'game':
      return {
        art: 'dictator-game',
        label: GAME_LABEL,
        lines: gameText(role),
        ahead: [`intro-${key}`, `welcome-${key}`],
        go: 'Enter the arena →',
      };
    case 'welcome':
      return {
        art: `welcome-${key}`,
        label: WELCOME_LABELS[role],
        lines: WELCOME_TEXT[role],
        ahead: [ADVISORS[role].art],
        go: 'To the map →',
      };
  }
};

/** Shows a chapter; `skip`, when given, leaves the story for the map. */
export const chapterScreen = (
  stage: Stage,
  chapter: Chapter,
  role: number,
  onward: () => void,
  skip?: () => void,
) => {
  const { art, label, lines, ahead, go } = pageOf(chapter, role);
  stage.own(showPicture(stage.frame, label, () => loadStory(art), art));
  if (chapter == 'welcome') {
    stage.head.innerHTML = `<div class="stage-head"><h3>Mentor of the ${FACTION_NAMES[role]}</h3></div>`;
  }
  stage.say(lines);
  prefetchStory(...ahead);
  stage.actions.innerHTML =
    `<button type="button" class="primary" data-go>${go}</button>` +
    (skip ? '<button type="button" data-skip>Skip the story</button>' : '');
  stage.next = onward;
  stage.actions.querySelector('[data-go]')!.addEventListener('click', onward);
  if (skip) {
    stage.actions.querySelector('[data-skip]')!.addEventListener('click', skip);
  }
};
