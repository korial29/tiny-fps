// What lies behind the pick: a field of stars deeper than the frame, faint clouds of dust in it,
// and each faction's drapery.
import { CLIMB } from './data';
import { fbm, rgbOf, smooth } from './noise';

export interface Sky {
  /** Draws the stars seen after climbing `climb` (0 to 1), at `t` seconds for their twinkle. */
  draw(g: CanvasRenderingContext2D, climb: number, t: number): void;
}

/** A small seeded random, 0 to 1. */
const dice = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
  return (seed >>> 0) / 4294967296;
};

export const createSky = (w: number, h: number): Sky => {
  const roll = dice(2112);
  const tall = h * (1 + CLIMB);
  const tints = ['#ffffff', '#cfdcff', '#ffe2c4', '#9fb4e8'];
  const stars = Array.from({ length: Math.round((w * tall) / 520) }, () => {
    const near = roll() ** 5;
    return {
      x: roll() * w,
      y: roll() * tall,
      // The near ones are brighter and slide past faster.
      near,
      glow: 0.18 + 0.5 * roll() * roll() + 0.6 * near,
      tint: tints[Math.floor(roll() * tints.length)],
      beat: 0.4 + roll() * 1.7,
      phase: roll() * 6.3,
    };
  });
  // The dust, baked small and drawn large.
  const dust = document.createElement('canvas');
  dust.width = Math.ceil(w / 4);
  dust.height = Math.ceil(tall / 4);
  const d = dust.getContext('2d');
  if (d) {
    const img = d.createImageData(dust.width, dust.height);
    for (let j = 0; j < dust.height; j++) {
      for (let i = 0; i < dust.width; i++) {
        const v = smooth(0.5, 0.85, fbm(i / 34, j / 26, 4, 77, 4));
        img.data.set([40 + 30 * v, 44 + 26 * v, 110, 110 * v], (j * dust.width + i) * 4);
      }
    }
    d.putImageData(img, 0, 0);
  }
  return {
    draw(g, climb, t) {
      g.fillStyle = '#020308';
      g.fillRect(0, 0, w, h);
      const rise = climb * h * CLIMB;
      g.imageSmoothingEnabled = true;
      g.drawImage(dust, 0, rise * 0.7 - (tall - h), w, tall);
      for (const s of stars) {
        const y = (s.y + rise * (0.75 + 0.5 * s.near)) % tall;
        if (y >= h) {
          continue;
        }
        g.globalAlpha = Math.min(1, s.glow * (0.82 + 0.18 * Math.sin(t * s.beat + s.phase)));
        g.fillStyle = s.tint;
        const big = s.near > 0.72 ? 2 : 1;
        g.fillRect(Math.floor(s.x), Math.floor(y), big, big);
        if (s.near > 0.9) {
          g.globalAlpha *= 0.4;
          g.fillRect(Math.floor(s.x) - 2, Math.floor(y), 6, 1);
          g.fillRect(Math.floor(s.x), Math.floor(y) - 2, 1, 6);
        }
      }
      g.globalAlpha = 1;
    },
  };
};

/** A cloth hung in the dark, in a faction's colour: folds, and ragged edges lost in the black. */
export const createDrape = (w: number, h: number, colour: string, seed: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w);
  canvas.height = Math.ceil(h);
  const g = canvas.getContext('2d');
  if (!g) {
    return canvas;
  }
  const img = g.createImageData(canvas.width, canvas.height);
  const [r, gr, b] = rgbOf(colour);
  for (let j = 0; j < canvas.height; j++) {
    const v = j / h;
    for (let i = 0; i < canvas.width; i++) {
      const u = i / w;
      const bend = fbm(u * 2.2, v * 1.7, 1, seed, 2);
      const fine = fbm(u * 5 + bend * 2, v * 2.4, 2, seed + 5, 3);
      // Folds falling aslant, wide and narrow in turn: a slow swell up to a sharp crest, then the
      // dark of the next fold's hollow.
      const lie = u * 3.4 + v * 1.5 + bend * 3.2 + fine * 0.55;
      const pleat = (x: number) => {
        const k = x - Math.floor(x);
        return k < 0.8 ? (k / 0.8) ** 1.6 : 1 - smooth(0.8, 1, k);
      };
      const fold = 0.72 * pleat(lie) + 0.28 * pleat(lie * 2.3 + fine * 1.6);
      const out = Math.hypot((u - 0.5) * 2, (v - 0.46) * 1.75) + (bend - 0.5) * 0.7;
      // Gone before the canvas's own edges, whatever the folds do.
      const side = smooth(0, 0.2, u) * smooth(0, 0.2, 1 - u);
      const light = (0.04 + 0.86 * fold ** 1.5) * (1 - smooth(0.45, 1.05, out)) * side;
      const crest = Math.max(0, fold - 0.78) * 260 * (1 - smooth(0.3, 0.85, out));
      const o = (j * canvas.width + i) * 4;
      img.data.set([r + crest, gr + crest, b + crest, 200 * light], o);
    }
  }
  g.putImageData(img, 0, 0);
  return canvas;
};
