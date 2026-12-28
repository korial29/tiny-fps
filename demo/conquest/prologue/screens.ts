// The prologue (the user, 2026-12-28), round the arena's picture (start.ts introScreen()): the
// faction at home on its last evening, the Dictator's game, the arena, then the mentor's welcome.
// The narrator reads the first three, the mentor his own words (the user, 2026-12-28).
import { ADVISORS } from '../advisor/data';
import { showPicture } from '../cinema/picture';
import type { Stage } from '../cinema/stage';
import { briefed } from '../narrator/briefed';
import type { Narrator } from '../narrator/narrator';
import type { Reading } from '../narrator/reading';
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
  /** The recording of `lines`. */
  read: Reading;
  /** The next screen's recording, to fetch while this one shows; the map asks for its own. */
  then?: Reading;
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
        read: `home-${key}`,
        then: `game-${key}`,
        ahead: ['dictator-game', `intro-${key}`],
        go: 'Follow the light →',
      };
    case 'game':
      return {
        art: 'dictator-game',
        label: GAME_LABEL,
        lines: gameText(role),
        read: `game-${key}`,
        then: `intro-${key}`,
        ahead: [`intro-${key}`, `welcome-${key}`],
        go: 'Enter the arena →',
      };
    case 'welcome':
      return {
        art: `welcome-${key}`,
        label: WELCOME_LABELS[role],
        lines: WELCOME_TEXT[role],
        read: `welcome-${key}`,
        ahead: [ADVISORS[role].art],
        go: 'To the map →',
      };
  }
};

/** Shows a chapter; `skip`, when given, leaves the story for the escape (docs/ESCAPE.md), or the map once it is won. */
export const chapterScreen = (
  stage: Stage,
  chapter: Chapter,
  role: number,
  narrator: Narrator,
  onward: () => void,
  skip?: () => void,
) => {
  const { art, label, lines, read, then, ahead, go } = pageOf(chapter, role);
  stage.own(showPicture(stage.frame, label, () => loadStory(art), art));
  const cut = briefed(stage, narrator, [read], lines);
  if (then) {
    narrator.load(then);
  }
  prefetchStory(...ahead);
  stage.actions.innerHTML =
    `<button type="button" class="primary" data-go>${go}</button>` +
    (skip ? '<button type="button" data-skip>Skip the story</button>' : '');
  const next = cut(onward);
  stage.next = next;
  stage.actions.querySelector('[data-go]')!.addEventListener('click', next);
  if (skip) {
    stage.actions.querySelector('[data-skip]')!.addEventListener('click', cut(skip));
  }
};
