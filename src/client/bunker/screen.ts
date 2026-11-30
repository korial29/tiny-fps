// The bunker's terminal (the user, 2026-11-29): a green phosphor screen on the computer's desk,
// drawn each frame as its state goes. Waiting, a prompt and a blinking cursor; once the button is
// pressed, the DARMA PROJECT logo (an emblem of our own: a ring, a sun rising over two waves), and
// while the strike counts down, the seconds left under it. A grid of PX by PY dots. No DOM.
import { POST, ZED, plan, turn, veer } from '../../shared/beach';
import { PHASE } from '../../shared/station';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { GLYPH } from './font';

/** The terminal's screen in the plan's frame: its middle (on its glass), width along z and height (bunker/terminal.ts). */
export const SCREEN = {
  at: [POST[1][0] - 0.65 - 0.002, POST[1][1] + 0.42, ZED / 2] as Vec3,
  w: 0.68,
  h: 0.56,
};

/** The screen's grid of dots, across and down. */
export const [PX, PY] = [64, 56];
const GREEN = [0.25, 1.5, 0.45];
const BRIGHT = [0.7, 2.2, 0.9];
/** Metres from the screen past which nothing of it is drawn but its glass. */
const FAR = 30;

type Dot = [number, number];

/** The dots of a line of text whose top left is at (x, y), one dot between letters. */
const text = (s: string, x: number, y: number): Dot[] =>
  [...s].flatMap((c, k) => (GLYPH[c] ?? []).map(([i, j]): Dot => [x + 6 * k + i, y + j]));

/** A line of text centred across the grid, its top at y. */
const centred = (s: string, y: number): Dot[] =>
  text(s, Math.round((PX - (6 * s.length - 1)) / 2), y);

/**
 * The emblem round (cx, cy), r its ring's radius: the ring two dots thick, a sun rising over the
 * horizon in its lower half, and two rows of waves under it.
 */
const emblem = (cx: number, cy: number, r: number): Dot[] => {
  const dots: Dot[] = [];
  for (let y = cy - r - 1; y <= cy + r + 1; y++) {
    for (let x = cx - r - 1; x <= cx + r + 1; x++) {
      const d = Math.hypot(x - cx, y - cy);
      const [u, v] = [x - cx, y - cy];
      const ring = d > r - 1.6 && d <= r + 0.4;
      // The sun: a half disc on the horizon a little under the middle, its rays above it.
      const sun = v <= 1 && Math.hypot(u, v - 1) < r * 0.42;
      const ray =
        v < -r * 0.5 &&
        d < r - 2.5 &&
        [-0.6, 0, 0.6].some(a => Math.abs(Math.atan2(u, -(v - 1)) - a) < 0.07);
      // The waves: two lines rising and falling, under the horizon.
      const wave = [4, 7].some(k => v === k + Math.round(Math.sin(u * 0.9 + k)) && d < r - 2);
      if (ring || sun || ray || wave) {
        dots.push([x, y]);
      }
    }
  }
  return dots;
};

/** The DARMA PROJECT logo, the grid's dots: on the terminal, and on the dead man's jumpsuit (bunker/corpse.ts). */
export const LOGO: Dot[] = [
  ...emblem(32, 15, 12),
  ...centred('DARMA', 31),
  ...centred('PROJECT', 40),
];
const PROMPT: Dot[] = text('>:', 3, 3);
const CURSOR: Dot[] = text('_', 15, 3);
/** The seconds' two figures, under the logo. */
const clock = (s: number): Dot[] => centred(`${Math.min(Math.max(s, 0), 99)}`.padStart(2, '0'), 48);

export interface Screen {
  /** The screen's dots, the eye at `eye`, the mission in `phase` with `left` seconds of it, `t` s. */
  draw(o: Out, eye: Vec3, phase: number, left: number, t: number): void;
}

/**
 * The screen facing -x in the plan's frame whose middle is at `at`, `w` wide along z and `h` high:
 * the dots drawn a hair in front of its glass, which the scenery draws, turned into the world.
 */
export const createScreen = (at: Vec3, w: number, h: number): Screen => {
  const [dz, dy] = [w / PX, h / PY];
  const [x, z0, y0] = [at[0] - 0.004, at[2] - w / 2, at[1] + h / 2];
  const [nx, nz] = veer(-1, 0);
  const n: Vec3 = [nx, 0, nz];
  const [wx, wz] = turn(at[0], at[2]);
  const dots = (o: Out, list: Dot[], rgb: number[]) => {
    for (const [i, j] of list) {
      const [za, zb] = [z0 + i * dz + dz * 0.1, z0 + (i + 1) * dz - dz * 0.1];
      const [ya, yb] = [y0 - (j + 1) * dy + dy * 0.1, y0 - j * dy - dy * 0.1];
      const q: Vec3[] = [
        [x, ya, za],
        [x, yb, za],
        [x, yb, zb],
        [x, ya, zb],
      ];
      for (const k of [0, 2, 1, 0, 3, 2]) {
        const [px, pz] = turn(q[k][0], q[k][2]);
        o.push(px, q[k][1], pz, ...n, rgb[0], rgb[1], -2, rgb[2]);
      }
    }
  };
  return {
    draw(o, eye, phase, left, t) {
      // Not from afar, nor from behind its glass.
      if (
        Math.hypot(wx - eye[0], at[1] - eye[1], wz - eye[2]) > FAR ||
        plan(eye[0], eye[2])[0] > x
      ) {
        return;
      }
      if (phase === PHASE.READY) {
        dots(o, PROMPT, GREEN);
        if (t % 1 < 0.55) {
          dots(o, CURSOR, GREEN);
        }
        return;
      }
      // The logo; while the strike counts down it pulses, and the seconds show under it.
      const armed = phase === PHASE.ARMED;
      dots(o, LOGO, armed && t % 0.5 < 0.25 ? BRIGHT : GREEN);
      if (armed) {
        dots(o, clock(left), BRIGHT);
      }
    },
  };
};
