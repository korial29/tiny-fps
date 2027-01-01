// The edges of energy of the Jarl's claws: their section, which the steel meets (claws.ts), and their shapes for the laser pass
// (blades.ts). Apart from his model, which his den's chunk does not need.
import type { Vec3 } from '../mesh';
import { ease } from '../shape/ease';
import { lens, pieces, worn } from '../guards/laser/shape';
import type { Place } from '../guards/laser/shape';
import { BLADES } from './data/claws';

/** A blade's back and edge at `t` down it, out from the hand, its half thickness, and where its steel ends and the energy of its edge begins. */
export const section = (t: number) => {
  const { x, tall, thick, steel } = BLADES;
  // A chisel's point: the back comes down to the edge over the last fifth.
  const tip = ease((t - 0.78) / 0.24);
  const h = tall * (1 - 0.18 * t);
  const edge = x - h / 2;
  const back = edge + h - h * tip * 0.94;
  return {
    back,
    edge,
    w: thick * (1 - 0.35 * t) * (1 - 0.9 * tip),
    lip: edge + (back - edge) * steel,
  };
};
const DOWN = [0, 0.1, 0.25, 0.45, 0.62, 0.8, 0.9, 1];
/** How far down a blade `t` is. */
export const downAt = (t: number) => BLADES.from - BLADES.long * t;
/** The energy of the right hand's three edges, in its frame, for their light (blades.ts): its bodies, its cores. */
export const edges = (): number[] => {
  const o: number[] = [];
  const row = (of: 'lip' | 'edge' | 'mid') =>
    DOWN.slice(1).map(t => {
      const s = section(t);
      return [of === 'mid' ? (s.lip + s.edge) / 2 : s[of], downAt(t)];
    });
  for (const z of BLADES.z) {
    lens(o, [[row('lip'), 0.004, 0], [row('mid'), 0.0045, 0.6], [row('edge'), 0.0006, 1]], z); // prettier-ignore
  }
  return o;
};
export const edgeCores = (): [Place, Place][] =>
  BLADES.z.flatMap(z => {
    const ts = [0.1, 0.35, 0.8, 0.99];
    const line = ts.map((t): Vec3 => {
      const { edge, lip } = section(t);
      return [edge + (lip - edge) * 0.25, downAt(t), z];
    });
    return pieces(worn(line, 0.4, 0, 1));
  });
