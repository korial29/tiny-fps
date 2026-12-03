import { JOINT as J } from '../rig';
import { HAIR_ROOT, HAIR_SPAN } from '../mesh';
import { TOP } from '../skin/head';
import { bindOf } from '../skin/pose';
import { room } from '../verts';
import { mesh } from '../store';
import { clamp } from './maths';
import { STYLE, HEAD_SCALE } from './constants';
import { LOCKS, SHELLS } from './shells';
import { SHELL, cardsOf, make } from './strands';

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
    const top = TOP - 0.012;
    // How far down to the hem; only a loose style's frays, a pulled one ends on the hairline.
    // Not a lock's (its vertices come after the shell's): it hangs past the hem, whole.
    const hem = (x: number, y: number, z: number, i: number) => {
      if (i >= (SHELL.get(style) ?? 0) * 8) {
        return 0;
      }
      const a = Math.atan2(x, 0.005 - z);
      const free = style == STYLE.BOB ? 1 : style == STYLE.UNDERCUT ? +(a > 0.3) : 0;
      // Down to the tips the shell cuts, not its line: the zigzag stays.
      const tip = 0.016 * Math.sin(a * LOCKS + 1.3 * Math.sin(3.2 + style)) ** 2;
      return free * clamp((top - y) / Math.max(top - low(a) + tip, 0.01));
    };
    const o = bindOf(0)[J.HEAD];
    const out: number[] = [];
    for (let i = 0; i < m.length; i += 8) {
      out.push(
        (m[i] * 0.985 - o[0]) * HEAD_SCALE,
        (1.7 + (m[i + 1] - 1.7) * 0.985 - o[1]) * HEAD_SCALE,
        (0.005 + (m[i + 2] - 0.005) * 0.985 - o[2]) * HEAD_SCALE,
        m[i + 3],
        m[i + 4],
        m[i + 5],
        m[i + 6] * 0.6,
        m[i + 7] ** 1.5 / 0.6,
        HAIR_ROOT - HAIR_SPAN * clamp((TOP - m[i + 1]) / 0.3),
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
