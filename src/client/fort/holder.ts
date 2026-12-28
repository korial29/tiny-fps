// Who holds the fort (the user, 2026-12-23: the factions' emblems at their bases), drawn only: the
// statue of his emblem on the plinth in the yard's middle, his banners by the officer's door and
// inside the gate. None where no faction is told (emblem/crests.ts).
import type { Crests } from '../emblem/crests';
import { banner } from '../emblem/banner';
import { statue } from '../emblem/statue';
import { CREST_CLOTHS } from '../highline/data';

/** How bright they glow of themselves: a night's worth (CREST_LAMP is a day's). */
const GLOW = 0.34;

export const holder = (out: number[], [, [role]]: Crests) => {
  if (role === undefined) {
    return;
  }
  // The plinth is the block shared/fort/data.ts stands there, 1.2 m high; its emblem looks to the gate.
  statue(out, { role, foot: [-4, 1.2, -5], yaw: Math.PI, scale: 1.05, glow: GLOW });
  const cloth = CREST_CLOTHS[1];
  for (const x of [16, 22]) {
    banner(out, {
      role,
      cloth,
      top: [x, 6.3, -12.8],
      yaw: Math.PI,
      width: 1.5,
      height: 3.6,
      reach: 0.2,
      lamp: GLOW,
    });
  }
  banner(out, {
    role,
    cloth,
    top: [5.2, 5.2, 33.8],
    yaw: 0,
    width: 1.4,
    height: 3,
    reach: 0.2,
    lamp: GLOW,
  });
};
