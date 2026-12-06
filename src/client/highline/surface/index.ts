// Highline's surfaces (ids.ts): their texture array, made once a layer at a time, and the remap of
// the city's vertices from the shared layers onto them.
import { TEX } from '../../../shared/types';
import { STRIDE } from '../../mesh';
import { casing, lid } from './casing';
import { podium, roof, wall, type Layer } from './concrete';
import { curtain } from './glass';
import { ARCH, HS, SURFACES } from './ids';
import { deck, paint, steel, tread } from './metal';

/** Each surface's generator, in the order of SURFACES. */
const MAKE: Layer[] = [wall, roof, podium, curtain, steel, tread, paint, deck, casing, lid];

let made: Uint8ClampedArray | undefined;
let done = 0;

/** Makes the next layer of surfaces(): true while there are more. A step of a warm-up (render/shots.ts). */
export const surfacing = (): boolean => {
  made ??= new Uint8ClampedArray(SURFACES.length * HS * HS * 4);
  if (done < MAKE.length) {
    MAKE[done](made, done * HS * HS * 4);
    done++;
  }
  return done < MAKE.length;
};

/** All the surfaces, RGBA, layer after layer, rows bottom up: the upload of a texture array. */
export const surfaces = (): Uint8ClampedArray => {
  while (surfacing()) {}
  return made!;
};

/** A face counts as a floor when its normal points this far up. */
const FLOOR = 0.9;

/**
 * The city's vertices `v` (in the format of mesh.ts) moved onto Highline's surfaces, in place: the
 * concrete onto the walls, or the roofs where it faces up; the glass onto the curtain wall; the
 * steel onto painted steel, or tread plate (ids.ts) where it faces up and `floors` (the brushes, which are
 * stood on; not the dressing's beams); the paint onto painted plates, or a painted floor where it faces up.
 * Vertices already on a surface of their own (the podium, the plant's casing) are left as they are.
 */
export const surface = (v: number[], floors: boolean): number[] => {
  for (let i = 0; i < v.length; i += STRIDE) {
    const up = v[i + 4] > FLOOR;
    const l = v[i + 8];
    v[i + 8] =
      l === TEX.CONCRETE
        ? up
          ? ARCH.ROOF
          : ARCH.WALL
        : l === TEX.GLASS
          ? ARCH.CURTAIN
          : l === TEX.STEEL
            ? up && floors
              ? ARCH.TREAD
              : ARCH.STEEL
            : l === TEX.PAINT
              ? up
                ? ARCH.DECK
                : ARCH.PAINT
              : l;
  }
  return v;
};
