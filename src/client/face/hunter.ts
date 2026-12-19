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
  ACID_D,
} from './constants';
import { lit, RAMPS, tone } from './light';
import { CHIN_NARROW, HUNTER_DOME_H, HUNTER_DOME_Y, HUNTER_W, MID } from './data';

// The Hunter's pixel art, left halves mirrored: k outline, a and b a spike's shade and light, s and
// l his hide and its light.
export const HUNTER_INK: Record<string, number> = {
  k: LINE,
  a: H_SPIKE,
  b: H_SPIKE_HI,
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
/**
 * The Hunter's head, unmasked (the user, 2026-11-24, after a reference sheet): grey hide under a
 * crown of dark spikes, glowing blue eyes in black sockets, dreadlocks with pale bands hanging to
 * the shoulders, and a mouth of pointed fangs (the user, 2026-12-19: no mandibles, fangs in the
 * mouth): parted at rest, open on a grin or effort, wide on an ouch, a rage, the shout, slack dead;
 * it bleeds green. Turned toward a hit,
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
  // The dreadlocks behind the head, three a side, two pixels wide, banded, their tips capped; the one
  // against the face dark, one copper band each, so the light face reads apart from them (the user,
  // 2026-12-19: the Hunter read more clearly; before, two bands a lock that ran into the face).
  const dreads: [number, number, number, number[]][] = [
    [1, 8, 27, [18]],
    [3, 6, 28, [13]],
    [5, 8, 25, []],
  ];
  for (const [x, top, end, bands] of dreads) {
    for (let y = top; y <= end; y++) {
      const band = y >= end - 1 || bands.some(b => y == b || y == b + 1);
      both(x, y, band ? H_BAND : x == 5 ? LINE : H_DREAD_D);
      both(x + 1, y, band ? H_BAND : x == 5 ? H_DREAD_D : H_DREAD);
    }
  }
  // The head: a dome, cheeks and the chin, one shape whatever the mouth does (the user, 2026-12-19:
  // no more mandibles flared out in blocks beside the jaw).
  const hw = (y: number) =>
    y < 13
      ? HUNTER_W * Math.sqrt(Math.max(0, 1 - ((y - HUNTER_DOME_Y) / HUNTER_DOME_H) ** 2))
      : y < 24
        ? HUNTER_W
        : 30 - y - 0.5 - (y - 24) * CHIN_NARROW;
  for (let y = 3; y < 27; y++) {
    const w = hw(y);
    for (let x = 0; x < FW; x++) {
      const d = Math.abs(x - MID);
      if (d < w) {
        // The hide under the key light, its far edge in the rim light.
        const l = lit((x - MID - t) / (HUNTER_W + 1), (y - 14) / 16) + 0.12;
        const hide = dead ? tone(RAMPS[1], l) : tone([H_SHADE, H_SKIN, H_LIGHT], l);
        put(
          x,
          y,
          d > w - 1 || y == 26 ? LINE : !dead && x > MID && d > w - 2 && y < 20 ? RIM : hide,
        );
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
      if (wide || (!(narrow || v) && k < 3)) {
        put(step(k), y - 1, glow);
      }
    }
    if (!dead && n != GLOW) {
      put(step(2) + look, 13, WHITE);
      put(step(1) + look, 13, narrow || v ? glow : WHITE);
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
  // The mouth and its fangs (the user, 2026-12-19: the mandibles removed, fangs in the mouth),
  // bone white, the upper canines long; more of them the wider it opens.
  const m = 8 + t;
  // Fangs along a row: from x, every pixel in `at`, hanging down (dy 1) or rising (dy -1), the
  // canines at the ends two pixels long.
  const fangs = (y: number, dy: number, at: number[], long: number[]) => {
    for (const k of at) {
      put(m + k, y, WHITE);
      if (long.includes(k)) {
        put(m + k, y + dy, WHITE);
      }
    }
  };
  if (open) {
    // Wide: the lips drawn back in a rounded opening, the gums, the throat dark, a full set of
    // fangs.
    for (const [y, a] of [
      [17, 1],
      [18, 0],
      [19, 0],
      [20, 0],
      [21, 0],
      [22, 0],
      [23, 1],
      [24, 2],
    ]) {
      box(m + a, y, 8 - 2 * a, 1, LINE);
      if (y > 17 && y < 24) {
        box(m + a + 1, y, 6 - 2 * a, 1, H_GUM);
      }
    }
    box(m + 2, 19, 4, 4, H_THROAT);
    fangs(18, 1, [1, 2, 3, 4, 5, 6], [1, 6]);
    fangs(23, -1, [1, 3, 4, 6], [1, 6]);
    if (!dead) {
      put(11 + t, 20, H_GUM);
      put(11 + t, 21, H_GUM);
    }
  } else if (half) {
    // Open a little: the gums over the upper fangs, the lower ones rising.
    box(m + 1, 18, 6, 4, LINE);
    box(m + 2, 18, 4, 1, H_GUM);
    fangs(19, 1, e == EXPR.GRIN ? [1, 2, 3, 4, 5, 6] : [1, 3, 4, 6], [1, 6]);
    fangs(21, -1, [2, 5], []);
    if (e == EXPR.EFFORT) {
      put(9 + t, 22, ACID);
    }
  } else {
    // At rest: lips barely parted, the canines over them, a pair of lower fangs.
    box(m + 1, 19, 6, 2, LINE);
    fangs(19, 1, [2, 5], [2, 5]);
    fangs(20, -1, [3, 4], []);
    box(m + 2, 21, 4, 1, dead ? GREY : H_SHADE);
  }
  // The wounds bleed green, a dark clot at each cut and its run bright on the grey hide: a scar on
  // the brow, a gash on the cheek, from the mouth, the jaw.
  if (level >= 1) {
    put(14, 6, ACID_D);
    put(15, 6, ACID_D);
    put(14, 7, ACID);
    put(14, 8, ACID);
  }
  if (level >= 2) {
    put(16 + t, 15, ACID_D);
    put(17 + t, 15, ACID_D);
    put(16 + t, 16, ACID);
    put(16 + t, 17, ACID);
    put(16 + t, 18, ACID);
  }
  if (level >= 3) {
    put(open ? 8 + t : 9 + t, open ? 25 : 22, ACID);
    put(open ? 8 + t : 9 + t, open ? 26 : 23, ACID_D);
    put(14, 9, ACID);
  }
  if (level >= 4) {
    put(15, 24, ACID_D);
    put(15, 25, ACID);
    put(8, 8, ACID_D);
    put(7, 9, ACID);
    put(7, 10, ACID);
  }
  return p;
};
