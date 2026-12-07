import { clamp } from '../../shared/maths/clamp';
import { HIDE_LIGHT } from '../hunter/constants';
import { FINGERS, FINGERS_FADE, HAND_HIDE, MIDDLE_H, MIDDLE_Y, WRIST_FADE } from './data/hide';

// The names importers take from here.
export { HAND_HIDE, HAND_SKIN, GRAIN_SCALE } from './data/hide';

/**
 * How the Hunter's hand's skin is coloured at a point of the hand's own space (x to the thumb, y
 * the back, z to the fingers), written into `into`: how far its plain tint goes to his body's light
 * hide (HIDE_LIGHT), then what the colour is multiplied by. A gradient: lighter down the middle of
 * the hand, back and palm, a little darker along its edges, fading out into the fingers and at the
 * wrist, which meets the arm in the plain tint. And a grain: the colour wanders from vertex to
 * vertex, in blotches and a finer speckle, as his body's pigment does (hunter/marine.ts). It is a
 * function of the place alone: the same on both hands, which mirror each other, and the same at
 * every build. Called once a vertex of a hand being built: plain numbers, nothing allocated.
 */
export const hideAt = (into: number[], x: number, y: number, z: number) => {
  const t0 = clamp(z / WRIST_FADE);
  const t1 = clamp((z - FINGERS) / FINGERS_FADE);
  const yk = (y - MIDDLE_Y) / MIDDLE_H;
  const hand = t0 * t0 * (3 - 2 * t0) * (1 - t1 * t1 * (3 - 2 * t1)) * Math.exp(-0.5 * yk * yk);
  const xk = x / HAND_HIDE.wide;
  const middle = Math.exp(-0.5 * xk * xk);
  into[0] = HAND_HIDE.light * hand * middle;
  into[1] =
    (1 - HAND_HIDE.edge * hand * (1 - middle)) *
    (1 +
      HAND_HIDE.grain[0] *
        Math.sin(913 * x + 517 * y + 1.7 * Math.sin(701 * z)) *
        Math.cos(811 * z - 433 * y + 0.9 * Math.sin(977 * x)) +
      HAND_HIDE.grain[1] * Math.sin(2311 * x - 1907 * z) * Math.cos(2099 * y + 1511 * z));
};
/** His body's light hide, which the middle of his hand goes to (hideAt()). */
export const HIDE_TO = HIDE_LIGHT;
