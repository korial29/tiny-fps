// Who holds the landing's bunkers (the user, 2026-12-23): the defenders' banner on each one's sea
// front, in the middle, under the slit (data.ts BUNKER_BANNER). The sides swap between the rounds,
// and the banners with them: both teams' are built and kept on the GPU (render/store.ts) while the
// match loads, one piece for the two bunkers, and a frame only picks the holder's. Drawn only.
import { BUNKERS } from '../../shared/beachhead/frame';
import { FLOORS } from '../../shared/beachhead/ground';
import { banner } from '../emblem/banner';
import type { Crests } from '../emblem/crests';
import { CREST_CLOTHS } from '../landfall/data';
import { place } from '../mesh';
import type { Vec3 } from '../mesh';
import { ID, ORIGIN, mesh } from '../render/store';
import type { Draw, Pieces } from '../render/store';
import { BUNKER_BANNER } from './data';

/** Toward the sea, -x, as a player's yaw. */
const SEAWARD = Math.PI / 2;

/** The world's axes, as place() takes them: the banners are built where they hang. */
const STILL: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, -1],
];

/** The two bunkers' banners of the team `team` and its faction `role`, in the world. */
export const bannerPair = (role: number, team: number): number[] => {
  const { x, top, ...size } = BUNKER_BANNER;
  const o: number[] = [];
  BUNKERS.forEach(([bx, bz], k) =>
    banner(o, {
      ...size,
      role,
      cloth: CREST_CLOTHS[team],
      top: [bx + x, FLOORS[k] + top, bz],
      yaw: SEAWARD,
    }),
  );
  return o;
};

/** Builds the banners of `crests`, red's and blue's, and gives their drawer (Decor.held). */
export const bannersOf = (crests: Crests) => {
  const pairs = crests.map(([role], team): Draw | undefined =>
    role === undefined
      ? undefined
      : {
          m: mesh(`bunker banners ${team} ${role}`, o =>
            place(o, bannerPair(role, team), ORIGIN, STILL, [0, 0, 0], 1),
          ),
          q: ID,
          t: ORIGIN,
          k: 1,
          // Flat on the rock: no shadow worth a draw in each shadow map.
          s: true,
        },
  );
  return (pieces: Pieces, holder: number | undefined) => {
    const pair = holder === undefined ? undefined : pairs[holder];
    if (pair) {
      pieces.push(pair);
    }
  };
};
