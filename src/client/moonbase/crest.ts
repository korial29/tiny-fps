// Who holds a base (the user, 2026-12-23: the official emblems of the game's classes, in place of
// red's ram and blue's falcon): the faction's emblem as a statue on each plinth by the hall's door,
// facing it, over the plinth and not collided; and outdoors a banner either side of the dome's
// door, hung off its drum in the team's colour. The emblems are emblem/'s; this places them, in
// red's frame.
import { CRATES } from '../../shared/moonbase';
import { banner } from '../emblem/banner';
import type { Crest } from '../emblem/crests';
import { statue } from '../emblem/statue';
import { CX, CZ, R } from './constants';
import { ASIDE, BANNER, CLOTHS, OFF, STATUE } from './data';
import { inside } from './kit';

/** Adds a team's two statues and two banners for its faction `role` (ROLE; nobody, nothing) before red's door. */
export const crest = (o: number[], [role]: Crest, team: number) => {
  if (role === undefined) {
    return;
  }
  [-1, 1].forEach((side, k) => {
    const { min, max } = CRATES[k];
    inside(o, () =>
      statue(o, {
        role,
        foot: [(min[0] + max[0]) / 2, max[1], (min[2] + max[2]) / 2],
        yaw: 0,
        scale: STATUE,
      }),
    );
    // The way out from the drum there: outdoors, so with its true normals.
    const th = side * Math.asin(ASIDE / R);
    const r = R + OFF;
    banner(o, {
      role,
      cloth: CLOTHS[team],
      top: [CX + Math.sin(th) * r, BANNER.top, CZ - Math.cos(th) * r],
      yaw: -th,
      width: BANNER.width,
      height: BANNER.height,
      reach: OFF,
    });
  });
};
