import type { TriOf } from './types';

/** A quad of 4 corners in order round it as the two triangles 0 1 2 and 0 2 3, each handed to `tri`. */
export const quadTris = <T>(p: T[], tri: TriOf<T>) => {
  tri(p[0], p[1], p[2]);
  tri(p[0], p[2], p[3]);
};
