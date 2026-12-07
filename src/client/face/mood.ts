import { DEAD, EXPR, GLOW, frame } from './constants';
import { AHEAD, GLANCE, GLANCE_MORE, GRIN_HOLD, HIT_HOLD } from './data';

/** What the face reacts to, each frame. */
export interface Feel {
  hp: number;
  max: number;
  down: boolean;
  /** Carrying the enemy flag. */
  flag: boolean;
  /** Health lost since the last frame, and where the hit came from: radians to the right of the view (undefined unknown). */
  lost: number;
  from?: number;
  /** A weapon taken that was not carried. */
  got: boolean;
  /** Seconds the trigger has been held, firing. */
  firing: number;
  /** What the runners' faces answer to as well (Mood in expression.ts): a sprint or a climb, aiming, a cut or a dash, a capture or a foe put down. */
  effort?: boolean;
  focus?: boolean;
  shout?: boolean;
  grin?: boolean;
}

/**
 * The face's mind (after DOOM's, not its code): the frame for this moment. A hit turns the face
 * toward its side, or grimaces straight on when it comes from ahead or from nowhere; a heavy hit (2
 * health or more) is an ouch; a new weapon a grin; the trigger held for 2 s a rage; and otherwise it
 * glances left and right every half second or so. Each reaction holds a second. As the runners'
 * faces do, it shouts in a cut or a dash, grins at a capture or a foe put down, is set while aiming
 * and strains in a sprint or a climb.
 */
export const mood = (rand = Math.random) => {
  let [hold, held, glance, eyes] = [0, EXPR.AHEAD, 0, EXPR.AHEAD];
  return (dt: number, f: Feel): number => {
    if (f.down) {
      hold = 0;
      return DEAD;
    }
    const level = Math.min(4, Math.max(0, Math.ceil(((f.max - f.hp) * 5) / f.max)));
    hold -= dt;
    if (f.lost > 0) {
      const side = f.from ?? 0;
      held =
        f.lost >= 2
          ? EXPR.OUCH
          : f.from === undefined || Math.abs(side) < AHEAD
            ? EXPR.RAGE
            : side < 0
              ? EXPR.TURN_L
              : EXPR.TURN_R;
      hold = HIT_HOLD;
    } else if (f.got || f.grin) {
      [held, hold] = [EXPR.GRIN, GRIN_HOLD];
    }
    if (hold > 0) {
      return level * 8 + held;
    }
    if (f.shout) {
      return frame(level, EXPR.SHOUT);
    }
    if (f.firing > 2) {
      return level * 8 + EXPR.RAGE;
    }
    if (f.focus) {
      return frame(level, EXPR.FOCUS);
    }
    if (f.flag) {
      return GLOW;
    }
    if (f.effort) {
      return frame(level, EXPR.EFFORT);
    }
    if ((glance -= dt) <= 0) {
      glance = GLANCE + rand() * GLANCE_MORE;
      eyes = [EXPR.AHEAD, EXPR.LEFT, EXPR.RIGHT][Math.floor(rand() * 3)];
    }
    return level * 8 + eyes;
  };
};
