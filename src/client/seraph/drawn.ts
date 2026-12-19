// Seraphfall's drawn strokes (data.ts, the user, 2026-12-19): its stone and its iron are drawn per
// pixel (glsl.ts), so their strokes are baked once when the map's chunk loads into a tile of their
// own (Decor.ink, `Ik`), which the stone's and the iron's branches of mt() read once a pixel.
// Red: the ashlar's ink, in the space of its blocks; green and blue: the iron's scratches and rust,
// in metres.
import { hash } from '../../shared/maths/hash';
import { chip, crack, ink, line, pack, streak } from '../drawn/stroke';
import type { Ink } from '../drawn/stroke';
import { CRACK } from '../drawn/data';
import {
  ASHLAR_MARKS,
  BLOCK_CRACK,
  BLOCK_MARKS,
  CARVED,
  INK_BLOCKS,
  INK_BLOCK,
  INK_COURSES,
  INK_IRON,
  INK_TILE,
  IRON_MARKS,
  JOINT,
  RUST_ACROSS,
  RUST_DRIP,
  RUST_LONG,
  SCRATCH,
} from './data';

/**
 * The ashlar's ink: in the tile, every block is BX texels long and every course CY high, its
 * joints on whole texels, as glsl.ts's STONY reads it (its course's stagger already in the shader's
 * place along the wall). A course's strokes stay within its own row: the next row up is the next
 * course, staggered elsewhere along the wall. Each course draws the bed joint at its foot, each
 * block the head joint at its left end; then a block's crack, chipped corners, drafted margin or
 * mason's mark by its own chances.
 */
export const ashlar = (s: number): Ink => {
  const k = ink(INK_TILE);
  const BX = INK_TILE / INK_BLOCKS;
  const CY = INK_TILE / INK_COURSES;
  const M = ASHLAR_MARKS;
  for (let j = 0; j < INK_COURSES; j++) {
    const y = j * CY;
    line(k, 0, y + 1, INK_TILE, y + 1, JOINT, s + j);
    for (let i = 0; i < INK_BLOCKS; i++) {
      const x = i * BX;
      const r = (q: number) => hash(i, j * 16 + q, s);
      line(k, x + 1, y + 2, x + 1 + 0.8 * (r(0) - 0.5), y + CY, JOINT, s + 40 + j * 16 + i, 0.9);
      if (r(1) < M.cracks) {
        // From its bed or its top, into the block, leaning either way.
        const up = r(2) < 0.6;
        const cx = x + 10 + (BX - 20) * r(3);
        const h = (up ? 1 : -1) * (Math.PI / 2 + 0.9 * (r(4) - 0.5));
        crack(
          k,
          cx,
          up ? y + 2.5 : y + CY - 1.5,
          h,
          M.crack * (0.6 + 0.4 * r(5)),
          CRACK,
          s + 900 + j * 16 + i,
        );
      }
      // Its four corners, each its own chance: a ragged spot knocked out just inside it.
      for (let c = 0; c < 4; c++) {
        if (r(6 + c) < M.chips) {
          const cx = c & 1 ? x + BX - 3 : x + 4;
          const cy = c & 2 ? y + CY - 2.5 : y + 3.5;
          chip(k, cx, cy, 1.6 + 1.2 * r(10 + c), s + 1400 + 4 * (j * 16 + i) + c, 0.85);
        }
      }
      if (r(14) < M.margins) {
        // The drafted margin: a faint line round the face, a few texels in.
        const m = M.margin;
        const [x0, x1, y0, y1] = [x + 1 + m, x + BX - m, y + 2 + m, y + CY - m];
        const sm = s + 2100 + 8 * (j * 16 + i);
        line(k, x0, y0, x1, y0, CARVED, sm, 0.55);
        line(k, x0, y1, x1, y1, CARVED, sm + 1, 0.55);
        line(k, x0, y0, x0, y1, CARVED, sm + 2, 0.55);
        line(k, x1, y0, x1, y1, CARVED, sm + 3, 0.55);
      } else if (r(15) < M.marks / (1 - M.margins)) {
        // A mason's mark: a small arrow cut in the face's middle.
        const mx = x + BX / 2 + 10 * (r(16) - 0.5);
        const my = y + CY / 2;
        const sm = s + 2900 + 4 * (j * 16 + i);
        line(k, mx, my - 6, mx, my + 6, CARVED, sm, 0.7);
        line(k, mx - 4, my + 2, mx, my + 6, CARVED, sm + 1, 0.7);
        line(k, mx + 4, my + 2, mx, my + 6, CARVED, sm + 2, 0.7);
      }
    }
  }
  return k;
};

/**
 * The iron's tile, INK_IRON metres a side (y up the iron): its scratches, short and mostly
 * level, and its rust running down from where water stood.
 */
export const iron = (s: number): { scratches: Ink; rust: Ink } => {
  const scratches = ink(INK_TILE);
  const rust = ink(INK_TILE);
  const T = INK_TILE / INK_IRON;
  for (let i = 0; i < IRON_MARKS.scratches; i++) {
    const x = INK_TILE * hash(i, 0, s);
    const y = INK_TILE * hash(i, 1, s);
    // Within 0.6 rad of level, either way along it.
    const h = 1.2 * (hash(i, 2, s) - 0.5) + (hash(i, 3, s) < 0.5 ? 0 : Math.PI);
    const l = T * (0.04 + 0.11 * hash(i, 4, s));
    line(
      scratches,
      x,
      y,
      x + Math.cos(h) * l,
      y + Math.sin(h) * l,
      SCRATCH,
      s + 10 + i,
      0.6 + 0.4 * hash(i, 5, s),
    );
  }
  for (let i = 0; i < IRON_MARKS.rust; i++) {
    const x = INK_TILE * hash(i, 6, s);
    const y = INK_TILE * hash(i, 7, s);
    const l = RUST_LONG * (0.5 + 0.5 * hash(i, 8, s));
    streak(
      rust,
      x,
      y,
      -Math.PI / 2,
      l,
      RUST_ACROSS * (0.6 + 0.4 * hash(i, 9, s)),
      RUST_DRIP,
      s + 500 + i,
    );
  }
  return { scratches, rust };
};

/**
 * The blocks' weathering, INK_BLOCK metres a side: hairline cracks wandering every way, chips
 * knocked out, and the claw chisel's worn marks, three to five short strokes side by side.
 */
export const weathering = (s: number): Ink => {
  const k = ink(INK_TILE);
  const T = INK_TILE / INK_BLOCK;
  const M = BLOCK_MARKS;
  for (let i = 0; i < M.cracks; i++) {
    const l = M.crack * (0.5 + 0.5 * hash(i, 3, s));
    crack(
      k,
      INK_TILE * hash(i, 0, s),
      INK_TILE * hash(i, 1, s),
      2 * Math.PI * hash(i, 2, s),
      l,
      BLOCK_CRACK,
      s + 10 + 3 * i,
    );
  }
  for (let i = 0; i < M.chips; i++) {
    chip(
      k,
      INK_TILE * hash(i, 4, s),
      INK_TILE * hash(i, 5, s),
      1.4 + 1.6 * hash(i, 6, s),
      s + 1000 + i,
      0.8,
    );
  }
  for (let i = 0; i < M.tools; i++) {
    const x = INK_TILE * hash(i, 7, s);
    const y = INK_TILE * hash(i, 8, s);
    // Steep, as a mason dresses a face: within 0.5 rad of upright.
    const h = Math.PI / 2 + (hash(i, 9, s) - 0.5);
    const l = T * (0.05 + 0.05 * hash(i, 10, s));
    const n = 3 + Math.floor(3 * hash(i, 11, s));
    for (let j = 0; j < n; j++) {
      const ox = x + 2.6 * j * Math.sin(h);
      const oy = y - 2.6 * j * Math.cos(h);
      line(
        k,
        ox,
        oy,
        ox + Math.cos(h) * l,
        oy + Math.sin(h) * l,
        CARVED,
        s + 2000 + 8 * i + j,
        0.5,
      );
    }
  }
  return k;
};

/** The tile glsl.ts reads (Ik): the ashlar's ink in red, the iron's scratches in green, its rust in blue, the blocks' weathering in alpha. */
export const drawnInk = (): Uint8ClampedArray => {
  const { scratches, rust } = iron(77);
  return pack([ashlar(31), scratches, rust, weathering(53)]);
};
