import {
  ACID,
  ACID_D,
  CHIT,
  CHIT_HI,
  CHIT_MID,
  CHIT_SPEC,
  DEAD,
  EXPR,
  GLOW,
  GOLD,
  GREY,
  GREY_D,
  GREY_L,
  LINE,
  MORE,
  MOUTH,
  RIM,
  TEETH,
  XENO_FH,
  XENO_FW,
} from './constants';
import {
  BEAST_DOME_H,
  BEAST_DOME_TO,
  BEAST_DOME_Y,
  BEAST_INNER,
  BEAST_SCALE,
  BEAST_W,
  KEY,
  MID,
  SNOUT,
  SNOUT_LEN,
} from './data';
import { raster } from './raster';

const [W, H, S] = [XENO_FW, XENO_FH, BEAST_SCALE];
/** One pixel, in design pixels: the outline's width. */
const O = 1 / S;
/** The inner jaw's colours by BEAST_INNER's letters. */
const INNER: Record<string, number> = { k: LINE, l: CHIT_HI, m: MOUTH, t: TEETH, c: CHIT_MID };

/** The half width of the head at design row y: a dome down to row 12, then the jaw narrowing to a snout. */
const half = (y: number) =>
  y <= BEAST_DOME_TO
    ? BEAST_W * Math.sqrt(Math.max(0, 1 - ((y - BEAST_DOME_Y) / BEAST_DOME_H) ** 2))
    : BEAST_W - (SNOUT * (y - BEAST_DOME_TO)) / SNOUT_LEN;

/** The key light on wet chitin, no ambient light: black in the shade, a gloss where it faces the light. */
const spec = (nx: number, ny: number) => {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  return Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]);
};

/**
 * The xenomorph's head in the frame `n`, the frames as the runner's, drawn at 36 by 44 (the user,
 * 2026-12-20): its long skull seen from the front, a dome of glossy black chitin with a sheen
 * streak down its lit flank, a crest down its middle (gold in the GLOW frame), the rim light on the
 * right, ribbed cheek plates under the dome's overhang; no eyes (the user, 2026-11-24). Its jaws,
 * two rows of separate pointed teeth (the user, 2026-12-20: never merged into bars), clenched at
 * rest, drawn back in a grin; open in a hiss (an ouch, the shout) or wide (a rage), the inner jaw
 * thrust out, a small mouth of its own. Its wounds are acid, a dark burn round each: a splash, a
 * crack in the dome, acid from the mouth, more cracks. Dead, grey, the dome's relief kept (the
 * user, 2026-12-20: not a smooth egg), the jaw slack. Turned toward a hit, the features move two
 * design pixels that way. Every shape is placed in the 24 by 29 design's coordinates and drawn at
 * BEAST_SCALE.
 */
export const beast = (n: number): Uint8Array => {
  const { p, put, at, pix, ell, seg, path } = raster(W, H, S);
  const dead = n == DEAD;
  const more = n >= MORE;
  const level = dead ? 4 : n == GLOW ? 0 : more ? Math.floor((n - MORE) / 3) : Math.floor(n / 8);
  const e = more ? 8 + ((n - MORE) % 3) : n >= 40 ? -1 : n % 8;
  const t = dead ? 0 : e == EXPR.TURN_L ? -2 : e == EXPR.TURN_R ? 2 : 0;
  const wide = !dead && (e == EXPR.OUCH || e == EXPR.SHOUT);
  const rage = !dead && e == EXPR.RAGE;
  const open = dead || wide || rage;
  const grin = e == EXPR.GRIN || n == GLOW;
  // The head: the dome and the jaw; glossy black chitin, the dome's lit flank in a long sheen
  // streak, its underside darker where it overhangs the cheeks, the rim light on the right.
  for (let py = 0; py < H; py++) {
    const Y = at(py);
    if (Y < 0.5 || Y >= 27.5) {
      continue;
    }
    const w = half(Y);
    for (let px = 0; px < W; px++) {
      const X = at(px);
      const d = Math.abs(X - MID);
      if (d >= w) {
        continue;
      }
      if (d > w - O || Y > 27.5 - O) {
        p[py * W + px] = LINE;
        continue;
      }
      const l = spec((X - MID - t / 2) / (w + 0.5), (Y - BEAST_DOME_Y) / 16);
      const under = Y > 10.6 && Y < 13.2 && d > 3.6 && Y > 10.6 + (d - 3.6) * 0.1;
      let c: number;
      if (dead) {
        c = under ? (Y > 11.6 ? LINE : GREY_D) : l < 0.5 ? GREY_D : l < 0.85 ? GREY : GREY_L;
      } else {
        c = under ? (Y > 11.6 ? LINE : CHIT) : l > 0.8 ? CHIT_MID : CHIT;
        // The sheen streak down the lit flank, hot at its middle.
        const sx = MID - 3.2 - (Y - 6) * 0.18;
        if (Y > 2.5 && Y < 11 && Math.abs(X - sx) < 0.55) {
          c = Y > 4 && Y < 7.5 && Math.abs(X - sx) < 0.3 ? CHIT_SPEC : CHIT_HI;
        }
        if (X > MID && d > w - O - O * 1.1 && Y < 22) {
          c = Y < 14 ? RIM : CHIT_MID;
        }
        // Its far cheek in shadow, turned.
        if (t && (X - MID) * t < 0 && d > w - O - 0.9 && Y > 12 && Y < 24) {
          c = LINE;
        }
      }
      p[py * W + px] = c;
    }
  }
  // The crest: a ridge down the dome's middle, lit on its left face, dark on its right.
  seg(11.2, 1.6, 11.1, 10.4, dead ? GREY_L : n == GLOW ? GOLD : CHIT_HI);
  seg(11.9, 1.8, 11.9, 10.4, dead ? GREY_D : LINE);
  if (!dead) {
    seg(11.2, 2.4, 11.2, 4.6, n == GLOW ? GOLD : CHIT_SPEC);
  }
  // The ribbed cheek plates under the dome: curved ribs, a catch of light over each on the left.
  for (let k = 0; k < 5; k++) {
    const y = 13.6 + k * 1.25;
    for (const sx of [1, -1]) {
      const [x0, x1] = [MID + sx * (half(y) - 0.6), MID + sx * 3.7];
      path(
        [
          [x0, y],
          [(x0 + x1) / 2, y + 0.35],
          [x1, y + 0.1],
        ],
        LINE,
      );
      if (sx < 0) {
        seg(x0 + 0.3, y - 0.6, (x0 + x1) / 2, y - 0.3, dead ? GREY_L : CHIT_MID);
      }
    }
  }
  // The mouth: lips of chitin pulled back over two rows of wet, translucent teeth.
  const m = MID + t;
  /**
   * A row of pointed teeth from design row y (the root), in pixels: each two pixels wide at the
   * root and one at the tip, a dark pixel between each; grey at the root, white, a shine on every
   * other; the end ones longer.
   */
  const teeth = (y: number, x0: number, x1: number, down: boolean) => {
    const [ry, a, b, dy] = [pix(y), pix(x0), pix(x1), down ? 1 : -1];
    const [root, white] = dead ? [GREY, GREY_L] : [GREY_L, TEETH];
    for (let [cx, k] = [a, 0]; cx + 1 <= b; cx += 3, k++) {
      const end = cx == a || cx + 4 > b;
      const flip = (cx - a) % 2 == 0 ? 0 : 1;
      put(cx, ry, root);
      put(cx + 1, ry, root);
      put(cx + flip, ry + dy, white);
      put(cx + 1 - flip, ry + dy, end || dead ? white : k % 2 == 0 ? CHIT_SPEC : TEETH);
      if (end) {
        put(cx + (cx == a ? 1 : 0), ry + 2 * dy, white);
      }
    }
  };
  if (open) {
    const h = wide ? 3.2 : rage ? 3.6 : 3;
    ell(m, 21.6, 3.9, h, LINE);
    ell(m, 21.8, 3.1, h - 0.8, MOUTH);
    teeth(19, m - 3, m + 3, true);
    teeth(23.8 + (h - 3) * 0.6, m - 2.6, m + 2.6, false);
    if (!dead) {
      // A strand of slaver between the jaws, and the inner jaw thrust out.
      seg(m - 2.6, 20.2, m - 2.5, 23, CHIT_SPEC);
      const [ox, oy] = [pix(m) - 3, pix(21.4)];
      BEAST_INNER.forEach((row, j) => {
        [...row].forEach((ch, i) => {
          if (ch != '.') {
            put(ox + i, oy + j, INNER[ch]);
          }
        });
      });
    }
  } else {
    // Shut, the lips drawn back off the clenched rows (wide back in a grin).
    const hw = grin ? 3.8 : 3.1;
    ell(m, 21.3, hw + 0.5, 1.6, LINE);
    teeth(20, m - hw, m + hw, true);
    teeth(23, m - hw + 1, m + hw, false);
    if (e == EXPR.EFFORT && !dead) {
      // A string of acid from the jaw.
      seg(m + 2.6, 22.6, m + 2.7, 24.4, ACID);
    }
  }
  // The wounds, in acid: a splash on the cheek, a crack in the dome, acid from the mouth, more
  // cracks; acid bright, its burn dark round it.
  if (level >= 1) {
    ell(5.6 + t, 17.2, 1.1, 0.5, ACID_D);
    ell(5.7 + t, 17.1, 0.6, 0.3, ACID);
  }
  if (level >= 2) {
    path(
      [
        [15, 3.6],
        [16, 5],
        [15.8, 6.2],
        [16.8, 7.4],
      ],
      LINE,
    );
    seg(16.8, 7.6, 16.9, 9, ACID);
    ell(16.9, 9.3, 0.35, 0.4, ACID);
  }
  if (level >= 3) {
    const y = open ? 24.6 : 22.9;
    seg(m - 1.2, y, m - 1.2, y + 1.6, ACID);
    ell(m - 1.2, y + 1.9, 0.35, 0.4, ACID_D);
  }
  if (level >= 4) {
    path(
      [
        [7.2, 2.8],
        [8, 4],
        [7, 5.2],
        [7.4, 6],
      ],
      LINE,
    );
    seg(6.6, 6.2, 6.5, 8.8, ACID);
    ell(6.5, 9.1, 0.35, 0.4, ACID);
  }
  return p;
};
