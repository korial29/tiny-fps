// The game's own fighter in a monument's stand, whole: his skin, his armour and his weapon as a match draws him
// close up, at no one's place. The weapons' and the classes' chunks are in by then (scenery.ts).
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { rest, solve } from '../../rig';
import { scratch } from '../../verts';
import { arms } from '../../weapons/kit';
import type { Figure } from './data';

/** Nobody in the room has this id: his face and his gait's seed. */
const ID = -7;

/** His triangles at the level `lod`, STRIDE floats a point, metres of a man. */
export const modelOf = (f: Figure, lod: number): number[] => {
  const p: PlayerState = {
    ...STILL,
    ...{ id: ID, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true },
    ...(f.state as Partial<PlayerState>),
  } as PlayerState;
  const r = arms.createRunner(p, undefined, 0, { role: f.role, rank: 10 }, true, true);
  r.curls = [...f.curls];
  r.noCigar = true;
  const s = solve({ ...rest(), at: [0, 0, 0], yaw: 0, hips: [0, 0, 0], rot: f.rot });
  // Held still as one struck is (soldier/halt.ts): drawn on these very joints.
  r.halt = { left: 1, way: [0, 0], at: [0, 0, 0], s };
  // Into a Verts, never a plain array (docs/PERFORMANCE.md, rule 10): one array through soldier() as the map loaded
  // and the own hands, skin and armour took 12 ms of every frame of the match (2027-01-01).
  return scratch(v => {
    arms.soldier(v, r, [0.5, 0.5, 0.5], lod, false, true);
    return v.slice(0, v.length);
  });
};
