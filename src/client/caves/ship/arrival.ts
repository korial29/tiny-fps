// The ship coming for him, at any moment since the call (arrival.data.ts): over the jungle, braking nose up, round over the
// clearing, down on its feet, its ramp. As in its leaving (flight.ts) its way is drawn and its hull follows its engines late.
import type { CavesWire } from '../../../shared/caves/state';
import type { CavesDef } from '../../../shared/caves/types';
import { ROLE } from '../../../shared/kit';
import { TICK_HZ } from '../../../shared/constants/core';
import { ease, span } from '../../shape/ease';
import { through } from '../cast/track';
import {
  ARRIVES,
  BLOWS,
  CRUISE,
  FOLLOW,
  HOVER,
  LANDS,
  LEGS_BEAR,
  LEGS_OUT,
  LEVELS,
  POWER,
  RAMP_FALLS,
  SHAKES,
  SMOOTH,
} from './arrival.data';
import type { Arrival } from './arrival.data';
import { mannerOf, off, offStand, pushAt, unrest } from './flight';
import { SPIN } from './flight.data';
import type { Berth, Motion } from './index';
import { blownBy } from './wash';

type Stand = CavesDef['ship'];

/** How the ship of `role` comes down. */
export const arrivalOf = (role: number) =>
  ARRIVES[role === ROLE.HUNTER ? 'hunter' : role === ROLE.NINJA ? 'ninja' : 'gear'];

/**
 * The seconds since it was on its way (CavesWire.came) on the page's own clock `t`, led by the snapshots' count: undefined until it. What is drawn and
 * what is heard have one each, told of the same frames. A page that comes late, or back, is at once where the host is.
 */
export const createSince = () => {
  let [last, since]: [number, number | undefined] = [0, undefined];
  return (now: CavesWire | undefined, t: number): number | undefined => {
    if (!now) {
      return since;
    }
    if (!now.came) {
      return (since = undefined);
    }
    const [at, dt] = [now.came / TICK_HZ, Math.max(0, t - last)];
    last = t;
    if (since === undefined) {
      return (since = at);
    }
    since += dt;
    const gap = at - since;
    // Its count stops once it stands (LAND.LONG).
    if (at < LANDS.done || gap > 0) {
      since += Math.abs(gap) > FOLLOW.off ? gap : gap * Math.min(1, dt * FOLLOW.fast);
    }
    return since;
  };
};

/** The rotors' turns over an idle ship's by `s`: at the power it hangs on, then dying down. */
const moreTurns = (full: number, s: number): number => {
  const long = POWER.idle - POWER.till;
  const u = span(s, POWER.till, POWER.idle);
  return (
    (POWER.share * full - SPIN.idle) * (Math.min(s, POWER.till) + (long * (1 - (1 - u) ** 3)) / 3)
  );
};

/** What pushes it round `s` (flight.ts pushAt()), evened: its way is a chain of keys, and its hull is not to feel each. */
const pushed = (a: Arrival, yaw: number, s: number) => {
  const all = SMOOTH.map(d => pushAt(a, yaw, s + d));
  const mean = (k: 'ahead' | 'right' | 'turn') => all.reduce((m, p) => m + p[k], 0) / all.length;
  return { ahead: mean('ahead'), right: mean('right'), turn: mean('turn') };
};

/** It at `s` seconds since the call, on the page's clock `t` for its rotors. */
export const arriveAt = (
  stand: Stand,
  s: number,
  role: number,
  t = s,
): { berth: Berth; motion: Motion } => {
  const m = mannerOf(role);
  const turns = SPIN.idle * t + moreTurns(m.spin.full, s);
  if (s >= LANDS.done) {
    return { berth: { at: stand.at, yaw: stand.yaw }, motion: { ramp: 1, turns } };
  }
  const a = arrivalOf(role);
  const { hull, pods, hunt } = m;
  const [x, y, z] = through(a.way, s);
  const brakes = ease(span(s, CRUISE.from, CRUISE.to));
  const up = 1 - ease(span(s, HOVER.ends, LANDS.touch + 0.1));
  const loose = ease(span(s, HOVER.from, HOVER.to)) * up;
  const flies = brakes * up;
  const leans =
    flies * (LEVELS.least + (1 - LEVELS.least) * ease(span(y, LEVELS.low, LEVELS.full)));
  const n = (k: number, at = s) => unrest(at * hunt.rate, hunt.seed + 1.9 * k);
  const was = pushed(a, stand.yaw, s - hull.lag);
  const next = pushed(a, stand.yaw, s + pods.lead);
  const [lr, lp] = through(a.lets, s);
  const down = Math.max(0, s - LANDS.touch);
  const rocks = Math.exp(-a.rock.dies * down);
  const rock = (k: number) => rocks * Math.sin(6.283 * a.rock.rate * k * down);
  const shake =
    m.rumble *
    (1 - ease(span(s, LANDS.touch, LANDS.touch + SHAKES))) *
    (1 + 1.5 * rocks * +(down > 0));
  const pitch =
    lp +
    a.rock.pitch * rock(1) +
    shake * unrest(8.3 * s, 0.7) -
    CRUISE.nose * (1 - brakes) -
    leans * hull.nose * Math.tanh(was.ahead / 20) +
    1.2 * loose * hunt.lean * n(0);
  const roll =
    lr +
    a.rock.roll * rock(0.71) +
    shake * unrest(7.1 * s, 2.9) +
    leans * (hull.bank * Math.tanh(was.right / 20) - a.swing * Math.tanh(was.turn / 1.5)) +
    1.5 * loose * hunt.lean * n(1);
  // Its low side never through the ground: it stands on the side that is down.
  const tipped = (m.stands.x * off(roll) + m.stands.z * off(pitch)) * (1 - ease(span(y, 0, 1.2)));
  const push =
    flies * pods.push * Math.tanh(next.ahead / 16) + 2.6 * loose * hunt.lean * n(0, s + 0.14);
  const twist = flies * pods.twist * Math.tanh(next.turn / 1.6) + 1.3 * loose * hunt.lean * n(2);
  const berth: Berth = {
    at: [
      stand.at[0] + x + loose * hunt.drift * n(3),
      stand.at[1] + y + tipped + 0.6 * loose * hunt.drift * n(4) * ease(span(y, 0.3, 1.5)),
      stand.at[2] + z + loose * hunt.drift * n(5),
    ],
    yaw: stand.yaw + through(a.heading, s)[0] + 0.7 * loose * hunt.lean * n(6),
    pitch,
    roll,
  };
  return {
    berth,
    motion: {
      ramp: through(RAMP_FALLS, s)[0],
      legs: {
        out: span(s, ...LEGS_OUT),
        fold: 0,
        bears: ease(span(s, ...LEGS_BEAR)),
        hull: offStand(stand, berth),
      },
      turns,
      tilt: [push - twist, push + twist],
    },
  };
};

/** What it blows off the clearing as it nears the ground, till its rotors idle. */
export const washOf = (stand: Stand, role: number) => {
  const { way } = arrivalOf(role);
  return blownBy(stand, {
    at: s => through(way, s),
    power: s => 1 - ease(span(s, BLOWS.falls, BLOWS.off)),
    ...BLOWS,

    ...mannerOf(role).wash,
  });
};
