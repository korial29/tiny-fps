// `threat` whole (docs/CAVES.md "Scenes"): the rock comes down on the way he came by (rockfall/; the user, 2026-12-31), then
// the guards' part as it was (threat.ts), on its own clock.
import { MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { createDust, createFire } from '../rockfall/dust';
import { fallsOf } from '../rockfall/fall';
import { BEFORE, DUCKS, LEAD, ROCK, SHAKES, TURNS } from './blast.data';
import { PLACES, createThreat } from './threat';
import { MIDDLE, STANDS } from './threat.data';
import { through } from './track';
import type { Act, View } from './types';

/** The first shot at `t`, he being at `him`. */
export const blastSeen = (t: number, him: Vec3 = [...STANDS]): View => {
  const [ahead, aside, up, high, fov] = through(BEFORE, t);
  const side = him[2] < MIDDLE ? 1 : -1;
  const round = ROCK.round * Math.abs(him[2] - MIDDLE);
  const at: Vec3 = [him[0] + ahead, him[1] + up, him[2] + side * (aside + round)];
  const to = [ROCK.x, him[1] + high, MIDDLE + ROCK.aside * (him[2] - MIDDLE)];
  let [a, b] = [0, 0];
  for (const [from, by, dies] of SHAKES) {
    const w = t < from ? 0 : by * Math.exp(-dies * (t - from));
    a += w * Math.sin(47 * (t - from));
    b += w * Math.sin(61 * (t - from));
  }
  const [dx, dy, dz] = to.map((c, i) => c - at[i]);
  return {
    at,
    yaw: Math.atan2(-dx, -dz) + a,
    pitch: Math.atan2(dy, Math.hypot(dx, dz)) + b,
    roll: 0.5 * a,
    fov,
  };
};

/** Him as it goes off behind him: he turns to it, low. */
const startled = (t: number, me: PlayerState): PlayerState => {
  const [chief] = PLACES;
  const from = Math.atan2(me.x - chief.at[0], me.z - chief.at[2]);
  const turn = Math.atan2(me.x - ROCK.x, me.z - MIDDLE) - from;
  const [k] = through(TURNS, t);
  return {
    ...me,
    yaw: from + k * Math.atan2(Math.sin(turn), Math.cos(turn)),
    pitch: 0.3 * k,
    ...(t > DUCKS[0] && t < DUCKS[1] ? { mode: MODE.CROUCH } : {}),
  };
};

export const createBlast = (world: World): Act => {
  const guards = createThreat(world);
  const falls = fallsOf();
  const [fire, dust] = [createFire(falls), createDust(falls)];
  return {
    view: (t, me) =>
      t < LEAD ? blastSeen(t, me && [me.x, me.y, me.z]) : guards.view!(t - LEAD, me),
    self: (t, me) => (t < LEAD ? startled(t, me) : guards.self!(t - LEAD, me)),
    // At rest meanwhile, as they have stood since he saw them.
    direct: (t, others, me) => guards.direct!(Math.max(0, t - LEAD), others, me),
    draw(show) {
      if (show.tracer) {
        fire(show.tracer.rockets, show.t);
      }
      dust(show.v, show.eye, show.t);
      guards.draw({ ...show, t: Math.max(0, show.t - LEAD) });
    },
  };
};
