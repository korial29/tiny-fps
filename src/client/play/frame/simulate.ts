import { encodeInput } from '../../../shared/protocol/input';
import { MAX_STEPS, STEP } from '../constants';
import type { Match } from '../state';

/** The fixed steps due since the last frame: each predicts the own player on the input and sends it. */
export const simulate = (s: Match, now: number) => {
  const {
    predictor,
    ctl,
    ws,
    parts: { combat },
  } = s;
  s.acc = Math.min(s.acc + (now - (s.last ?? now)) / 1000, MAX_STEPS * STEP);
  s.last = now;

  if (!s.ready) {
    const me = predictor.me(0);
    if (me) {
      // Inputs carry the yaw: start from the spawn's, or the first one would turn the player.
      [ctl.yaw, ctl.pitch, s.ready] = [me.yaw, me.pitch, true];
    }
    s.acc = 0;
  }
  for (; s.ready && s.acc >= STEP; s.acc -= STEP) {
    const was = predictor.me(1);
    ctl.pilot = predictor.piloting();
    const input = predictor.step(
      { keys: ctl.take(), yaw: ctl.yaw, pitch: ctl.pitch },
      now,
      s.displayed,
    );
    const next = predictor.me(1);
    combat.step(was, next);
    ctl.track(was, next);
    if (s.open) {
      ws.send(encodeInput(input));
    }
  }
};
