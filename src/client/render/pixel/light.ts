// The pixel mode's light by variant (options/light.ts): today's steps (data.ts), or a trial's finer ones
// (2026-12-29: a better picture, not a stronger pixel-art look). bands.ts writes them into the scene's
// twins and edges.ts into the occlusion as they are compiled: a variant is other text, no more programs
// and no uniform, and today's text is the one from before it.
import type { LightName } from '../../options/light';
import { AO_STEPS, BANDS, BAND_LIFT, BAND_SHADOW } from './data';

/** What a finer light steps besides the sun, in place of AMBIENT_STEPS, FILL_BANDS, GLOW_STEPS and the skin's planes. */
export interface Fine {
  /**
   * The sun's cosine times `gain` before it is cut: today's exposure, whose lift took the place of a
   * band. It rises from nothing up to `toe`: today a face lit by under a tenth stays in the shadow band,
   * and in finer bands a carved face the sun grazes (Seraphfall's pillars) showed its triangles as wedges.
   */
  gain: number;
  toe: number;
  ambient: number;
  fill: number;
  glow: number;
  /** The sun's cosine from which skin takes the whole of its lit share, half of it under; `blend`: rising evenly to it. */
  skin: number;
  /** Each step's edge blended over a pixel of the picture (pxw() in bands.ts), and the skin's planes over a range. */
  blend: boolean;
}

/** The cel shading's numbers: the lit bands, what lifts them, the ambient's share in the shadow band. */
export interface Cel {
  bands: number;
  lift: number;
  shadow: number;
  fine?: Fine;
}
export const PIXEL_CEL: Cel = { bands: BANDS, lift: BAND_LIFT, shadow: BAND_SHADOW };

/** The soft light's reads for the occlusion: 8 left echoes of an edge on a flat wall, 16 drew no better. */
export const FINE_TAPS = 12;

/** The soft occlusion's numbers (edges.ts). */
export interface Occlusion {
  /** Its flat steps; 0: none, even. */
  steps: number;
  /** Texture reads a pixel, on a spiral; AO_SAMPLES on two rings when absent. */
  taps?: typeof FINE_TAPS;
  /** The share under which nothing is shaded, and as much under the whole: what today's two steps round off, a faint dirt on flat walls when even. */
  toe?: number;
}

export interface Light {
  cel: Cel;
  ao: Occlusion;
}

export const LIGHT_STEPS: Record<LightName, Light> = {
  today: { cel: PIXEL_CEL, ao: { steps: AO_STEPS } },
  moderate: {
    cel: {
      bands: 7,
      lift: 0.5,
      shadow: BAND_SHADOW,
      fine: { gain: 1.12, toe: 0.25, ambient: 4, fill: 5, glow: 4, skin: 0.2, blend: false },
    },
    ao: { steps: 4 },
  },
  soft: {
    cel: {
      bands: 32,
      lift: 0.5,
      shadow: BAND_SHADOW,
      fine: { gain: 1.12, toe: 0.25, ambient: 8, fill: 9, glow: 8, skin: 0.35, blend: true },
    },
    ao: { steps: 0, taps: FINE_TAPS, toe: 0.08 },
  },
};
