// The map's brushes as they are drawn, in the vertex format of mesh.ts: the palette of their tints,
// their faces and the city round them. Shared by the renderer (scene.ts) and by Highline's chunk
// (highline.ts), which imports no more of the renderer than this.
import type { World } from '../../shared/world';
import { tints } from '../../shared/world';
import { skyline } from '../city/skyline';
import { deepen } from '../city/street';
import type { Vec3 } from '../mesh';
import { MAX_TINTS } from './constants';

/** The tints of a world's textures (tints()): the shader's palette, MAX_TINTS at most. */
export const palette = ({ def }: Pick<World, 'def'>): Vec3[] => tints(def).slice(0, MAX_TINTS);

/** The corners of a face's two triangles, as [along p, along q] picks of its min or max. */
export const CORNERS = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 0],
  [1, 1],
  [0, 1],
];

/**
 * The faces of every brush as triangles in the vertex format of mesh.ts: the top gets the brush's
 * top texture, every other face its side texture. Texture coordinates are world metres on the face
 * (x, z on horizontal faces; z, y on faces facing x; x, y on faces facing z), so a texture runs on
 * across neighbouring brushes. A face another brush covers flush is not built, nor is the bottom
 * of a brush at or under the kill floor: nothing is seen from there. A brush's light is packed
 * with its palette index as 2 * index + 1: the light is 1 (the daylight is in the shader), and
 * the shader takes the index from floor(w / 2). The brushes before `from` are left out (drawn
 * bevelled by highline/bevel.ts).
 */
export const level = (world: World, from = 0): number[] => {
  const { brushes, floor } = world.def;
  const out: number[] = [];
  const keys = palette(world).map(String);
  brushes.forEach((b, bi) => {
    if (b.ghost || bi < from) {
      return;
    }
    const light = 1 + 2 * Math.max(0, keys.indexOf(`${b.tint}`));
    for (let a = 0; a < 3; a++) {
      const [p, q] = [(a + 1) % 3, (a + 2) % 3];
      const [du, dv] = a == 0 ? [2, 1] : a == 1 ? [0, 2] : [0, 1];
      for (const up of [0, 1]) {
        const at = up ? b.max[a] : b.min[a];
        const covered = brushes.some(
          (c, j) =>
            j != bi &&
            !c.ghost &&
            (up ? c.min[a] : c.max[a]) == at &&
            c.min[p] <= b.min[p] &&
            c.max[p] >= b.max[p] &&
            c.min[q] <= b.min[q] &&
            c.max[q] >= b.max[q],
        );
        if (covered || (a == 1 && !up && b.min[1] <= floor)) {
          continue;
        }
        const n: Vec3 = [0, 0, 0];
        n[a] = up ? 1 : -1;
        for (const [i, j] of CORNERS) {
          const v: Vec3 = [0, 0, 0];
          [v[a], v[p], v[q]] = [at, (i ? b.max : b.min)[p], (j ? b.max : b.min)[q]];
          out.push(...v, ...n, v[du], v[dv], a == 1 && up ? b.top : b.side, light);
        }
      }
    }
  });
  return out;
};

/** The world as it is drawn: its buildings down to the street, and a city around them. The physics knows only `world`. */
export const city = (world: World): World => ({
  ...world,
  def: { ...world.def, brushes: [...deepen(world.def), ...skyline(world.def)] },
});
