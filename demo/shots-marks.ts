// The marks of shots (src/client/marks/) for the page scripts/shots/ drives: laid by a camera's own
// script (Fly.marks) through the renderer's own call, aged past their coming in. A tree from before
// them draws the bare world, the base to compare with.
import type * as Data from '../src/client/details/data';
import type * as Types from '../src/client/marks/types';
import type { Marks } from '../src/client/marks/types';
import type { Renderer } from '../src/client/render';
import { basis } from '../src/client/mesh';
import { ray } from '../src/shared/world';
import type { World } from '../src/shared/world';
import { had } from './had';
import type { Cam, Config, Fly, Vec3 } from './shots-types';

const { DETAIL_OF } = had(
  import.meta.glob<typeof Data>('../src/client/details/data.ts', { eager: true }),
);
const { STRUCK } = had(
  import.meta.glob<typeof Types>('../src/client/marks/types.ts', { eager: true }),
);

/** Seconds that outlive every mark: those of the camera before are gone. */
const GONE = 200;

/** The renderer's marks at Config.detail's level, High by default. */
export const markable = async (rd: Renderer, cfg: Config): Promise<Marks | undefined> =>
  DETAIL_OF && (await (rd as Partial<Renderer>).marks?.(levelOf(cfg)?.marks));

/** Config.detail's level; High's where the tree has none of that name (a --ref from before Ultra). */
const levelOf = (cfg: Config) => DETAIL_OF?.[cfg.detail ?? 'high'] ?? DETAIL_OF?.high;

/** The sun's light in the air, if the level has it: a tree from before has no such call. */
export const airy = async (rd: Renderer, cfg: Config) => {
  if (levelOf(cfg)?.shafts) {
    await (rd as Partial<Renderer>).shafts?.(true);
  }
};

/** The map's rain at the level's numbers (src/client/weather/); a tree from before it has none. */
export const rainy = (rd: Renderer, cfg: Config) =>
  (rd as Partial<Renderer>).rain?.(levelOf(cfg)?.rain);

/** The map's animals at the level's numbers (src/client/fauna/); a tree from before them has none. */
export const peopled = (rd: Renderer, cfg: Config) =>
  (rd as Partial<Renderer>).fauna?.(levelOf(cfg)?.fauna);

/** Lays the camera's own marks: each hit where a shot from its eye (or `from`'s) through that point of the frame lands. */
export const lay = (marks: Marks | undefined, world: World, cam: Cam & Fly, aspect: number) => {
  if (!marks || !STRUCK || !cam.marks) {
    return;
  }
  marks.update(GONE);
  const { hits, from = cam, age = 5 } = cam.marks;
  if (!('eye' in from)) {
    throw new Error('marks need a camera with an eye, or `from`');
  }
  const { eye, at, fov } = from;
  const d = at.map((c, i) => c - eye[i]);
  const [right, up, ahead] = basis(
    Math.atan2(-d[0], -d[2]),
    Math.atan2(d[1], Math.hypot(d[0], d[2])),
    0,
  );
  const tan = Math.tan((fov * Math.PI) / 360);
  for (const [by, x, y, size] of hits) {
    const way = ahead.map((c, i) => c + right[i] * x * tan * aspect + up[i] * y * tan);
    const l = Math.hypot(...way);
    const u = way.map(c => c / l) as Vec3;
    const t = ray(world, eye, u, 300) - 0.02;
    const p = eye.map((c, i) => c + u[i] * t) as Vec3;
    if (by === 'BOOM') {
      marks.boom(p, size ?? 2.2);
    } else {
      marks.hit(STRUCK[by], p, u, size);
    }
  }
  marks.update(age);
};
