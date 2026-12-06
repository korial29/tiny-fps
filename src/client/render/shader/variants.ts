import { TEX } from '../../../shared/types';
import { ROLE, rolesOf } from '../../../shared/kit';
import type { WorldDef } from '../../../shared/world';
import { FRAG } from './frag';
import { mirrors } from './mirrors';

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
) =>
  FRAG.replace(
    '\n',
    `\n#define ${kind}\n${moonly(def) ? '#define MOON\n' : ''}${def.scenery === 'seraph' ? '#define SERAPH\n' : ''}${def.scenery === 'beach' && kind.startsWith('LAND') ? '#define BEACH\n' : ''}${printed(def) && kind.startsWith('LAND') ? '#define PRINTS\n' : ''}${kind.startsWith('LAND') && mirrors(def.brushes) ? '#define MIRROR\n' : ''}${rolesOf(def).includes(ROLE.NINJA) && kind != 'LAND' ? '#define NINJA\n' : ''}${sight ? '#define VISION\n' : ''}${townly(def) && kind.startsWith('LAND') ? '#define CITY\n' : ''}`,
  )
    .replace('//ROCK', rock && `if(abs(L-${TEX.ROCK}.)<.5)${rock}`)
    .replace('//GLAZE', kind.startsWith('LAND') ? glaze : '')
    .replace('//FOREST', kind.startsWith('LAND') ? forest : '')
    .replace('//MATTER', kind.startsWith('LAND') ? matter : '')
    .replace('//FADE', fade)
    .replace(/\/\/CITY_(\w+)/g, (_, k: string) =>
      kind.startsWith('LAND') ? (city?.[k.toLowerCase() as keyof CityGlsl] ?? '') : '',
    );

/** A map whose ground takes footprints (createPrints): Landfall's sand, the moon's regolith. */
export const printed = (def: Pick<WorldDef, 'scenery' | 'relief'>) =>
  !!def.relief && (def.scenery === 'beach' || def.scenery === 'moon');

/** A map with the moon's sky: its globe, stars and craters. Not the beach, whose sand is a relief too. */
export const moonly = (def: Pick<WorldDef, 'scenery' | 'seam' | 'relief'>) =>
  def.scenery === 'moon' || def.seam !== undefined || (!!def.relief && def.scenery !== 'beach');

/** A map drawn as the city (scene.ts town()): Highline and the test course, whose shader reads Highline's surfaces (CITY). */
export const townly = (def: Pick<WorldDef, 'scenery'>) =>
  def.scenery === undefined || def.scenery === 'city';
