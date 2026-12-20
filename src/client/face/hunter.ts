import {
  ACID,
  ACID_D,
  DEAD,
  EXPR,
  EYE_GLOW,
  GLOW,
  GOLD,
  GREY,
  GREY_D,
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
  HUNTER_FH,
  HUNTER_FW,
  LED,
  LINE,
  MORE,
  PUPIL,
  RIM,
  WHITE,
} from './constants';
import {
  CHIN_NARROW,
  HUNTER_DOME_H,
  HUNTER_DOME_Y,
  HUNTER_DREADS,
  HUNTER_FANGS_DOWN,
  HUNTER_FANGS_UP,
  HUNTER_SCALE,
  HUNTER_SPIKES,
  HUNTER_W,
  MID,
} from './data';
import { lit, RAMPS, tone } from './light';

const [W, H, S] = [HUNTER_FW, HUNTER_FH, HUNTER_SCALE];
/** One pixel, in design pixels. */
const PX = 1 / S;
/** The outline's width, in design pixels: one pixel. */
const O = Math.max(1, Math.round(S * 0.8)) / S;
const HIDE = [H_SHADE, H_SKIN, H_LIGHT];
/** A pixel's centre in the 24 by 29 design's coordinates. */
const at = (i: number) => (i + 0.5) / S - 0.5;
/** The first pixel to look at for design coordinate v, a pixel of margin before it, and past the last. */
const from = (v: number) => Math.trunc((v + 0.5) * S) - 1;
const to = (v: number) => Math.trunc((v + 0.5) * S) + 2;

/**
 * The Hunter's head, unmasked (the user, 2026-11-24, after a reference sheet), drawn finer than the
 * other looks, 36 by 44 (the user, 2026-12-20): grey hide under a crown of dark spikes, glowing
 * blue eyes in black sockets, dark dreadlocks with a copper band apart from the light face (the
 * user, 2026-12-19: the Hunter read more clearly), and a mouth of pointed fangs (the user,
 * 2026-12-19: no mandibles): lips parted on the canines at rest, open on more on a grin or effort,
 * wide on an ouch, a rage, the shout, slack dead; he bleeds green, a dark clot at each cut. Turned
 * toward a hit, the features move a design pixel that way. Every shape is placed in the 24 by 29
 * design's coordinates and drawn at HUNTER_SCALE.
 */
export const hunter = (n: number): Uint8Array => {
  const p = new Uint8Array(W * H);
  const dead = n == DEAD;
  const more = n >= MORE;
  const level = dead ? 4 : n == GLOW ? 0 : more ? Math.floor((n - MORE) / 3) : Math.floor(n / 8);
  const e = more ? 8 + ((n - MORE) % 3) : n >= 40 ? -1 : n % 8;
  const t = e == EXPR.TURN_L ? -1 : e == EXPR.TURN_R ? 1 : 0;
  const open = dead || e == EXPR.OUCH || e == EXPR.RAGE || e == EXPR.SHOUT;
  const half = !open && (e == EXPR.GRIN || e == EXPR.EFFORT);
  const v =
    e == EXPR.RAGE || e == EXPR.SHOUT || e == EXPR.EFFORT || e == EXPR.TURN_L || e == EXPR.TURN_R;
  const narrow = e == EXPR.GRIN || e == EXPR.FOCUS || e == EXPR.EFFORT || e == EXPR.RAGE;
  const wide = e == EXPR.OUCH;
  const look =
    e == EXPR.LEFT || e == EXPR.TURN_L ? -1 : e == EXPR.RIGHT || e == EXPR.TURN_R ? 1 : 0;
  const light = dead ? GREY : H_LIGHT;
  const ramp = dead ? RAMPS[1] : HIDE;

  const put = (x: number, y: number, c: number) => {
    if (x >= 0 && x < W && y >= 0 && y < H) {
      p[y * W + x] = c;
    }
  };
  /** Each pixel near the design's box [x0, x1] by [y0, y1]: fn(pixel x, y, design X, Y). */
  const each = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    fn: (px: number, py: number, X: number, Y: number) => void,
  ) => {
    for (let py = Math.max(0, from(y0)); py < Math.min(H, to(y1)); py++) {
      for (let px = Math.max(0, from(x0)); px < Math.min(W, to(x1)); px++) {
        fn(px, py, at(px), at(py));
      }
    }
  };
  /** The design's box of w by h design pixels from (x, y). */
  const box = (x: number, y: number, w: number, h: number, c: number) =>
    each(x - 0.5, y - 0.5, x + w - 0.5, y + h - 0.5, (px, py, X, Y) => {
      if (X >= x - 0.5 && X < x + w - 0.5 && Y >= y - 0.5 && Y < y + h - 0.5) {
        p[py * W + px] = c;
      }
    });
  /** An ellipse, its colour c or c(the colour under it). */
  const ell = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    c: number | ((o: number) => number),
  ) =>
    each(cx - rx, cy - ry, cx + rx, cy + ry, (px, py, X, Y) => {
      if (((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 < 1) {
        const i = py * W + px;
        p[i] = typeof c == 'number' ? c : c(p[i]);
      }
    });
  /** A line from (x0, y0) to (x1, y1), w pixels wide; one pixel wide, walked to the nearest pixels. */
  const seg = (x0: number, y0: number, x1: number, y1: number, c: number, w = 1) => {
    if (w <= 1.01) {
      const steps = Math.trunc(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * S * 3) + 1;
      for (let j = 0; j <= steps; j++) {
        const [X, Y] = [x0 + ((x1 - x0) * j) / steps, y0 + ((y1 - y0) * j) / steps];
        put(Math.trunc((X + 0.5) * S), Math.trunc((Y + 0.5) * S), c);
      }
      return;
    }
    const [dx, dy] = [x1 - x0, y1 - y0];
    const len = dx * dx + dy * dy || 1;
    each(
      Math.min(x0, x1) - 1,
      Math.min(y0, y1) - 1,
      Math.max(x0, x1) + 1,
      Math.max(y0, y1) + 1,
      (px, py, X, Y) => {
        const u = Math.max(0, Math.min(1, ((X - x0) * dx + (Y - y0) * dy) / len));
        if (Math.hypot(X - x0 - u * dx, Y - y0 - u * dy) * S < w / 2) {
          p[py * W + px] = c;
        }
      },
    );
  };
  /** A pointed fang from its root at row y0 to its tip at y1, w design pixels wide at the root. */
  const fang = (x: number, y0: number, y1: number, w: number) => {
    const steps = 12;
    for (let j = 0; j <= steps; j++) {
      const [Y, hw] = [y0 + ((y1 - y0) * j) / steps, (w / 2) * (1 - j / steps)];
      each(x - w, Math.min(y0, y1), x + w, Math.max(y0, y1), (px, py, X, YY) => {
        if (
          Math.abs(X - x) <= Math.max(hw, 0.5 / S) &&
          Math.abs(YY - Y) <= Math.abs(y1 - y0) / steps
        ) {
          p[py * W + px] = WHITE;
        }
      });
    }
  };
  const mirror = (x: number, s: number) => (s > 0 ? x : 23 - x);

  // The dreadlocks: ropes two design pixels wide, rounded at the tip, the one by the face dark.
  for (const [x, top, end, bands] of HUNTER_DREADS) {
    for (const s of [1, -1]) {
      const cx = s > 0 ? x + 0.5 : 23 - x - 0.5;
      each(cx - 1.2, top - 0.6, cx + 1.2, end + 0.6, (px, py, X, Y) => {
        const dx = (X - cx) * s;
        if (Math.abs(dx) > 1 || Y < top - 0.5 || Y > end + 0.5) {
          return;
        }
        if (Y > end - 0.2 && Math.abs(dx) > 0.5 + (end + 0.5 - Y)) {
          return;
        }
        const band = Y >= end - 1.5 || bands.some(b => b - 0.5 <= Y && Y < b + 1.5);
        p[py * W + px] = band
          ? dx > -0.55
            ? H_BAND
            : H_DREAD_D
          : x == 5
            ? dx < 0.1
              ? LINE
              : H_DREAD_D
            : dx < -0.3 || dx >= 0.55
              ? H_DREAD_D
              : H_DREAD;
      });
    }
  }
  // The head: a dome, the cheeks, the chin, one shape; the key light on the hide, a step lighter
  // than the ramp's middle, and the rim light on the right.
  const hw = (Y: number) =>
    Y < 12.5
      ? HUNTER_W * Math.sqrt(Math.max(0, 1 - ((Y - HUNTER_DOME_Y) / HUNTER_DOME_H) ** 2))
      : Y < 23.5
        ? HUNTER_W
        : Y < 26.5
          ? 30 - Y - 0.5 - (Y - 24) * CHIN_NARROW
          : 0;
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const [X, Y] = [at(px), at(py)];
      const [w, d] = [hw(Y), Math.abs(X - MID)];
      if (Y < 2.5 || Y >= 26.5 || d >= w) {
        continue;
      }
      p[py * W + px] =
        d > w - O || Y > 26.5 - O || (open && Y >= 23.5 && Y < 23.5 + O && d > hw(Y + 0.6) - O)
          ? LINE
          : !dead && X > MID && d > w - O - PX * 1.2 && Y < 20
            ? RIM
            : tone(ramp, lit((X - MID - t) / 7.5, (Y - 14) / 16) + 0.12);
    }
  }
  // Light on the brow, tiger stripes across it, the far cheek in shade when turned.
  ell(8.6, 6.6, 1.1, 0.9, light);
  const stripe = dead ? GREY_D : H_SHADE;
  for (const s of [1, -1]) {
    seg(mirror(7.6, s), 8.8, mirror(9.4, s), 10.2, stripe);
    seg(mirror(10, s), 6.6, mirror(10.2, s), 8.4, stripe);
  }
  if (t && !dead) {
    seg(t > 0 ? 6 : 17, 13, t > 0 ? 6 : 17, 20.5, H_SHADE);
  }
  // The crown: a band of dark spiked plates over the brow round the hide's arch, then the spikes,
  // lit from the left.
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const [X, Y] = [at(px), at(py)];
      const d = Math.abs(X - MID);
      const out = 10.6 - Math.max(0, 8 - Y) * 1.6;
      const arch = 3 + (Y - 8) * 2.25;
      if (Y < 6 || Y >= 10.6 || d >= out || (Y >= 7.6 && d < arch)) {
        continue;
      }
      const edge = d > out - PX * 1.05 || Y > 10.6 - PX * 1.05 || (Y >= 7.6 && d < arch + PX);
      const c = edge ? LINE : X < MID == Y < 8.6 ? H_SPIKE_HI : H_SPIKE;
      p[py * W + px] = dead && c != LINE ? (c == H_SPIKE ? GREY_D : GREY) : c;
    }
  }
  for (const [tx, ty, by, base] of HUNTER_SPIKES) {
    for (const s of [1, -1]) {
      const cx = s > 0 ? tx : 23 - tx;
      each(cx - base - 0.5, ty - 0.5, cx + base + 0.5, by + 0.5, (px, py, X, Y) => {
        if (Y < ty - 0.5 || Y > by) {
          return;
        }
        const k = (Y - ty + 0.5) / (by - ty + 0.5);
        const [half, dx] = [base * k, X - cx];
        if (Math.abs(dx) > half) {
          return;
        }
        const near = tx != MID ? dx * s < 0.15 * base : dx < 0.1;
        const c = Math.abs(dx) > half - PX * 1.05 || k < 0.04 ? LINE : near ? H_SPIKE_HI : H_SPIKE;
        p[py * W + px] = dead && c != LINE ? (c == H_SPIKE ? GREY_D : GREY) : c;
      });
    }
  }
  // The sockets, the brow ridge over each (down in a V when angry or straining), and the eyes:
  // slanted glowing almonds, up at the outer corner, a white-hot core where they look.
  const glow = dead ? PUPIL : n == GLOW ? GOLD : LED;
  for (const s of [-1, 1]) {
    const inner = (s < 0 ? 10 : 13) + t;
    const st = (k: number) => inner + s * k;
    box(Math.min(st(0), st(4)), 12, 5, 2, LINE);
    box(Math.min(st(3), st(4)), 14, 2, 1, LINE);
    ell((st(0) + st(4)) / 2, 13.3, 2.6, 1.4, LINE);
    const brow = 11 + (v ? 1 : 0);
    const ridge = dead ? GREY : H_SPIKE;
    seg(st(0) - s * 0.3, brow, st(2), 11 + (v ? 0.5 : 0), ridge, 2);
    seg(st(2), 11 + (v ? 0.5 : 0), st(5) + s * 0.2, 10.7, ridge, 2);
    if (!dead) {
      seg(st(0), brow - 0.45, st(4), 10.3, H_SPIKE_HI);
    }
    const [ax, ay, bx, by] = [st(0.7), 13.1, st(3.4), 12.1];
    const h = narrow ? 0.55 : wide ? 1.25 : 0.95;
    each(Math.min(ax, bx) - 1, 10.5, Math.max(ax, bx) + 1, 14.5, (px, py, X, Y) => {
      const u = (X - ax) / (bx - ax);
      if (u < 0 || u > 1) {
        return;
      }
      const cy = ay + (by - ay) * u - (wide ? 0.35 : 0) + (narrow ? 0.3 : 0);
      const hh = h * (1 - (2 * u - 1) ** 2) ** 0.5 * 0.8;
      const i = py * W + px;
      const dy = Math.abs(Y - cy);
      if (dy < hh) {
        const core =
          !dead && n != GLOW && dy <= hh * 0.45 && Math.abs(2 * u - 1 - look * s * 0.4) <= 0.55;
        p[i] = core ? WHITE : glow;
      } else if (dy < hh + 0.45 && !dead && p[i] == LINE) {
        p[i] = EYE_GLOW;
      }
    });
  }
  // The nose: a short ridge, its light, two slits.
  box(11 + t, 14, 2, 1, dead ? GREY_D : H_SHADE);
  ell(11.5 + t, 15, 1, 0.5, light);
  seg(10 + t, 14.8, 10.2 + t, 15.4, LINE);
  seg(13 + t, 14.8, 12.8 + t, 15.4, LINE);
  // The mouth and its fangs in bone white, the canines the longest; more of them the wider it opens.
  const m = MID + t;
  if (open) {
    ell(m, 20.8, 4.1, 4.1, LINE);
    ell(m, 20.9, 3.3, 3.3, H_GUM);
    ell(m, 21.2, 2.1, 2.3, H_THROAT);
    for (const [x, len] of HUNTER_FANGS_UP) {
      const y = 17.8 + (len > 2 ? 0.4 : 0);
      fang(x + t, y, y + len, 0.9);
    }
    for (const [x, len] of HUNTER_FANGS_DOWN) {
      const y = 23.8 - (len > 1.5 ? 0.4 : 0);
      fang(x + t, y, y - len, 0.8);
    }
    if (!dead) {
      // A string of slaver across the throat.
      seg(11 + t, 19.4, 11.2 + t, 22.6, H_GUM);
    }
  } else if (half) {
    // Open a little: the gums over the upper fangs, the lower canines rising.
    ell(m, 20.4, 3.6, 1.9, LINE);
    ell(m, 19.4, 2.9, 0.6, H_GUM);
    HUNTER_FANGS_UP.forEach(([x, len], k) => {
      if (e == EXPR.GRIN || k % 2 == 0) {
        fang(x + t, 19.2, 19.2 + Math.min(len, 1.6), 0.9);
      }
    });
    fang(9.9 + t, 22, 20.6, 0.8);
    fang(13.1 + t, 22, 20.6, 0.8);
    if (e == EXPR.EFFORT) {
      seg(9 + t, 22, 9 + t, 23, ACID);
    }
  } else {
    // At rest: the lips barely parted, the canines over the lower lip, two small lower fangs.
    ell(m, 20, 3.4, 0.95, LINE);
    ell(m, 18.9, 3, 0.6, c => (HIDE.includes(c) ? HIDE[Math.min(2, HIDE.indexOf(c) + 1)] : c));
    ell(m, 21.4, 2.6, 0.6, dead ? GREY_D : H_SHADE);
    fang(9.9 + t, 19.4, 21.4, 0.9);
    fang(13.1 + t, 19.4, 21.4, 0.9);
    fang(11 + t, 20.6, 19.7, 0.7);
    fang(12 + t, 20.6, 19.7, 0.7);
  }
  // The wounds bleed green, a dark clot at each cut and its run bright: a scar on the brow, a gash
  // on the cheek, from the mouth, the jaw.
  if (level >= 1) {
    seg(13.7, 6.1, 15.2, 5.9, ACID_D);
    seg(14.1, 6.4, 14.1, 8.4, ACID);
  }
  if (level >= 2) {
    seg(15.7 + t, 15.1, 17.3 + t, 14.9, ACID_D);
    seg(16.2 + t, 15.5, 16.1 + t, 18.4, ACID);
    ell(16.1 + t, 18.6, 0.45, 0.5, ACID);
  }
  if (level >= 3) {
    const [x0, y0] = open ? [8 + t, 25] : [9 + t, 22];
    seg(x0, y0 - 0.4, x0, y0 + 0.6, ACID);
    ell(x0, y0 + 1, 0.4, 0.45, ACID_D);
    seg(14.1, 8.4, 14, 9.6, ACID);
  }
  if (level >= 4) {
    seg(15, 23.6, 15.1, 24.4, ACID_D);
    seg(15.1, 24.6, 15.1, 25.6, ACID);
    seg(7.6, 8.1, 8.6, 7.9, ACID_D);
    seg(7.4, 8.6, 7.2, 10.6, ACID);
  }
  return p;
};
