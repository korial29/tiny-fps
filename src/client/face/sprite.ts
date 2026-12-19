import {
  BLOOD,
  BLOOD_D,
  BLOOD_HI,
  BRUISE,
  BRUISE_L,
  BROW,
  DEAD,
  EXPR,
  FH,
  FRAMES,
  FW,
  GLOW,
  GOLD,
  GREY,
  GREY_D,
  GREY_L,
  HAIR,
  HAIR_D,
  LED,
  LIGHT,
  LIP,
  LOOK,
  LINE,
  MORE,
  MOUTH,
  PUPIL,
  RIM,
  SET,
  SHADE,
  SHEEN,
  SKIN,
  SKIN_D,
  TEETH,
  WHITE,
  IRIS,
  IRIS_D,
  LIP_HI,
  H_GUM,
  SKIN_HI,
} from './constants';
import { beast } from './beast';
import { grain, lit, RAMPS, step, tone } from './light';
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
  const dim = (x: number, y: number, n = -1) => put(x, y, step(p[y * FW + x], n));
  // Turned toward a hit, the features move 2 pixels that way and the far cheek darkens.
  const t = e == EXPR.TURN_L ? -2 : e == EXPR.TURN_R ? 2 : 0;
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
        // The key light on the egg, its normal turned with the face toward a hit.
        const l = lit(u - t / HEAD_RX, v * 0.75) + (dead ? 0 : grain(x, y));
        const ramp = dead ? RAMPS[1] : top ? (fem ? RAMPS[3] : RAMPS[2]) : RAMPS[0];
        let c = r > OUTLINE ? LINE : tone(ramp, l);
        // His stubble over the scalp and along the jaw, her strands over the crown: a grain of shade.
        const jaw = !fem && y > 19 && Math.abs(x - MID) > 3 && r > 0.45;
        if (!dead && c != LINE && ((top && !fem) || jaw) && (x * 3 + y * 5) % 4 == 0) {
          c = step(c, -1);
        }
        if (top && fem && c != LINE && (x * 2 + y) % 5 == 0) {
          c = step(c, -1);
        }
        put(x, y, c);
      }
    }
  }
  // The rim light from behind on the right, along the skull and the cheek.
  if (!dead) {
    for (let y = 2; y < 22; y++) {
      for (let x = 14; x < FW - 1; x++) {
        if (p[y * FW + x] && p[y * FW + x] != LINE && p[y * FW + x + 1] == LINE) {
          put(x, y, RIM);
        }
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
          // Lit on the near side, a sheen high on it; in the shade on the far side, its edge
          // caught by the rim light.
          const lip = k == out + s;
          put(
            k,
            y,
            y == 20 || k == out
              ? LINE
              : s < 0
                ? lip && y > 4 && y < 10
                  ? SHEEN
                  : HAIR
                : lip && y < 15
                  ? HAIR
                  : HAIR_D,
          );
          // Strands: a darker pixel every few, slanting down the bob.
          if (k != out && y != 20 && (k * 2 + y) % 5 == 0) {
            put(k, y, s < 0 ? HAIR_D : LINE);
          }
        }
      }
      continue;
    }
    // The near ear in the light, its hollow in the shade; the far one behind the earpiece.
    box(x, 13, 2, 5, dead ? GREY : s < 0 ? SKIN : SHADE);
    box(x + (s < 0 ? 1 : 0), 14, 1, 3, dead ? GREY_D : SHADE);
    box(s < 0 ? 0 : 23, 14, 1, 3, LINE);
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
    // The lids with the expression: the inner corner pressed down in anger, the outer one in a
    // grin, the lower lid a line of shade (raised by the cheek when narrowed).
    const inner = i ? x : x + 3;
    if (e == EXPR.RAGE || e == EXPR.TURN_L || e == EXPR.TURN_R || hard) {
      put(inner, top, LINE);
    }
    if (e == EXPR.GRIN) {
      put(i ? x + 3 : x, top, LINE);
    }
    for (let k = 0; k < 4; k++) {
      dim(x + k, top + h, narrow ? 1 : -1);
    }
    // Her lashes: the lid's line goes on past the outer corner, up.
    if (fem) {
      put(i ? x + 4 : x - 1, top - 1, LINE);
      put(i ? x + 5 : x - 2, top - 2, LINE);
      put(i ? x + 5 : x - 2, top - 3, LINE);
      put(i ? x + 4 : x - 1, top + h - 1, LINE);
    }
    if (n != GLOW) {
      // The iris, green, its top in the lid's shade, the pupil, and the key light's catchlight
      // where the eye is open enough.
      const ix = x + 1 + look;
      if (wide) {
        put(ix, 13, PUPIL);
        put(ix + 1, 13, IRIS);
        put(ix, 12, IRIS_D);
        put(ix + 1, 12, IRIS_D);
        put(ix, 14, IRIS);
      } else {
        box(ix, top, 2, h, IRIS);
        box(ix, top, 2, 1, h > 1 ? IRIS_D : IRIS);
        put(ix + (i ? 0 : 1), top + (h > 1 ? 1 : 0), PUPIL);
        if (h > 2) {
          put(ix + (i ? 1 : 0), top + 1, WHITE);
        }
      }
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
  // The form under the features: the eye sockets' shade under the brows and at the inner
  // corners, the cheekbones caught by the light, the nose's lit bridge and its shadow on the right
  // and under it, the hollow under the lower lip, the chin's light.
  if (!dead) {
    for (const x of [lx, rx]) {
      dim(x + 3, 11);
      dim(x + (x == lx ? 3 : 0), 15);
    }
    dim(lx - 1, 12);
    dim(lx, 17, 1);
    dim(lx + 1, 17, 1);
    dim(rx + 3, 19);
    dim(rx + 2, 19);
    dim(9 + t, 24);
    dim(10 + t, 24);
    dim(11 + t, 24);
    dim(11 + t, 26, 1);
  }
  // The nose: its bridge lit, its far side and the shadow under it dark.
  box(11 + t, 14, 1, 3, dead ? GREY_L : LIGHT);
  box(12 + t, 15, 1, 3, dead ? GREY_D : SHADE);
  put(11 + t, 17, dead ? GREY_L : SKIN_HI);
  box(11 + t, 18, 3, 1, dead ? GREY_D : SHADE);
  // The nostrils either side of the tip, the far one in the deeper shade.
  put(11 + t, 18, dead ? GREY_D : SKIN_D);
  put(13 + t, 18, dead ? GREY_D : SKIN_D);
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
    // Bared: the gums over the clenched teeth, both rows.
    box(m - 1, 20, 8, 3, LINE);
    box(m + 1, 20, 4, 1, H_GUM);
    box(m, 21, 6, 1, TEETH);
    box(m + 1, 22, 4, 1, TEETH);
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
    put(5, 14, WHITE);
    put(18, 10, LIGHT);
    put(18, 11, WHITE);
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
    // The lips: the upper one in shade over the line, the fuller lower one lit; hers coloured.
    for (let k = 1; k < 5; k++) {
      if (fem) {
        put(m + k, 20, LIP);
        put(m + k, 22, k == 2 ? LIP_HI : LIP);
      } else {
        dim(m + k, 20, -1);
        dim(m + k, 22, 1);
      }
    }
  }
  // The wounds, worse with each level: a bruise, a cut on the brow, a bleeding nose and a swollen
  // eye, blood down the forehead and from the mouth. Blood in three tones, clotted at the wound,
  // wet in its run, a shine on the drop; a bruise purple, yellowing at its edge.
  if (level >= 1) {
    box(lx, 16, 2, 1, BRUISE);
    put(lx + 2, 16, BRUISE_L);
    put(lx - 1, 16, BRUISE_L);
  }
  if (level >= 2) {
    // The cut over the right brow, a dark line; its drip runs further at each level.
    put(rx + 2, 10, BLOOD_D);
    put(rx + 3, 9, BLOOD_D);
    put(rx + 4, 9, BLOOD_D);
    const drip = 11 + (level - 2) * 2;
    for (let y = 10; y <= drip; y++) {
      put(rx + 4, y, BLOOD);
    }
    put(rx + 4, drip + 1, BLOOD_HI);
  }
  if (level >= 3) {
    put(12 + t, 19, BLOOD);
    put(12 + t, 20, BLOOD);
    put(13 + t, 19, BLOOD_D);
    // The left eye swollen: the bruise spread under it, the lid puffed over it.
    box(lx, 17, 3, 1, BRUISE);
    put(lx + 3, 17, BRUISE_L);
    put(lx - 1, 15, BRUISE_L);
    box(lx, 13, 4, 1, BRUISE_L);
  }
  if (level >= 4) {
    put(6, 3, BLOOD_D);
    put(7, 3, BLOOD_D);
    put(5, 4, BLOOD_D);
    box(6, 4, 1, 6, BLOOD);
    put(7, 4, BLOOD_D);
    put(7, 7, BLOOD);
    put(6, 9, BLOOD_HI);
    put(m + 6, 23, BLOOD);
    put(m + 6, 24, BLOOD);
    put(m + 6, 25, BLOOD_HI);
  }
  return (sprites[key] = p);
};
