import {
  CLEAR_SKY,
  EASE,
  FOG_AT,
  FY_LAND,
  GLOW,
  HAZE,
  HEAD,
  LIGHT,
  PIXEL_LIGHT,
  PIXEL_OUT,
  SHADE,
  SPECS,
  SPEC_OF,
  SUN,
  VISION_HEAD,
  VISION_PIXEL,
} from './pieces';
import { MIRROR_NEAR } from './frag';
import { DULL } from '../../hulk/paint';

/**
 * The land's shader code that the simple program of a level's small detail (detail/flat.ts) takes
 * as it is. Handed to it by the renderer, so that the program can come in a level's own chunk
 * (Decor.city) without a symbol of the shader going across chunks.
 */
export const FLAT_PIECES = {
  CLEAR_SKY,
  DULL,
  EASE,
  FOG_AT,
  FY_LAND,
  GLOW,
  HAZE,
  HEAD,
  LIGHT,
  MIRROR_NEAR,
  PIXEL_LIGHT,
  PIXEL_OUT,
  SHADE,
  SPECS,
  SPEC_OF,
  SUN,
  VISION_HEAD,
  VISION_PIXEL,
};

/** The code `flatFrag()` is handed (FLAT_PIECES). */
export type FlatPieces = typeof FLAT_PIECES;
