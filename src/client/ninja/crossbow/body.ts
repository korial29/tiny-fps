// The crossbow's body: the wooden fore stock and its rail, the receiver, its clamps and fins, the
// pistol grip, the skeleton stock and its butt, the wires.
import { SHINE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Lod } from '../../shape/cache';
import { disc } from '../../shape/solid';
import {
  BAND,
  BANDS,
  BLACKED,
  BLUE,
  BLUE_WIRE,
  BOSS,
  BRIGHT,
  BUTT,
  CLAMPS,
  DARK,
  DOME,
  EARS,
  FINE,
  FIN_INK,
  FINS,
  FORE,
  GRAIN,
  GRIP,
  GUARD,
  GUARD_AT,
  LEAF,
  LEAF_AT,
  LEATHER,
  LED,
  LEDS,
  LED_R,
  LED_X,
  PAD,
  POLYMER,
  RAIL,
  RECEIVER,
  RED,
  RED_WIRE,
  RUNGS,
  RUNG_R,
  SIGHT_RAIL,
  TRIGGER,
  TRIGGER_AT,
  TUBES,
  TUBE_STEPS,
  WIRE_R,
  WIRE_X,
  WORN,
} from './data';
import {
  ASIDE,
  UPWARD,
  at,
  block,
  cord,
  forged,
  matt,
  polished,
  solidOf,
  strap,
  turned,
  upright,
  wooden,
} from './kit';

const SIDE: Vec3 = [1, 0, 0];

/** A strip of steel bent in the middle plane through `path` [height, ahead]. */
const strip = (out: number[], path: number[][], size: number[], paint: ReturnType<typeof matt>) =>
  strap(
    out,
    path.map(([y, f]) => at(0, y, f)),
    SIDE,
    () => size,
    paint,
  );

/** The fore stock: in hand its flanks are cut at each streak of the grain. Its ends are hidden. */
const fore = (out: number[], lod: Lod) => {
  if (lod < 2) {
    block(out, lod, FORE, wooden, 0);
    return;
  }
  const [lo, hi, c] = FORE;
  const right = GRAIN.map(([y], i) => [i && i < GRAIN.length - 1 ? hi[0] : hi[0] - c, y]);
  const all = [...right, ...right.map(([x, y]) => [-x, y]).reverse()];
  solidOf(
    out,
    [lo[2], hi[2]].map(f => all.map(([x, y]) => at(x, y, f))),
    wooden,
    false,
  );
};

/** The receiver, its clamps, the fins between them, the dome, the bands and the sight rail. */
const receiver = (out: number[], lod: Lod) => {
  block(out, lod, RECEIVER, forged(BLACKED));
  for (const c of CLAMPS) {
    block(out, lod, c, forged(WORN), 1);
  }
  const ribs = FINS.ribs[lod];
  const n = ribs ? ribs * 2 : 4;
  // The fins: a drum whose wall goes in and out, its ends under the clamps.
  solidOf(
    out,
    FINS.y.map(y =>
      Array.from({ length: n }, (_, k) => {
        const [a, r] = [(k * 2 * Math.PI) / n, FINS.r[ribs ? k % 2 : 0]];
        return at(r * Math.cos(a), y, FINS.f + r * Math.sin(a));
      }),
    ),
    // Light on the ribs' edges, black between them.
    (p, n) =>
      polished(Math.hypot(p[0], p[2] + FINS.f) > (FINS.r[0] + FINS.r[1]) / 2 ? FIN_INK : DARK)(
        p,
        n,
      ),
    false,
  );
  if (!lod) {
    return;
  }
  const [f, y, r, rise] = DOME;
  turned(
    out,
    [
      [r, 0],
      [r * 0.75, rise * 0.7],
      [0, rise],
    ],
    FINE.round[lod],
    polished(BRIGHT),
    at(0, y, f),
    UPWARD,
  );
  block(out, 0, SIGHT_RAIL, matt(DARK));
  for (const [a, b] of BANDS) {
    block(out, 0, [[-BAND.x, BAND.y[0], a], [BAND.x, BAND.y[1], b], 0], forged(WORN));
  }
  strip(out, LEAF, LEAF_AT, polished(BRIGHT));
};

/** The two tubes, their nuts and rungs, the butt plate and its leather. */
const skeleton = (out: number[], lod: Lod) => {
  const n = FINE.small[lod];
  for (const y of TUBES) {
    // Far, one plain tube; nearer, a nut at the clamp and a thicker sleeve behind.
    const rows = lod ? TUBE_STEPS : [TUBE_STEPS[2], TUBE_STEPS[5]];
    turned(out, rows.map(([f, r]) => [r, f]).reverse(), n, polished(BRIGHT), [0, y, 0]);
  }
  for (const f of lod ? RUNGS : []) {
    cord(out, [at(0, TUBES[1], f), at(0, TUBES[0], f)], RUNG_R, 4, BRIGHT, SHINE);
  }
  const sides = FINE.round[lod];
  // Fewer rows from further: its rounded ends, then its two ends alone.
  const rows = (v: number[][]) =>
    lod > 1 ? v : lod ? [v[0], v[1], v[v.length - 1]] : [v[1], v[v.length - 1]];
  upright(out, rows(BUTT), sides, 0.55, polished(BRIGHT));
  upright(out, rows(PAD), sides, 0.55, matt(LEATHER));
  if (lod) {
    block(out, 0, BOSS, polished(WORN));
  }
};

/** The wires along the flanks, a green light either side of the red one's start. */
const wires = (out: number[], lod: Lod) => {
  const run = (v: number[][], x: number, rgb: number[]) =>
    cord(
      out,
      v.map(([y, f]) => at(x, y, f)),
      WIRE_R,
      3,
      rgb,
    );
  run(BLUE_WIRE, -WIRE_X, BLUE);
  run(RED_WIRE, WIRE_X, RED);
  if (lod > 1) {
    for (const [f, y] of LEDS) {
      disc(out, at(LED_X, y, f), ASIDE[2], ASIDE[0], LED_R, 6, LED, -2);
    }
  }
};

export const body = (out: number[], lod: Lod) => {
  fore(out, lod);
  if (lod) {
    block(out, 0, RAIL, matt(DARK), 0);
  }
  receiver(out, lod);
  const fine = lod ? GRIP : [GRIP[0], GRIP[3]];
  upright(out, fine, FINE.round[lod], 0.7, matt(POLYMER));
  skeleton(out, lod);
  if (lod) {
    strip(out, GUARD, GUARD_AT, polished(BLACKED));
    strip(out, TRIGGER, TRIGGER_AT, polished(BRIGHT));
    for (const e of EARS) {
      block(out, 0, e, forged(WORN));
    }
    wires(out, lod);
  }
};
