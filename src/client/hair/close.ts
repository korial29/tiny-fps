import { JOINT as J } from '../rig';
import { TOP } from '../skin/head';
import { bindOf } from '../skin/pose';
import { room } from '../verts';
import { mesh } from '../render/store';
import { clamp } from './maths';
import { scaleOf } from './constants';
import { SHELLS, layerAt, looseAt, ridgeAt } from './shells';
import { SHELL, cardsOf, make } from './strands';
import {
  CLOSE_IN,
  HEM_LEAST,
  MIDDLE,
  SWING,
  SWING_ROOT,
  TIP_CUT,
  TOP_IN,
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
    const { low, tip: cut = 1, crown = TOP_IN, under = UNDER_DARK } = SHELLS[style];
    const scale = scaleOf(style);
    const top = TOP - crown;
    // How far down to the hem; only a loose style's frays, a pulled one ends on the hairline.
    // Not a lock's (its vertices come after the shell's): it hangs past the hem, whole.
    const hem = (x: number, y: number, z: number, i: number) => {
      if (i >= (SHELL.get(style) ?? 0) * 8) {
        return 0;
      }
      const a = Math.atan2(x, MIDDLE[2] - z);
      const free = looseAt(style, a);
      // Down to the tips the shell cuts, not its line: the zigzag stays.
      const tip = cut * TIP_CUT * ridgeAt(style, a, 1) ** 2;
      return free * clamp((top - y) / Math.max(top - low(a) + tip, HEM_LEAST));
    };
    const o = bindOf(0)[J.HEAD];
    const out = new Float32Array((m.length / 8 + c.length / 10) * 10);
    let at = 0;
    for (let i = 0; i < m.length; i += 8, at += 10) {
      out[at] = (m[i] * CLOSE_IN - o[0]) * scale;
      out[at + 1] = (MIDDLE[1] + (m[i + 1] - MIDDLE[1]) * CLOSE_IN - o[1]) * scale;
      out[at + 2] = (MIDDLE[2] + (m[i + 2] - MIDDLE[2]) * CLOSE_IN - o[2]) * scale;
      out[at + 3] = m[i + 3];
      out[at + 4] = m[i + 4];
      out[at + 5] = m[i + 5];
      out[at + 6] = m[i + 6] * under;
      out[at + 7] = m[i + 7] ** SWING_ROOT / SWING;
      out[at + 8] = layerAt(style, m[i + 1]);
      // Below -1: the underlayer, and how far down to its hem (the shader dissolves its edge).
      out[at + 9] = -1 - hem(m[i], m[i + 1], m[i + 2], i);
    }
    for (let i = 0; i < c.length; i += 10, at += 10) {
      out[at] = (c[i] - o[0]) * scale;
      out[at + 1] = (c[i + 1] - o[1]) * scale;
      out[at + 2] = (c[i + 2] - o[2]) * scale;
      out[at + 3] = c[i + 3];
      out[at + 4] = c[i + 4];
      out[at + 5] = c[i + 5];
      out[at + 6] = c[i + 6];
      out[at + 7] = c[i + 7];
      out[at + 8] = c[i + 8];
      out[at + 9] = c[i + 9];
    }
    close.set(style, (v = out));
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
