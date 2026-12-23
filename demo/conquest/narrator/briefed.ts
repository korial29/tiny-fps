// A briefing, or the story's opening, read aloud: its words typed in step with the voice, cut on the way out.
import type { Stage } from '../cinema/stage';
import type { Narrator } from './narrator';
import type { Reading } from './reading';

/**
 * Types `lines` in the band, `ids` read aloud, the first of them; without `ids`, the reading under
 * way goes on, its words the first of `lines`. Returns a wrapper for
 * the ways out: each cuts the voice at once, before the match's map is drawn or the page goes back.
 */
export const briefed = (
  stage: Stage,
  narrator: Narrator,
  ids: readonly Reading[] | undefined,
  lines: readonly string[],
) => {
  stage.own(narrator.stop);
  stage.onHold = narrator.hold;
  if (ids) {
    narrator.load(...ids);
    narrator.read(...ids);
  }
  stage.say(lines, narrator.pace);
  return (go: () => void) => () => {
    narrator.stop();
    go();
  };
};
