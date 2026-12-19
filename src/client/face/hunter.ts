import {
  ACID,
  DEAD,
  EXPR,
  FH,
  FW,
  GLOW,
  GOLD,
  GREY,
  H_BAND,
  H_DREAD,
  H_DREAD_D,
  H_GUM,
  H_LIGHT,
  H_SHADE,
  H_SKIN,
  H_SPIKE,
  H_SPIKE_HI,
  H_THROAT,
  LED,
  LINE,
  MORE,
  PUPIL,
  RIM,
  WHITE,
  EYE_GLOW,
  MOTTLE,
} from './constants';
import { grain, lit, RAMPS, tone } from './light';
import { CHIN_NARROW, HUNTER_DOME_H, HUNTER_DOME_Y, HUNTER_W, MANDIBLES, MID } from './data';

// The Hunter's pixel art, left halves mirrored: k outline, a and b a spike's shade and light, s and
// l his hide and its light, w a tusk, g his gums, r his throat.
export const HUNTER_INK: Record<string, number> = {
  k: LINE,
  a: H_SPIKE,
  b: H_SPIKE_HI,
  w: WHITE,
  g: H_GUM,
  r: H_THROAT,
};
export const CROWN = [
  '...........b',
  '...........b',
  '..........kb',
  '.......b..kb',
  '......kb.kab',
  '....b.kbakab',
  '...kb.kaakab',
  '..kbakkaksab',
  '..kaakaasssa',
  '.kbaaassslss',
  '.kaasssslsss',
];
export const SHUT = [
  '.......',
  '..kkkkk',
  '.kwgggg',
  '.kwgggr',
  '.kswggr',
  '.ksswgg',
  '.ksssw.',
  '..k....',
  '...kk..',
];
/**
 * The Hunter's head, unmasked (the user, 2026-11-24, after a reference sheet): grey hide under a
 * crown of dark spikes, glowing blue eyes in black sockets, dreadlocks with pale bands hanging to
 * the shoulders, and four mandibles with white tusks over a pink mouth. The mandibles close, part
 * (a grin, effort) or flare wide (an ouch, a rage, the shout); it bleeds green. Turned toward a hit,
 * the features move a pixel that way.
 */
export const hunter = (n: number): Uint8Array => {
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
  // Both sides at once: x and its mirror.
  const both = (x: number, y: number, c: number) => {
    put(x, y, c);
    put(FW - 1 - x, y, c);
  };
  const t = e == EXPR.TURN_L ? -1 : e == EXPR.TURN_R ? 1 : 0;
  // Half a picture (rows of HUNTER_INK keys) from column x, mirrored about the middle, shifted by dx.
  const art = (rows: string[], x: number, y: number, dx: number) =>
    rows.forEach((r, j) =>
      [...r].forEach((k, i) => {
        if (k != '.') {
          const c = k == 's' ? skin : k == 'l' ? light : HUNTER_INK[k];
          put(x + i + dx, y + j, c);
          put(FW - 1 - x - i + dx, y + j, c);
        }
      }),
    );
  const [skin, light] = dead ? [GREY, GREY] : [H_SKIN, H_LIGHT];
  const open = dead || e == EXPR.OUCH || e == EXPR.RAGE || e == EXPR.SHOUT;
  const half = !open && (e == EXPR.GRIN || e == EXPR.EFFORT);
  // The dreadlocks behind the head, three a side, two pixels wide, banded, their tips capped pale.
  const dreads: [number, number, number, number[]][] = [
    [1, 8, 27, [14, 23]],
    [3, 6, 28, [11, 20]],
    [5, 8, 25, [16]],
  ];
  for (const [x, top, end, bands] of dreads) {
    for (let y = top; y <= end; y++) {
      const band = y >= end - 1 || bands.some(b => y == b || y == b + 1);
      both(x, y, band ? H_BAND : H_DREAD_D);
      both(x + 1, y, band ? H_BAND : H_DREAD);
    }
  }
  // The head: a dome, cheeks, the mandibles (flared wide when open) and the chin.
  const hw = (y: number) =>
    y < 13
      ? HUNTER_W * Math.sqrt(Math.max(0, 1 - ((y - HUNTER_DOME_Y) / HUNTER_DOME_H) ** 2))
      : y < 17
        ? HUNTER_W
        : y < 24
          ? open
            ? MANDIBLES
            : HUNTER_W
          : 30 - y - 0.5 - (y - 24) * CHIN_NARROW;
  for (let y = 3; y < 27; y++) {
    const w = hw(y);
    for (let x = 0; x < FW; x++) {
      const d = Math.abs(x - MID);
      if (d < w) {
        // The hide under the key light, its far edge in the rim light.
        const l = lit((x - MID - t) / (HUNTER_W + 1), (y - 14) / 16) + grain(x, y);
        const hide = dead ? tone(RAMPS[1], l) : tone([H_SHADE, H_SKIN, H_LIGHT], l);
        put(
          x,
          y,
          d > w - 1 || y == 26 ? LINE : !dead && x > MID && d > w - 2 && y < 20 ? RIM : hide,
        );
      }
    }
  }
  // The hide mottled with darker spots (the user, 2026-12-19: details pushed).
  if (!dead) {
    for (const [x, y] of [
      [7, 5],
      [9, 4],
      [6, 8],
      [8, 15],
      [7, 16],
      [9, 25],
      [6, 13],
    ]) {
      if (p[y * FW + x] && p[y * FW + x] != LINE) {
        both(x, y, MOTTLE);
      }
    }
  }
  // Light on the brow, tiger stripes across it, the far cheek in shade when turned.
  box(8, 6, 2, 2, light);
  for (const [x, y] of [
    [8, 9],
    [9, 10],
    [10, 7],
    [10, 8],
  ]) {
    both(x, y, H_SHADE);
  }
  if (t && !dead) {
    box(t > 0 ? 6 : 17, 13, 1, 8, H_SHADE);
  }
  // The crown of spikes: the tallest in the middle, the others lower and leaning out down to the
  // temples, lit from the left.
  art(CROWN, 0, 0, 0);
  // The brow ridge, down in a V when angry or straining, and the sockets under it.
  const v =
    e == EXPR.RAGE || e == EXPR.SHOUT || e == EXPR.EFFORT || e == EXPR.TURN_L || e == EXPR.TURN_R;
  const narrow = e == EXPR.GRIN || e == EXPR.FOCUS || e == EXPR.EFFORT || e == EXPR.RAGE;
  const wide = e == EXPR.OUCH;
  const look =
    e == EXPR.LEFT || e == EXPR.TURN_L ? -1 : e == EXPR.RIGHT || e == EXPR.TURN_R ? 1 : 0;
  const glow = dead ? PUPIL : n == GLOW ? GOLD : LED;
  for (const s of [-1, 1]) {
    // The inner edge of this eye's socket.
    const inner = (s < 0 ? 10 : 13) + t;
    const step = (k: number) => inner + s * k;
    for (let k = 0; k < 5; k++) {
      put(step(k), 12, LINE);
      put(step(k), 13, LINE);
      put(step(k), 11 + (v && k < 2 ? 1 : 0) + (narrow && !v ? 1 : 0), H_SPIKE);
    }
    put(step(5), 11, H_SPIKE);
    put(step(4), 14, LINE);
    put(step(3), 14, LINE);
    // The eye: three pixels, slanting up from the inner corner, a white spark where it looks.
    for (let k = 1; k < 4; k++) {
      const y = 13 - (k == 3 ? 1 : 0);
      if (!(narrow || v) || y == 13) {
        put(step(k), y, glow);
      }
      if (wide) {
        put(step(k), y - 1, glow);
      }
    }
    if (!dead && n != GLOW) {
      put(step(2) + look, 13, WHITE);
      // The eye's glow on the socket round it, above and at its outer corner.
      put(step(4), 13, EYE_GLOW);
      if (!(narrow || v)) {
        put(step(1), 12, EYE_GLOW);
        put(step(2), 12, EYE_GLOW);
      }
    }
  }
  // The nose: a short ridge, two slits.
  box(11 + t, 14, 2, 1, H_SHADE);
  box(11 + t, 15, 2, 1, light);
  put(10 + t, 15, LINE);
  put(13 + t, 15, LINE);
  // The mandibles and the mouth between them.
  const m = MID + t;
  const at = (dx: number, y: number, c: number) => {
    put(Math.floor(m - dx), y, c);
    put(Math.ceil(m + dx), y, c);
  };
  if (open) {
    // Flared: the mouth wide open, the throat dark, teeth round it, the tusks at the mandibles' tips.
    box(7 + t, 16, 10, 9, LINE);
    box(8 + t, 17, 8, 7, H_GUM);
    box(10 + t, 19, 4, 4, H_THROAT);
    for (let k = 0; k < 8; k += 2) {
      put(8 + t + k + 1, 17, WHITE);
      put(8 + t + k, 23, WHITE);
    }
    for (const [dx, y] of [
      [4.5, 17],
      [4.5, 18],
      [3.5, 19],
      [4.5, 23],
      [3.5, 22],
    ]) {
      at(dx, y, WHITE);
    }
    // The tusks' tips dark on the mandibles' ends, a string of slaver across the throat.
    if (!dead) {
      at(5.5, 16, H_SPIKE);
      at(5.5, 24, H_SPIKE);
      put(11 + t, 20, H_GUM);
      put(11 + t, 21, H_GUM);
    }
  } else if (half) {
    // Parted: the tusks apart, teeth between them.
    box(8 + t, 17, 8, 5, LINE);
    box(9 + t, 18, 6, 3, H_GUM);
    box(11 + t, 19, 2, 2, H_THROAT);
    for (let k = 0; k < 6; k += e == EXPR.GRIN ? 1 : 2) {
      put(9 + t + k, 18, WHITE);
    }
    for (const [dx, y] of [
      [3.5, 18],
      [3.5, 19],
      [2.5, 20],
      [2.5, 21],
    ]) {
      at(dx, y, WHITE);
    }
    if (e == EXPR.EFFORT) {
      put(9 + t, 22, ACID);
    }
  } else {
    // Shut: the mandibles meet, the tusks curving down over the pink mouth to cross at the chin.
    art(SHUT, 5, 16, t);
  }
  // The wounds bleed green: a scar on the brow, a gash on the cheek, from the mouth, the jaw.
  if (level >= 1) {
    put(14, 6, ACID);
    put(13, 7, ACID);
    put(13, 8, ACID);
  }
  if (level >= 2) {
    put(16 + t, 15, ACID);
    put(17 + t, 16, ACID);
  }
  if (level >= 3) {
    put(open ? 7 + t : 8 + t, open ? 25 : 23, ACID);
  }
  if (level >= 4) {
    put(14, 24, ACID);
    put(15, 25, ACID);
    put(7, 9, ACID);
    put(6, 10, ACID);
  }
  return p;
};
