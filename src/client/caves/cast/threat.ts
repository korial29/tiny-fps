// `threat` (docs/CAVES.md "Scenes"): the Dictator's guards come out of the clearing's clefts and round him, and their
// chief tells him it ends here. The room's own guards stand where it leaves them (threat.data.ts).
import { GUARD } from '../../../shared/caves/data';
import type { Choice, PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';
import { eyeHeight } from '../../../shared/physics';
import type { Vec3 } from '../../mesh';
import { LEVEL, THREAT } from '../../guards/data/threat';
import { STAND } from '../../guards/data/carry';
import { trackOf } from '../../guards/keys';
import { CLOSE, NEAR } from '../../render/constants';
import type { Runner } from '../../soldier/types';
import { castKin } from '../../survival/crawler/kin';
import { arms } from '../../weapons/kit';
import { GUARDS, HOST_LOOK, KIN, on } from './host';
import { speaking } from './speech';
import { BEHIND, FACED, SHOTS, STANDS, STOPS, WAYS } from './threat.data';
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

const [, CHIEF_X, , CHIEF_Z] = WAYS[0].at(-1)!;

/** The way he looks from `me` to see the chief: a yaw. */
const toChief = ([x, , z]: Vec3): number => Math.atan2(x - CHIEF_X, z - CHIEF_Z);

/** The camera at `t`, he being at `him`: its shots cut from one to the next. */
export const seenAt = (t: number, him: Vec3 = [...STANDS]): View => {
  if (t >= FACED) {
    const [past, side, up, off, pitch, fov] = through(BEHIND, t);
    const yaw = toChief(him);
    // Along the line from him to the chief, and to its right.
    const [f, r] = [
      [-Math.sin(yaw), -Math.cos(yaw)],
      [Math.cos(yaw), -Math.sin(yaw)],
    ];
    const [x, z] = [CHIEF_X + past * f[0] + side * r[0], CHIEF_Z + past * f[1] + side * r[1]];
    const back = Math.atan2(x - him[0], z - him[2]);
    return { at: [x, him[1] + up, z], yaw: back - off, pitch, roll: 0, fov };
  }
  const shot = SHOTS.reduce((a, b) => (b[0][0] <= t ? b : a));
  const [x, y, z, yaw, pitch, fov] = through(shot, t);
  return { at: [x, y, z], yaw, pitch, roll: 0, fov };
};

const LOOKS = new Map(GUARDS.map(id => [id, LOOK]));

/** The guards of `book` at `t`, `dt` seconds on: their ways, what each does with his halberd as he stops, and their eyes on `him`. */
export const threaten = (
  book: Map<number, Runner>,
  t: number,
  dt: number,
  world?: World,
  him?: Vec3,
): PlayerState[] => {
  const men = GUARDS.map((_, i) => guardAt(i, t));
  men.forEach(({ id }, i) => {
    const b = book.get(id)?.bearing;
    if (b) {
      b.act = { track: ACTS[i], at: t - STOPS[i] };
    }
  });
  arms.animate(book, men, dt, world, undefined, [], undefined, LOOKS);
  for (const { id } of men) {
    book.get(id)!.watch = him;
  }
  book.get(men[0].id)!.acted = speaking(t);
  return men;
};

export const createThreat = (world: World): Act => {
  castKin(KIN);
  const book = new Map<number, Runner>();
  let his: Vec3 | undefined;
  return {
    view: (t, me) => seenAt(t, me && [me.x, me.y, me.z]),
    // He stands where he came in, seen from behind the chief, face to face with him.
    self(t, me) {
      his = [me.x, me.y + eyeHeight(me), me.z];
      return t >= FACED ? { ...me, yaw: toChief([me.x, me.y, me.z]), pitch: 0 } : undefined;
    },
    draw({ v, pieces, eye, t, dt }) {
      // They look into the camera, which is in his place until he is seen himself (the user, 2026-12-30: "he must look at us").
      const men = threaten(book, t, dt, world, t < FACED ? seenAt(t).at : his);
      for (const p of men) {
        const d = Math.hypot(...([p.x - eye[0], p.y - eye[1], p.z - eye[2]] as Vec3));
        arms.soldier(v, book.get(p.id)!, RGB, d < CLOSE ? 3 : +(d < NEAR), false, false, pieces);
      }
    },
  };
};
