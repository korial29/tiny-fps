import {
  ACID,
  CHIT,
  CHIT_HI,
  CHIT_MID,
  CHIT_SPEC,
  DEAD,
  EXPR,
  FH,
  FW,
  GLOW,
  GOLD,
  GREY,
  LINE,
  MORE,
  MOUTH,
  RIM,
  TEETH,
} from './constants';
import { lit, RAMPS, tone } from './light';
import { BEAST_DOME_H, BEAST_DOME_TO, BEAST_DOME_Y, BEAST_W, MID, SNOUT, SNOUT_LEN } from './data';

/**
 * The xenomorph's head in the frame `n`, the frames as the runner's: its long skull seen from the
 * front, a dome of black chitin with a sheen down its crest (gold in the GLOW frame), narrowing to
 * the jaw; no eyes (the user, 2026-11-24); its jaws, closed on their fangs, open in a hiss (an
 * ouch, the shout), bared (a grin), wide (a rage). Its wounds are acid: a splash, a crack in the
 * dome, acid from the mouth, more cracks. Dead, grey, the jaw slack. Turned toward a hit, the
 * features move 2 pixels that way.
 */
export const beast = (n: number): Uint8Array => {
  const p = new Uint8Array(FW * FH);
  const dead = n == DEAD;
  const more = n >= MORE;
  const level = dead ? 4 : n == GLOW ? 0 : more ? Math.floor((n - MORE) / 3) : Math.floor(n / 8);
  const e = more ? 8 + ((n - MORE) % 3) : n >= 40 ? -1 : n % 8;
  const put = (x: number, y: number, c: number) => {
    if (x >= 0 && x < FW && y >= 0 && y < FH) {
      p[y * FW + x] = c;
    }
  };
  const box = (x: number, y: number, w: number, h: number, c: number) => {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        put(x + i, y + j, c);
      }
    }
  };
  const t = e == EXPR.TURN_L ? -2 : e == EXPR.TURN_R ? 2 : 0;
  const [body, hi] = dead ? [GREY, GREY] : [CHIT, n == GLOW ? GOLD : CHIT_HI];
  // The half width of the head at row y: a dome down to row 12, then the jaw narrowing to a snout.
  const half = (y: number) =>
    y <= BEAST_DOME_TO
      ? BEAST_W * Math.sqrt(Math.max(0, 1 - ((y - BEAST_DOME_Y) / BEAST_DOME_H) ** 2))
      : BEAST_W - (SNOUT * (y - BEAST_DOME_TO)) / SNOUT_LEN;
  for (let y = 1; y < FH - 1; y++) {
    const w = half(y);
    for (let x = 0; x < FW; x++) {
      const d = Math.abs(x - MID);
      if (d < w) {
        // Wet black chitin under the key light: dark, a soft gloss on the dome's lit flank.
        const l = lit((x - MID - t / 2) / (w + 0.5), (y - BEAST_DOME_Y) / 16);
        put(
          x,
          y,
          d > w - 1 || y == FH - 2 ? LINE : dead ? tone(RAMPS[1], l) : l > 0.8 ? CHIT_MID : body,
        );
      }
    }
  }
  // The crest's sheen, its hard spot of the key light, and a rim of light down its left side.
  box(11, 2, 2, 8, hi);
  box(10, 4, 1, 4, hi);
  if (!dead && n != GLOW) {
    put(11, 3, CHIT_SPEC);
    put(11, 4, CHIT_SPEC);
    put(10, 5, CHIT_SPEC);
  }
  for (let y = 6; y < 16; y++) {
    put(Math.ceil(MID - half(y)) + 1, y, hi);
  }
  // The rim light from behind on the right, down the dome and the jaw.
  if (!dead) {
    for (let y = 3; y < 22; y++) {
      put(Math.floor(MID + half(y)) - 1, y, y < 14 ? RIM : CHIT_MID);
    }
  }
  // The ribs under the dome's skin, a catch of light on each on the lit flank (the user,
  // 2026-12-19: details pushed).
  if (!dead) {
    for (let y = 7; y < 15; y += 2) {
      const x0 = Math.ceil(MID - half(y)) + 2;
      put(x0, y, CHIT_MID);
      put(x0 + 1, y, LINE);
      put(x0 + 2, y + 1, LINE);
    }
  }
  // Its far cheek in shadow, turned.
  if (t && !dead) {
    for (let y = 12; y < 24; y++) {
      put(t > 0 ? 4 : 19, y, LINE);
    }
  }
  const wide = e == EXPR.OUCH || e == EXPR.SHOUT;
  // The jaws: shut on their fangs, or open.
  const m = 8 + t;
  const open = dead || wide || e == EXPR.RAGE;
  if (open) {
    const h = e == EXPR.SHOUT || e == EXPR.RAGE ? 5 : 4;
    box(m, 20, 8, h, LINE);
    box(m + 1, 21, 6, h - 2, MOUTH);
    for (let k = 0; k < 6; k += 2) {
      put(m + 1 + k, 21, TEETH);
      put(m + 2 + k, 19 + h - 1, TEETH);
    }
    // Wet: the lit fang's shine and a string of slaver between the jaws.
    if (!dead) {
      put(m + 1, 21, CHIT_SPEC);
      put(m + 4, 22, CHIT_SPEC);
      put(m + 4, 23, h > 4 ? CHIT_SPEC : MOUTH);
    }
  } else if (e == EXPR.GRIN || n == GLOW) {
    box(m, 21, 8, 2, TEETH);
    box(m, 23, 8, 1, LINE);
    for (let k = 1; k < 8; k += 2) {
      put(m + k, 22, LINE);
    }
    put(m + 1, 21, CHIT_SPEC);
  } else {
    box(m + 1, 22, 6, 1, LINE);
    for (let k = 1; k < 7; k += 2) {
      put(m + k, 21, TEETH);
    }
    put(m + 1, 21, dead ? TEETH : CHIT_SPEC);
    if (e == EXPR.EFFORT) {
      // A string of acid from the jaw.
      put(m + 6, 23, ACID);
      put(m + 6, 24, ACID);
    }
  }
  // The wounds, in acid.
  if (level >= 1) {
    box(5 + t, 17, 2, 1, ACID);
  }
  if (level >= 2) {
    put(15, 4, LINE);
    put(16, 5, LINE);
    put(16, 6, LINE);
    put(17, 7, ACID);
  }
  if (level >= 3) {
    put(m + 2, 24 + +open, ACID);
    put(m + 2, 25 + +open, ACID);
  }
  if (level >= 4) {
    put(7, 3, LINE);
    put(8, 4, LINE);
    put(7, 5, LINE);
    box(6, 6, 1, 3, ACID);
  }
  return p;
};
