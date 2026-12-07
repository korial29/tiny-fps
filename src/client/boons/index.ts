// The two power-ups on the maps (docs/WEAPON.md, the user 2026-11-28): the double damage, a red
// crystal turning over its top, and the super armour, the armour's cuirass in gold, bigger.
import { tri } from '../flag/flag';
import { basis, dim, place, STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { armour } from '../render/props';
import { mesh } from '../render/store';
import type { Pieces } from '../render/store';
import { room } from '../verts';
import type { Out } from '../verts';

/** The super armour's gold, its grooves' and its inside's, for the armour's greens; its shield glows white-blue. */
const GOLD = [1.1, 0.72, 0.16];
const GOLD_GROOVE = [0.36, 0.22, 0.05];
const GOLD_INSIDE = [0.14, 0.09, 0.03];
const GOLD_EMBLEM = [1.2, 1.6, 2.4];
/** How much bigger than the armour. */
const BIG = 1.3;

let plated: { shell: number[]; shield: number[] } | undefined;
/** The armour's model recoloured: each green it is made of to its gold, the glowing shield last. */
const goldArmour = () => {
  if (plated) {
    return plated;
  }
  const model = armour().slice();
  // The armour's colours, in the order the cuirass is made: its green and its grooves, the
  // inside, and the shield last (glowing, layer -2).
  const tone = (r: number, g: number, b: number) =>
    g > 1 ? GOLD_EMBLEM : g > 0.5 ? GOLD : r + g + b > 0.25 ? GOLD_GROOVE : GOLD_INSIDE;
  let shield = model.length;
  for (let i = 0; i < model.length; i += STRIDE) {
    const [r, g, b] = tone(model[i + 6], model[i + 7], model[i + 9]);
    [model[i + 6], model[i + 7], model[i + 9]] = [r, g, b];
    shield = model[i + 8] === -2 ? Math.min(shield, i) : shield;
  }
  return (plated = { shell: model.slice(0, shield), shield: model.slice(shield) });
};

/** The gold shell on the GPU; its shield pulses in the frame. */
const plateMesh = () =>
  mesh('pickup-plate', out => {
    const { shell } = goldArmour();
    const a = room(out, shell.length);
    for (let i = 0; i < shell.length; i++) {
      a[i] = shell[i];
    }
    out.length = shell.length;
  });

/** A super armour at `at`: a gold cuirass, bigger than the armour, turning and bobbing over it, its white-blue shield pulsing. */
export const plate = (out: Out, at: Vec3, t: number, pieces?: Pieces) => {
  const { shell, shield } = goldArmour();
  const pos: Vec3 = [at[0], at[1] + 0.75 + 0.07 * Math.sin(t * 2.2 + at[0]), at[2]];
  if (pieces) {
    const half = t * 0.45;
    pieces.push({ m: plateMesh(), q: [0, Math.sin(half), 0, Math.cos(half)], t: pos, k: BIG });
  }
  const from = out.length;
  place(out, pieces ? shield : [...shell, ...shield], pos, basis(t * 0.9, 0), [0, 0, 0], BIG);
  dim(out, from, 0.75 + 0.25 * Math.sin(t * 3));
};

/** The double damage's red, its dark facets', and its glowing core's. */
const RED = [2.2, 0.18, 0.1];
const DARK = [0.5, 0.03, 0.02];
const CORE = [2.6, 0.9, 0.5];

/**
 * A double damage at `at`: two red crystals, one over the other, turning each its own way over
 * it, every other facet dark, glowing and pulsing; a white-hot core between them.
 */
export const fury = (out: Out, at: Vec3, t: number) => {
  const y = at[1] + 0.85 + 0.08 * Math.sin(t * 2.2 + at[0]);
  const from = out.length;
  const crystal = (c: Vec3, r: number, h: number, turn: number) => {
    const [a, , f] = basis(turn, 0);
    const rim = Array.from({ length: 6 }, (_, k): Vec3 => {
      const [s, q] = [Math.sin((k * Math.PI) / 3), Math.cos((k * Math.PI) / 3)];
      return [c[0] + r * (a[0] * s + f[0] * q), c[1], c[2] + r * (a[2] * s + f[2] * q)];
    });
    const [top, bottom]: Vec3[] = [
      [c[0], c[1] + h, c[2]],
      [c[0], c[1] - h, c[2]],
    ];
    rim.forEach((p, k) => {
      const n = rim[(k + 1) % 6];
      tri(out, top, n, p, k % 2 ? RED : DARK);
      tri(out, bottom, p, n, k % 2 ? DARK : RED);
    });
  };
  crystal([at[0], y + 0.2, at[2]], 0.17, 0.24, t * 1.3);
  crystal([at[0], y - 0.2, at[2]], 0.17, 0.24, -t * 1.3);
  crystal([at[0], y, at[2]], 0.07, 0.1, t * 3);
  for (let i = out.length - 12 * 3 * STRIDE; i < out.length; i += STRIDE) {
    const a = room(out, 0);
    [a[i + 6], a[i + 7], a[i + 9]] = CORE;
  }
  dim(out, from, 0.8 + 0.2 * Math.sin(t * 5));
};
