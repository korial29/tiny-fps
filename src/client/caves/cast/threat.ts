// `threat` (docs/CAVES.md "Scenes"): the Dictator's guards come out of the clearing's clefts and round him, and their
// chief tells him it ends here. The room's own guards stand where it leaves them (threat.data.ts).
import { GUARD } from '../../../shared/caves/data';
import type { Choice, PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { LEVEL, THREAT } from '../../guards/data/threat';
import { STAND } from '../../guards/data/carry';
import { trackOf } from '../../guards/keys';
import { setChief } from '../../guards/state';
import { CLOSE, NEAR } from '../../render/constants';
import type { Runner } from '../../soldier/types';
import { castKin } from '../../survival/crawler/kin';
import { arms } from '../../weapons/kit';
import { GUARDS, HOST_LOOK, KIN, on } from './host';
import { FACED, SHOTS, STOPS, WAYS } from './threat.data';
import { through } from './track';
import type { Act, View } from './types';

const LOOK: Choice = { ...HOST_LOOK, role: GUARD.role };
const RGB = [1, 1, 1];
/** What each does as he stops: the chief threatens, his men level their points. */
const ACTS = [THREAT, LEVEL, LEVEL].map(keys => trackOf(keys, STAND));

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

const LOOKS = new Map(GUARDS.map(id => [id, LOOK]));

/** The guards of `book` at `t`, `dt` seconds on: their ways, and what each does with his halberd as he stops. */
export const threaten = (
  book: Map<number, Runner>,
  t: number,
  dt: number,
  world?: World,
): PlayerState[] => {
  const men = GUARDS.map((_, i) => guardAt(i, t));
  men.forEach(({ id }, i) => {
    const b = book.get(id)?.bearing;
    if (b) {
      b.act = { track: ACTS[i], at: t - STOPS[i] };
    }
  });
  arms.animate(book, men, dt, world, undefined, [], undefined, LOOKS);
  return men;
};

export const createThreat = (world: World): Act => {
  castKin(KIN);
  setChief(GUARDS[0]);
  const book = new Map<number, Runner>();
  return {
    view: seenAt,
    // He stands where he came in, seen from behind the chief.
    self: (t, me) => (t >= FACED ? me : undefined),
    draw({ v, pieces, eye, t, dt }) {
      const men = threaten(book, t, dt, world);
      for (const p of men) {
        const d = Math.hypot(...([p.x - eye[0], p.y - eye[1], p.z - eye[2]] as Vec3));
        arms.soldier(v, book.get(p.id)!, RGB, d < CLOSE ? 3 : +(d < NEAR), false, false, pieces);
      }
    },
  };
};
