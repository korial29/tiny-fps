// The anti-aliasing passes' chunk (Renderer.aa(), loaded on the first FXAA or SMAA): the pass of a
// mode for a renderer's targets, made once per renderer and mode.
import type { Offscreen } from '../targets';
import type { Smooth } from '../types';
import { createFxaa } from './fxaa';
import { createSmaa } from './smaa';

const made = new WeakMap<Offscreen, Map<string, Smooth>>();

/** The pass of `mode` ('fxaa' or 'smaa') over T's pictures, linked again after a lost context. */
export const smoother = (gl: WebGL2RenderingContext, T: Offscreen, mode: 'fxaa' | 'smaa') => {
  let mine = made.get(T);
  if (!mine) {
    made.set(T, (mine = new Map()));
  }
  let s = mine.get(mode);
  if (!s) {
    const epoch = () => T.resets;
    mine.set(mode, (s = mode === 'fxaa' ? createFxaa(gl, epoch) : createSmaa(gl, epoch)));
  }
  return s;
};
