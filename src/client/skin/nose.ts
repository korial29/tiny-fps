// The nose's underside: a cap of its own over the face, measured on the same reference head as relief.ts
// ("Realistic Human Face" by abuchufike3,
// https://sketchfab.com/3d-models/realistic-human-face-28abb9fc6605428cb1757561bf164558, CC-BY-4.0).
// The face's grid cannot fold under itself, so it has no nostrils; this cap is a height field seen
// from in front and below, which can. Blender cast rays into the reference along D at each point
// of an ellipse round the nose; the nostrils (some 11 mm deep there) are filled smooth, then sunk
// 3 mm and shaded. The face is sunk 3 mm under the cap's middle (relief.ts) and the cap's rim
// 4 mm under the face round it, so the two cross there and never lie on each other.

/** Depth along D, one byte a sample, ring by ring from the middle, each over a half turn from the top. */
const DEPTH =
  'ExMTExMTExMTExMTExMTDw8QEhMUFRYWFhYXFhYWDQ4PERMVGBscHBsbGRkYExMUExUZHSElJyckHxsaGxwcGxsdIictMDAvKiAdICIjJCQjJywzNzg4NjUgJCYoLCwqLDA2Oz4/PTgkKi0xNTk0MTU3PkNEQTkoMzk/REhBNjk7PUVIRDotQEdUZm9ZPj8/QUhKRzsxS1VmdXx9S0NDREZMRzw0VmFygIaFdUxJR0hLRz03YGx+jY+MfHZUTktLSD44a3eMnJqTgn17WlRSTUQ+doOfraabjIWDgGJcVUpFgZC0wLSilIuHg3RkWk5I';
/** How deep in a nostril's shadow (0 to 255), the same samples. */
const SHADOW =
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB0qa+DAAAAAAAAAAAAAD/I5ubmmwAAAAAAAAAAAADO5ubm3AAAAAAAAAAAAACK5ubm5gAAAAAAAAAAAAAAuObm4AAAAAAAAAAAAAAAALzmpQAAAAAAAAAAAAAAAAByAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
/**
 * The woman's depths and shadows, as DEPTH and SHADOW: rays cast into her carved face (face() in
 * head.ts, without capSink), her nostrils (NOSTRIL_F) sunk, the rest of the cap 4 mm under her face
 * (a script kept out of the repo, like the Blender ones).
 */
const SHADOW_F =
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABsAAAAAAAAAAAAAAAAAALQAAAAAAAAAAAAAAAAAJ+YAAAAAAAAAAAAAAAAAFuYAAAAAAAAAAAAAAAAAAOYA';
const DEPTH_F =
  'UlJSUlJSUlJSUlJSUlJSTk9PUFFRU1RUVFRUVFRUTE1OT1FTVVdXWFdXV1dXUFFSVFZZW11dXVxbWllZWVpeYmZnZmZlY2FfXVxbYmVrc3l7eXFuamdjYF5ea294g4qMioB5cmxoZGFgdHmGkpiYlIyEeHFsZ2RjfYSTnqGfmpKMf3Rwa2dlhY6fqKejnZaRhndyb2lojpipr6ymn5iUjHx1b2VrlqKytLCpoZmVj4J3bGNtnqu5ubOro5qWkYh6aWhwp7S/vreupZuXkox+b3NzrrzFw7uxp5yYk42Dd392tsPJyMG0qZ2Yk46IeoZ5';
const [RINGS, HALF] = [16, 15];
/** Metres per level, and the depth of level 0. */
const [STEP, T0] = [0.00025, -0.025];

const unit = (v: number[]) => v.map(c => c / Math.hypot(...v));
/** The cap's origin, the direction into the head it is seen along, and up its plane. */
const O = [0, 1.655, -0.1];
const D = unit([0, 0.45, 1]);
const W = unit([0, 1, -0.45]);
/** The ellipse's middle up the plane, and its half widths across, up and down. */
const C_W = 0.004;
const [A_U, A_UP, A_DN] = [0.021, 0.027, 0.011];

/** Out of the cap. */
export const NOSE_OUT = D.map(c => -c);

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(Math.max((v - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/** Her nostrils on her carved nose (face() in head.ts): the middle of one, x and y, and its half widths. */
export const NOSTRIL_F = [0.0058, 1.6497, 0.0032, 0.0022];
/** How far from the middle of her nearer nostril `p` is, in its half widths. */
export const nostrilF = (p: number[]) =>
  Math.hypot((Math.abs(p[0]) - NOSTRIL_F[0]) / NOSTRIL_F[2], (p[1] - NOSTRIL_F[1]) / NOSTRIL_F[3]);
/**
 * How far her face sinks at `p` under the nose's cap: only in her nostrils, where the cap shows; the
 * cap lies under her face round them. (His face sinks under the cap's whole middle, in relief.ts.)
 */
export const capSink = (p: number[]) => 0.0035 * (1 - smooth(0.9, 1.3, nostrilF(p)));

let tables: Uint8Array[] | undefined;

/**
 * The cap's rings from its middle out (the first a point), each `around` points round from the top
 * (even, at most 28): where it is, at rest, and how deep in a nostril's shadow (0 to 1). Close,
 * every ring; near, every other.
 */
export const noseCap = (close: boolean, fem = 0): { p: number[]; g: number }[][] => {
  tables ??= [DEPTH, SHADOW, DEPTH_F, SHADOW_F].map(s =>
    Uint8Array.from(atob(s), c => c.charCodeAt(0)),
  );
  const [depth, shadow] = fem ? [tables[2], tables[3]] : tables;
  const around = close ? 2 * (HALF - 1) : HALF - 1;
  const rings = close
    ? Array.from({ length: RINGS }, (_, j) => j)
    : [0, 2, 4, 6, 8, 10, 12, 14, 15];
  return rings.map(j =>
    Array.from({ length: around }, (_, i) => {
      const th = (2 * Math.PI * i) / around;
      // The sample on the half turn: mirrored across the middle.
      const k = Math.round((Math.min(th, 2 * Math.PI - th) / Math.PI) * (HALF - 1));
      const rho = j / (RINGS - 1);
      const u = A_U * rho * Math.sin(th);
      const w = C_W + rho * Math.cos(th) * (Math.cos(th) > 0 ? A_UP : A_DN);
      const t = T0 + depth[j * HALF + k] * STEP;
      return {
        p: [0, 1, 2].map(q => O[q] + (q == 0 ? u : 0) + W[q] * w + D[q] * t),
        g: shadow[j * HALF + k] / 255,
      };
    }),
  );
};
