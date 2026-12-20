// The squads' voices (2026-12-20): what a squad says when the commander selects it or gives it an
// order, in its faction's voice (src/client/voice/orders.ts, scripts/orders.py), played by the
// game (src/client/voice/orders-play.ts): over its radio, at its voices' level (the user,
// 2026-12-20, "aligne sur le son de la musique"), through the player's volume and mute, one at a
// time with the announcer. A select of the same squad within RESELECT is silent.
import { sayOrder } from '../../src/client/voice/orders-play';
import type { Radio } from '../../src/client/voice/orders-play';
import type { OrderKind } from './voice-lines';
import { FACTION_OF_ROLE, SELECT, createPicker, RESELECT } from './voice-lines';

/** `game` gives the game once it is mounted (tinyFps()), undefined before: silent then. */
export const createVoices = (
  game: () => Radio | undefined,
  now: () => number = () => performance.now() / 1000,
) => {
  const picker = createPicker(Math.random);
  let selectedAt = -Infinity;
  let selectedSquad = -1;

  return {
    /** The squad `n` of class `role` says a line of `kind`; a select within RESELECT of its last is silent. */
    say(n: number, role: number, kind: OrderKind) {
      const faction = FACTION_OF_ROLE.get(role);
      if (faction === undefined) {
        return;
      }
      const t = now();
      if (kind == SELECT) {
        const again = n == selectedSquad && t - selectedAt < RESELECT;
        selectedSquad = n;
        selectedAt = t;
        if (again) {
          return;
        }
      }
      const to = game();
      if (to) {
        void sayOrder(to, faction, kind, count => picker.pick(faction, kind, count));
      }
    },
  };
};
