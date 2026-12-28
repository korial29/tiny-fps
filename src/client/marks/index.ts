// The marks shots leave on the world (the user, 2026-12-28): a scorch once a ball's glow has cooled,
// chips and dents, soot round an explosion, by the material struck. A lazy chunk, loaded behind the
// loading bar when the Details option asks for marks (Renderer.marks()): Low never fetches it.
import type { World } from '../../shared/world';
import type { MarkBudget } from '../details/data';
import type { Targets } from '../render/types';
import { drive } from '../render/tasks';
import { createBook } from './book';
import type { Book } from './book';
import { indexed } from './faces';
import type { Faces, Run } from './faces';
import { createMarkPass } from './pass';
import type { MarkPass } from './pass';

export type Laid = MarkPass & { book: Book };

/** Metres round the map's boxes that shots may still mark. */
const ROUND = 6;

/** The rectangle of the ground shots can reach: the map's boxes and its relief's bound. */
const areaOf = ({ def }: World): number[] => {
  const [x0, z0, x1, z1] = def.brushes.reduce(
    (a, b) => [
      Math.min(a[0], b.min[0]),
      Math.min(a[1], b.min[2]),
      Math.max(a[2], b.max[0]),
      Math.max(a[3], b.max[2]),
    ],
    [Infinity, Infinity, -Infinity, -Infinity],
  );
  return [x0 - ROUND, z0 - ROUND, x1 + ROUND, z1 + ROUND];
};

/** The index of each level already made: a change of Details in play builds it once. */
const made = new WeakMap<Float32Array, Promise<Faces>>();

/** The marks of a match on `world`, `budget` of them, on the faces `runs` of its drawn vertices `level`; indexed in slices, linked here. */
export const createMarks = async (
  gl: WebGL2RenderingContext,
  world: World,
  target: Pick<Targets, 'layers'>,
  level: Float32Array,
  runs: readonly Run[],
  budget: MarkBudget,
): Promise<Laid> => {
  let faces = made.get(level);
  if (!faces) {
    made.set(level, (faces = drive(indexed(level, runs, areaOf(world)))));
  }
  const book = createBook(world, level, await faces, budget);
  const pass = createMarkPass(gl, world, book, target);
  return { ...pass, book };
};
