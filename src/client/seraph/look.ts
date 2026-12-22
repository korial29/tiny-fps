// What every Seraphfall brings to the renderer besides its scenery, hand-made, generated or the
// tactics' open one: its materials and the tiles they read, its sky and its motes.
import type { Decor } from '../render';
import { createMotes } from '../seraph-sky/motes';
import { SERAPH_SHADER } from '../seraph-sky/shader';
import { drawnInk } from './drawn';
import { MATTER } from './glsl';
import { grain } from './grain';

export const look = (): Omit<Decor, 'land'> => {
  // The stone's and the iron's drawn strokes (drawn.ts, 2026-12-19), which glsl.ts reads.
  const ink = drawnInk();
  return {
    sky: [],
    matter: MATTER,
    grain: grain(),
    ink,
    motes: createMotes,
    shader: SERAPH_SHADER,
  };
};
