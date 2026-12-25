// What the ninja wears on his pelvis and his neck, on the others' runners (draw.ts): the kunai, the
// buckle and the cloth of his belt, and the cloth round his neck.
import { kit } from '../classes/kit';
import { HEAD_SCALE } from '../hair/constants';
import { JOINT as J } from '../rig';
import { LIMB } from '../../shared/types';
import type { Dress } from './types';

export const worn = ({ out, r, s, lod, gpu, build, rigid, livery }: Dress) => {
  const [at, q] = [s.pos[J.PELVIS], s.rot[J.PELVIS]];
  rigid(`blades ${build} ${lod > 2}`, at, q, (o, a, t) =>
    kit.ninja.blades(o, a, t, build, lod > 2),
  );
  if (lod) {
    // The belt's buckle, near and close (ninja/buckle.ts).
    const fine = lod > 2;
    rigid(`buckle ${build} ${fine}`, at, q, (o, a, t) => kit.ninja.buckle(o, a, t, build, fine));
  }
  // The neck goes with a head cut off.
  if (r.cut?.limb !== LIMB.HEAD) {
    const level = Math.min(lod, 2);
    // Hers is his, smaller: placed so on the GPU, made so in the frame's vertices.
    const small = build ? HEAD_SCALE : 1;
    rigid(
      `scarf ${level}`,
      s.pos[J.NECK],
      s.rot[J.NECK],
      (o, a, t) => kit.ninja.scarf(o, a, t, level, gpu ? 1 : small),
      small,
    );
  }
  // In deathmatch the tabard is his player's colour with his belly plates (deathmatch/livery.ts).
  const color = livery.breast ? livery.plate : undefined;
  kit.ninja.drape(out, s, build, r.t, Math.hypot(r.p.vx, r.p.vz), color, lod);
};
