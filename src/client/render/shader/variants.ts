import { TEX } from '../../../shared/types';
import { ROLE, rolesOf } from '../../../shared/kit';
import type { WorldDef } from '../../../shared/world';
import { frag } from './frag';
import { mirrors } from './mirrors';
import { definesOf, printed } from '../scenery/registry';
import { BARE } from '../scene';
import type { Decor } from '../scene';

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
 * The scene's fragment shader for a program of `kind` on the map `def`: the defines of the map's
 * chunk (Decor.shader of `d`, render/scenery/registry.ts) around the program's own, and the map's
 * chunk's GLSL (Decor) at its places.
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
  d: Decor = BARE,
) => {
  /** The map's own program (LAND and its variants), not what moves on it. */
  const land = kind.startsWith('LAND');
  return frag(d)
    .replace(
      '\n',
      `\n#define ${kind}\n${definesOf(def, land, false, d)}${printed(def, d) && land ? '#define PRINTS\n' : ''}${land && mirrors(def.brushes) ? '#define MIRROR\n' : ''}${rolesOf(def).includes(ROLE.NINJA) && kind != 'LAND' ? '#define NINJA\n' : ''}${sight ? '#define VISION\n' : ''}${definesOf(def, land, true, d)}`,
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
