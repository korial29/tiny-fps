// What an infiltration (docs/INFILTRATION.md) keeps out of the match's sound, in the entry as the
// match's parts are made with it: no music, the pause menu's theme included, no announcer but his
// last line (the user, 2026-12-28), and no usual glory-kill sound over a silent kill (index.ts says when).
import { LINE } from '../../voice/clips';
import type { Vec3 } from '../../mesh';
import type { Audio } from '../audio';

/** The announcer's lines that stay: how the match ended. */
const LAST: number[] = [LINE.WIN, LINE.LOSS, LINE.DRAW];

export interface Veil {
  /** The sound as the match's parts have it. */
  audio: Audio;
  /** The match is over: its end has the menus' theme. */
  over: boolean;
  /** Whether a sound asked for now is left out. */
  shut?: (id: number, at?: Vec3) => boolean;
}

export const veiled = (audio: Audio): Veil => {
  /** The player has been in the game: before, the menus' theme is the page's. */
  let live = false;
  const v: Veil = {
    over: false,
    audio: Object.assign(Object.create(audio) as Audio, {
      play: (...[id, at, ...how]: Parameters<Audio['play']>) =>
        v.shut?.(id, at) ? undefined : audio.play(id, at, ...how),
      say: (id: number) => {
        if (LAST.includes(id)) {
          audio.say(id);
        }
      },
      menu: (on: boolean) => {
        live ||= !on;
        audio.menu(on && (!live || v.over));
      },
    }),
  };
  // The music's bus taken, and nothing played on it.
  audio.stage(() => {});
  return v;
};
