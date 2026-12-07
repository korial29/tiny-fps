import {
  BLOOD,
  BRUISE,
  BROW,
  DEAD,
  EXPR,
  FH,
  FRAMES,
  FW,
  GLOW,
  GOLD,
  GREY,
  HAIR,
  LED,
  LIGHT,
  LIP,
  LOOK,
  LINE,
  MORE,
  MOUTH,
  PUPIL,
  SCALP,
  SET,
  SHADE,
  SHEEN,
  SKIN,
  TEETH,
  WHITE,
} from './constants';
import { beast } from './beast';
import { hunter } from './hunter';
import { HEAD_DOWN, HEAD_RX, HEAD_UP, HEAD_Y, JAW_FROM, JAW_NARROW, MID, OUTLINE } from './data';

const sprites: Uint8Array[] = [];

/**
 * Frame `n`'s pixels, FW by FH palette indices, row by row; built once. `fem` (LOOK.WOMAN) is the
 * woman's face: the same frames, a bob over the scalp and down the cheeks, a narrower jaw, lashes,
 * lips; LOOK.XENO the xenomorph's head (beast()).
 */
export const sprite = (n: number, fem = 0): Uint8Array => {
  const key = n + FRAMES * fem;
  if (sprites[key]) {
    return sprites[key];
  }
  if (fem == LOOK.XENO) {
    return (sprites[key] = beast(n));
  }
  if (fem == LOOK.HUNTER) {
    return (sprites[key] = hunter(n));
  }
  const p = new Uint8Array(FW * FH);
  const dead = n == DEAD;
  const more = n >= MORE;
  const level = dead ? 4 : n == GLOW ? 0 : more ? Math.floor((n - MORE) / 3) : Math.floor(n / 8);
  const e = more ? 8 + ((n - MORE) % 3) : n >= 40 ? -1 : n % 8;
  const hard = e == EXPR.EFFORT || e == EXPR.SHOUT;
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
  // Turned toward a hit, the features move 2 pixels that way and the far cheek darkens.
  const t = e == EXPR.TURN_L ? -2 : e == EXPR.TURN_R ? 2 : 0;
  const skin = dead ? GREY : SKIN;
  // The head: an egg, the scalp shaved dark on top, an outline round it, the ears.
  for (let y = 1; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      // Her jaw narrows to the chin.
      const [u, v] = [
        ((x - MID) / HEAD_RX) * (1 + JAW_NARROW * fem * Math.max(y - JAW_FROM, 0)),
        (y - HEAD_Y) / (y < HEAD_Y ? HEAD_UP : HEAD_DOWN),
      ];
      const r = u * u + v * v;
      if (r < 1) {
        const top = fem ? y < 9 - Math.abs(u) * 1.5 - (x > 12 ? 1 : 0) : y < 8 - Math.abs(u) * 2;
        const hair = fem ? (y == 3 && x > 6 && x < 13 ? SHEEN : HAIR) : SCALP;
        put(x, y, r > OUTLINE ? LINE : top ? (dead && !fem ? GREY : hair) : skin);
      }
    }
  }
  for (const s of [-1, 1]) {
    const x = s < 0 ? 1 : 21;
    if (fem) {
      // Her bob: from the top of the head down each cheek to the jaw, over the ears and the
      // head's own outline, a dark edge outside and under it.
      for (let y = 3; y < 21; y++) {
        const edge = Array.from({ length: 12 }, (_, k) => (s < 0 ? k : FW - 1 - k)).find(
          k => p[y * FW + k],
        )!;
        const out = Math.min(Math.max(edge - s * (y < 8 ? 1 : 2), 0), FW - 1);
        for (let k = out; k != edge + s * (y < 19 ? 2 : 1); k += s) {
          put(k, y, y == 20 || k == out ? LINE : HAIR);
        }
      }
      continue;
    }
    box(x, 13, 2, 5, skin);
    box(s < 0 ? 0 : 23, 14, 1, 3, LINE);
  }
  if (!dead) {
    box(t > 0 ? 3 : 17, 16, 3, 7, SHADE);
    box(4, 9, 3, 1, LIGHT);
  }
  // The earpiece on the right ear, a light on it, and its boom toward the mouth.
  box(20, 13, 3, 5, SET);
  put(21, 14, n == GLOW ? GOLD : dead ? SET : LED);
  for (let i = 0; i < 4; i++) {
    put(19 - i, 18 + (i >> 1), SET);
  }
  const [lx, rx] = [6 + t, 14 + t];
  const look =
    e == EXPR.LEFT || e == EXPR.TURN_L ? -1 : e == EXPR.RIGHT || e == EXPR.TURN_R ? 1 : 0;
  // The eyes: open, wide, narrowed, crossed out dead or glowing; the left one swells at level 3.
  for (const [i, x] of [lx, rx].entries()) {
    const wide = e == EXPR.OUCH;
    const narrow = e == EXPR.GRIN || e == EXPR.RAGE || e >= EXPR.EFFORT || (i == 0 && level >= 3);
    if (dead) {
      put(x, 12, PUPIL);
      put(x + 3, 12, PUPIL);
      box(x + 1, 13, 2, 1, PUPIL);
      put(x, 14, PUPIL);
      put(x + 3, 14, PUPIL);
      continue;
    }
    // Her eyes are larger (the user, 2026-11-12): a row taller, open.
    const [top, h] = wide ? [12, 3] : narrow ? [14, 1] : fem ? [12, 3] : [13, 2];
    const tall = fem && !wide && !narrow;
    box(x, top, 4, h, n == GLOW ? GOLD : WHITE);
    box(x, top - 1, 4, 1, LINE);
    // Her lashes: the lid's line goes on past the outer corner, up.
    if (fem) {
      put(i ? x + 4 : x - 1, top - 1, LINE);
      put(i ? x + 5 : x - 2, top - 2, LINE);
      put(i ? x + 5 : x - 2, top - 3, LINE);
      put(i ? x + 4 : x - 1, top + h - 1, LINE);
    }
    if (n != GLOW) {
      box(x + 1 + look, wide ? 13 : top + +tall, wide ? 1 : 2, wide ? 1 : h - +tall, PUPIL);
    }
    // The brows: flat, raised, or down in a V.
    const lift = wide ? -2 : tall ? -1 : 0;
    for (let k = 0; k < 4; k++) {
      const v =
        e == EXPR.RAGE || e == EXPR.TURN_L || e == EXPR.TURN_R || hard
          ? (i ? 3 - k : k) >> 1
          : e == EXPR.GRIN
            ? (i ? k : 3 - k) >> 2
            : 0;
      put(x + k, 10 + lift + v + (narrow && e != EXPR.RAGE && !hard ? 1 : 0), BROW);
    }
  }
  // The nose.
  box(11 + t, 15, 2, 3, SHADE);
  put(13 + t, 18, SHADE);
  // The mouth.
  const m = 9 + t;
  if (dead || e == EXPR.OUCH) {
    box(m + 1, 20, 4, 4, LINE);
    box(m + 2, 21, 2, dead ? 3 : 2, MOUTH);
  } else if (e == EXPR.GRIN || n == GLOW) {
    box(m - 1, 21, 8, 1, TEETH);
    box(m - 1, 22, 8, 1, LINE);
    put(m - 2, 20, LINE);
    put(m + 7, 20, LINE);
  } else if (e == EXPR.RAGE) {
    box(m - 1, 20, 8, 3, LINE);
    box(m, 21, 6, 1, TEETH);
    put(m + 2, 21, LINE);
    put(m + 4, 21, LINE);
  } else if (e == EXPR.SHOUT) {
    // Wide open, the upper teeth showing.
    box(m, 19, 6, 5, LINE);
    box(m + 1, 20, 4, 3, MOUTH);
    box(m + 1, 20, 4, 1, TEETH);
  } else if (e == EXPR.EFFORT) {
    // Out of breath: the mouth open a little, a drop of sweat on the temple.
    box(m + 1, 20, 4, 3, LINE);
    box(m + 2, 21, 2, 1, MOUTH);
    put(4, 11, LIGHT);
    put(4, 12, WHITE);
  } else if (e == EXPR.FOCUS) {
    // Set: a short, tight line.
    box(m + 1, 21, 4, 1, LINE);
    box(m + 1, 22, 4, fem, LIP);
  } else if (e == EXPR.TURN_L || e == EXPR.TURN_R) {
    // A grimace, lower on the side of the hit.
    for (let k = 0; k < 6; k++) {
      put(m + k, 21 + (t > 0 ? k >> 2 : (5 - k) >> 2), LINE);
    }
  } else {
    box(m, 21, 6, 1, LINE);
    // Her lips: the upper one's bow over the line, the fuller lower one under it.
    box(m + 1, 20, 4, fem, LIP);
    box(m + 1, 22, 4, fem, LIP);
  }
  // The wounds, worse with each level: a bruise, a cut on the brow, a bleeding nose and a swollen
  // eye, blood down the forehead and from the mouth.
  if (level >= 1) {
    box(lx, 16, 2, 1, BRUISE);
  }
  if (level >= 2) {
    put(rx + 3, 9, BLOOD);
    put(rx + 3, 10, BLOOD);
    put(rx + 4, 11, BLOOD);
  }
  if (level >= 3) {
    put(12 + t, 19, BLOOD);
    put(12 + t, 20, BLOOD);
    box(lx, 17, 3, 1, BRUISE);
  }
  if (level >= 4) {
    box(6, 4, 1, 6, BLOOD);
    put(7, 7, BLOOD);
    put(m + 6, 23, BLOOD);
    put(m + 6, 24, BLOOD);
  }
  return (sprites[key] = p);
};
