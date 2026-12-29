// `threat` (docs/CAVES.md "Scenes"): the Dictator's guards come out of the clearing's clefts and round him, and their
// chief tells him it ends here. The room's own guards stand where it leaves them (threat.data.ts).
import { GUARD } from '../../../shared/caves/data';
import type { Choice, PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { setChief } from '../../guards/state';
import { CLOSE, NEAR } from '../../render/constants';
import type { Runner } from '../../soldier/types';
import { castKin } from '../../survival/crawler/kin';
import { arms } from '../../weapons/kit';
import { GUARDS, HOST_LOOK, KIN, on } from './host';
import { FACED, SHOTS, WAYS } from './threat.data';
import { through } from './track';
import type { Act, View } from './types';

const LOOK: Choice = { ...HOST_LOOK, role: GUARD.role };
const RGB = [1, 1, 1];

/** The guard `i` at `t`, his halberd in both hands. */
export const guardAt = (i: number, t: number): PlayerState => ({
  ...on(GUARDS[i], WAYS[i], t),
  ...{ blade: true, wield: true, halberd: true, shots: 0 },
});

/** The camera at `t`: its shots cut from one to the next. */
export const seenAt = (t: number): View => {
  const shot = SHOTS.reduce((a, b) => (b[0][0] <= t ? b : a));
  const [x, y, z, yaw, pitch, fov] = through(shot, t);
  return { at: [x, y, z], yaw, pitch, roll: 0, fov };
};

export const createThreat = (world: World): Act => {
  castKin(KIN);
  setChief(GUARDS[0]);
  const looks = new Map(GUARDS.map(id => [id, LOOK]));
  const book = new Map<number, Runner>();
  return {
    view: seenAt,
    // He stands where he came in, seen from behind the chief.
    self: (t, me) => (t >= FACED ? me : undefined),
    draw({ v, pieces, eye, t, dt }) {
      const men = GUARDS.map((_, i) => guardAt(i, t));
      arms.animate(book, men, dt, world, undefined, [], undefined, looks);
      for (const p of men) {
        const d = Math.hypot(...([p.x - eye[0], p.y - eye[1], p.z - eye[2]] as Vec3));
        arms.soldier(v, book.get(p.id)!, RGB, d < CLOSE ? 3 : +(d < NEAR), false, false, pieces);
      }
    },
  };
};
