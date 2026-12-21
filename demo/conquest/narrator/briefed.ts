// A briefing read by the narrator: its words typed in step with her, her voice cut on the way out.
import type { Stage } from '../cinema/stage';
import type { Narrator } from './narrator';
import type { Reading } from './reading';

/**
 * Types `lines` in the band, the narrator reading `ids`, the first of them. Returns a wrapper for
 * the ways out: each cuts her at once, before the match's map is drawn or the page goes back.
 */
export const briefed = (
  stage: Stage,
  narrator: Narrator,
  ids: readonly Reading[],
  lines: readonly string[],
) => {
  stage.own(narrator.stop);
  stage.onHold = narrator.hold;
  narrator.load(...ids);
  narrator.read(...ids);
  stage.say(lines, narrator.pace);
  return (go: () => void) => () => {
    narrator.stop();
    go();
  };
};
