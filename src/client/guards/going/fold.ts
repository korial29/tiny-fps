// The guards' chief falling in on himself as he is gone (docs/CAVES.md "He gets away"): all that is drawn of him, his flesh, his plates, his
// cloth and his halberd, goes toward one point, its width before its height. Nothing is built for it: the store's pieces are
// folded by the vertex shader (Draw.o), the frame's own vertices here.
import { STRIDE } from '../../mesh';
import type { Pieces } from '../../render/store';
import type { Out } from '../../verts';
import { room } from '../../verts';

/** The point (x, y, z) and how far toward it, 0 to 1: kept from frame to frame. */
const now = new Float32Array(4);

/** VERT's //CROWD on the caves (render/shader/vert.ts): FOLD has fold() called on every place. `Fd`: as `now`; none is all 0. */
export const FOLD_GLSL = `#define FOLD
uniform vec4 Fd;
void fold(){if(Fd.w>0.){P+=(Fd.xyz-P)*Fd.w*vec3(1,Fd.w,1);gl_Position=m*vec4(P,1);}}
`;

/** Folds what was drawn of him, `out` from `from` on and `pieces` from `first` on, `k` of the way to (x, y, z). */
export const foldIn = (
  out: Out,
  from: number,
  pieces: Pieces | undefined,
  first: number,
  [x, y, z]: readonly number[],
  k: number,
): void => {
  if (k <= 0) {
    return;
  }
  [now[0], now[1], now[2], now[3]] = [x, y, z, k];
  const a = room(out, 0);
  const tall = k * k;
  for (let i = from; i < out.length; i += STRIDE) {
    a[i] += (x - a[i]) * k;
    a[i + 1] += (y - a[i + 1]) * tall;
    a[i + 2] += (z - a[i + 2]) * k;
  }
  for (let i = first; pieces && i < pieces.length; i++) {
    pieces[i].o = now;
  }
};
