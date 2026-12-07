import { JOINT as J } from '../rig';
import { HAIR_ROOT, HAIR_SPAN } from '../mesh';
import { TOP } from '../skin/head';
import { bindOf } from '../skin/pose';
import { room } from '../verts';
import { mesh } from '../render/store';
import { clamp } from './maths';
import { STYLE, HEAD_SCALE } from './constants';
import { LOCKS, SHELLS } from './shells';
import { SHELL, cardsOf, make } from './strands';
import {
  CLOSE_IN,
  HEM_LEAST,
  MIDDLE,
  RIDGE_RUN,
  RIDGE_WAVE,
  STRAND_SPAN,
  SWING,
  SWING_ROOT,
  TIP_CUT,
  TOP_IN,
  UNDERCUT_SIDE,
  UNDER_DARK,
} from './data';

/** The close hair of each style (closeOf()). */
const close = new Map<number, Float32Array>();
/**
 * The hair of `style` seen close, at rest in the head's frame, in the store's vertex format with,
 * in place of a colour, how light, how free (swayOf()), the layer and how far along (a card's
 * root 0 to tip 1; below -1 the underlayer, -1 - how far down to its hem): first the shell,
 * drawn in a little and dark, the cards' underlayer (it fills what they leave, a phase of -1: it
 * only swings), then the cards (makeCards()). The store keeps it (hair()), and so does the CPU.
 */
export const closeOf = (style: number) => {
  let v = close.get(style);
  if (!v) {
    const [m, c] = [make(style, true, true), cardsOf(style)];
    const { low } = SHELLS[style];
    const top = TOP - TOP_IN;
    // How far down to the hem; only a loose style's frays, a pulled one ends on the hairline.
    // Not a lock's (its vertices come after the shell's): it hangs past the hem, whole.
    const hem = (x: number, y: number, z: number, i: number) => {
      if (i >= (SHELL.get(style) ?? 0) * 8) {
        return 0;
      }
      const a = Math.atan2(x, MIDDLE[2] - z);
      const free = style == STYLE.BOB ? 1 : style == STYLE.UNDERCUT ? +(a > UNDERCUT_SIDE) : 0;
      // Down to the tips the shell cuts, not its line: the zigzag stays.
      const tip = TIP_CUT * Math.sin(a * LOCKS + RIDGE_WAVE * Math.sin(RIDGE_RUN + style)) ** 2;
      return free * clamp((top - y) / Math.max(top - low(a) + tip, HEM_LEAST));
    };
    const o = bindOf(0)[J.HEAD];
    const out: number[] = [];
    for (let i = 0; i < m.length; i += 8) {
      out.push(
        (m[i] * CLOSE_IN - o[0]) * HEAD_SCALE,
        (MIDDLE[1] + (m[i + 1] - MIDDLE[1]) * CLOSE_IN - o[1]) * HEAD_SCALE,
        (MIDDLE[2] + (m[i + 2] - MIDDLE[2]) * CLOSE_IN - o[2]) * HEAD_SCALE,
        m[i + 3],
        m[i + 4],
        m[i + 5],
        m[i + 6] * UNDER_DARK,
        m[i + 7] ** SWING_ROOT / SWING,
        HAIR_ROOT - HAIR_SPAN * clamp((TOP - m[i + 1]) / STRAND_SPAN),
        // Below -1: the underlayer, and how far down to its hem (the shader dissolves its edge).
        -1 - hem(m[i], m[i + 1], m[i + 2], i),
      );
    }
    for (let i = 0; i < c.length; i += 10) {
      out.push(
        (c[i] - o[0]) * HEAD_SCALE,
        (c[i + 1] - o[1]) * HEAD_SCALE,
        (c[i + 2] - o[2]) * HEAD_SCALE,
        c[i + 3],
        c[i + 4],
        c[i + 5],
        c[i + 6],
        c[i + 7],
        c[i + 8],
        c[i + 9],
      );
    }
    close.set(style, (v = new Float32Array(out)));
  }
  return v;
};

/**
 * The close hair of `style` in the store (closeOf()). Built for every style when the map loads
 * (createRenderer()): a style takes 50 to 110 ms, a freeze the first time she came near.
 */
export const closeMesh = (style: number) =>
  mesh(`hair ${style}`, o => {
    const c = closeOf(style);
    const d = room(o, c.length);
    for (let i = 0; i < c.length; i++) {
      d[o.length + i] = c[i];
    }
    o.length += c.length;
  });
