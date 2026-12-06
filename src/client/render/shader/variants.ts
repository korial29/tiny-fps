import { TEX } from '../../../shared/types';
import { ROLE, rolesOf } from '../../../shared/kit';
import type { WorldDef } from '../../../shared/world';
import { FRAG } from './frag';
import { mirrors } from './mirrors';
import { definesOf, printed } from '../scenery/registry';

/**
 * GLSL of the city's own surfaces (CITY), which Highline's chunk brings (Decor.city): each piece
 * goes where frag.ts names it (//CITY_HEAD after the noises, then the pixel's texel, the relief's
 * fade, the bumped normal and the highlight).
 */
export interface CityGlsl {
  head: string;
  pixel: string;
  relief: string;
  normal: string;
  spec: string;
}

/**
 * The scene's fragment shader for a program of `kind` on the map `def`: the registered sceneries'
 * defines (render/scenery/registry.ts) around the program's own, and the map's chunk's GLSL
 * (Decor) at its places.
 */
export const fragOf = (
  def: Pick<WorldDef, 'scenery' | 'seam' | 'relief' | 'helmets'> &
    Partial<Pick<WorldDef, 'brushes'>>,
  kind = 'LAND\n#define FLESH',
  rock = '',
  sight = false,
  glaze = '',
  forest = '',
  fade = '',
  matter = '',
  city?: CityGlsl,
) => {
  /** The map's own program (LAND and its variants), not what moves on it. */
  const land = kind.startsWith('LAND');
  return FRAG.replace(
    '\n',
    `\n#define ${kind}\n${definesOf(def, land)}${printed(def) && land ? '#define PRINTS\n' : ''}${land && mirrors(def.brushes) ? '#define MIRROR\n' : ''}${rolesOf(def).includes(ROLE.NINJA) && kind != 'LAND' ? '#define NINJA\n' : ''}${sight ? '#define VISION\n' : ''}${definesOf(def, land, true)}`,
  )
    .replace('//ROCK', rock && `if(abs(L-${TEX.ROCK}.)<.5)${rock}`)
    .replace('//GLAZE', land ? glaze : '')
    .replace('//FOREST', land ? forest : '')
    .replace('//MATTER', land ? matter : '')
    .replace('//FADE', fade)
    .replace(/\/\/CITY_(\w+)/g, (_, k: string) =>
      land ? (city?.[k.toLowerCase() as keyof CityGlsl] ?? '') : '',
    );
};
