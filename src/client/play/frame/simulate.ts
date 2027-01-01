import { encodeInput } from '../../../shared/protocol/input';
import { STEPS } from '../../hud/loading';
import { MAX_STEPS, STEP } from '../constants';
import type { Match } from '../state';
import { overview } from './overview';

/** The fixed steps due since the last frame: each predicts the own player on the input and sends it. */
export const simulate = (s: Match, now: number) => {
  const {
    predictor,
    world,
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
  // The landing's first barges wait for his first input (room/assault.ts waits()): none under the loading bar, nor behind the menu
  // over the match he has yet to enter.
  if (
    world.def.assault &&
    (s.step < STEPS.length || (!s.played && (predictor.landing(now) ?? 0) <= 0))
  ) {
    s.acc = 0;
    return;
  }
  for (; s.ready && s.acc >= STEP; s.acc -= STEP) {
    const was = predictor.me(1);
    ctl.pilot = predictor.piloting();
    // The host plays him (overview.ts follow()): the look follows him, the keys pressed meanwhile are dropped.
    // In a cinematic, the caves' or the Jarl's, they do nothing but skip it (caves/scene.ts, boss/intro/).
    const taken = ctl.take();
    const keys = s.stage?.keys(taken, ctl) ?? s.intro?.keys(taken, ctl, s.match?.boss) ?? taken;
    const follow = overview.follow?.() ?? false;
    predictor.follow(follow);
    const input = predictor.step({ keys, yaw: ctl.yaw, pitch: ctl.pitch }, now, s.displayed);
    const next = predictor.me(1);
    if (follow && next) {
      [ctl.yaw, ctl.pitch] = [next.yaw, next.pitch];
    }
    combat.step(was, next, keys);
    ctl.track(was, next);
    if (s.open && !follow) {
      ws.send(encodeInput(input));
    }
  }
};
