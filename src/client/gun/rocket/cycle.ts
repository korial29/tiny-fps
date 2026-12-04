// How the rocket launcher's drum and rockets move: from PlayerState's volley to where each one is. No DOM.
import { ROCKET_LOAD, ROCKET_MAX, ROCKET_TUBES } from '../../../shared/rocket/constants';
import type { PlayerState } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { clamp } from '../loft';
import { DRUM, P, REACH, SIXTH } from './constants';

const ease = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The steps of a load, as shares of it: the drum turns a sixth, then the trough's rocket slides into
 * the barrel that came round, ramming home at `home`, and the one behind it comes up the trough.
 */
export const LOAD_STEPS = { turn: [0.04, 0.46], slide: [0.4, 0.8], home: 0.8, follow: [0.62, 1] };
/** How far past its stop the drum goes before it settles, as a share of a turn. */
const OVER = 0.07;

/** What the drum shows. */
export interface Cycle {
  /** How far it has turned toward the next barrel, 0 to 1. */
  turn: number;
  /**
   * Where each barrel's rocket has its nose (ahead of the collar's back face; undefined: an empty
   * barrel). Barrel 0 is the one last loaded, under the trough before the turn; the turn takes each to the place of
   * the next and brings barrel 5 to the trough.
   */
  reach: (number | undefined)[];
  /** The noses of the rockets in the trough. */
  trough: number[];
  /** Nothing moves and the drum is full. */
  still: boolean;
  /** The blow of a rocket rammed home, 1 at its peak, and the drum's twist on the gun. */
  jolt: number;
  twist: number;
}

const turnAt = (u: number) => {
  const [a, b] = LOAD_STEPS.turn;
  return ease(span(u, a, b)) + OVER * Math.sin(Math.PI * span(u, b - 0.06, b + 0.1));
};

type Load = Pick<PlayerState, 'id' | 'rockets' | 'tubes' | 'loading'>;
/**
 * What a player's last look at the drum saw: the barrels loaded and how far the load under way was
 * (`u`), so that a volley let go half way through one carries on from there (`from`), and how many
 * barrels it emptied.
 */
const seen = new Map<
  number,
  { rockets: number; tubes: number; u: number; gone: number; from: number }
>();

/** The drum of a launcher with `rockets` left and `tubes` loaded, `u` through the next load (-1 none); a launch just emptied `gone` barrels and found a load begun, `from` of it done. */
export const cycleAt = (rockets: number, tubes: number, u: number, gone = 0, from = 0): Cycle => {
  const going = u >= 0 && u < 1;
  const loaded = gone ? 0 : Math.min(Math.max(tubes, 1), rockets);
  /** A step of the load from where the launch found it. */
  const on = (step: (u: number) => number) => {
    const was = from > 0 ? Math.min(step(from), 1) : 0;
    return going ? was + (1 - was) * step(u) : 0;
  };
  const turn = on(turnAt);
  // The trough holds what the drum does not.
  const spare = rockets > ROCKET_TUBES - gone;
  const { slide, follow, home } = LOAD_STEPS;
  const nose = lerp(
    REACH.next,
    REACH.loaded,
    on(v => span(v, slide[0], slide[1]) ** 1.5),
  );
  const reach = Array.from({ length: ROCKET_TUBES }, (_, i) => {
    if (i < gone) {
      // Emptied: another comes up from inside the collar, if there is one for it.
      const t = ease(span(u, 0.35 + 0.06 * i, 0.7 + 0.06 * i));
      const back = rockets >= ROCKET_TUBES - i && t > 0;
      const f = back ? lerp(REACH.inside, REACH.seated, t) : undefined;
      return i == ROCKET_TUBES - 1 && rockets ? Math.max(f ?? REACH.inside, nose) : f;
    }
    if (i < loaded) {
      return REACH.loaded;
    }
    if (rockets - loaded < ROCKET_TUBES - i) {
      return undefined;
    }
    return i == ROCKET_TUBES - 1 && going ? Math.max(REACH.seated, nose) : REACH.seated;
  });
  const trough: number[] = [];
  if (spare) {
    if (nose < REACH.seated) {
      trough.push(nose);
    }
    const up = on(v => ease(span(v, follow[0], follow[1])));
    if (going && up > 0 && rockets > ROCKET_TUBES + 1) {
      trough.push(lerp(REACH.next - 0.3, REACH.next, up));
    }
  }
  const [a, b] = LOAD_STEPS.turn;
  return {
    turn,
    reach,
    trough,
    still: !going && tubes < 2 && rockets > ROCKET_TUBES,
    jolt: going ? clamp(1 - Math.abs(u - home - 0.02) / 0.09) : 0,
    twist: going ? Math.sin(Math.PI * span(u, a, b)) : 0,
  };
};

/** The drum at rest, full. */
export const REST = cycleAt(ROCKET_MAX, 0, -1);

/** The drum of the player `p`, from his volley. */
export const cycleOf = (p: Load): Cycle => {
  const [rockets, tubes, loading] = [p.rockets ?? ROCKET_MAX, p.tubes ?? 0, p.loading ?? 0];
  const was = seen.get(p.id) ?? { rockets, tubes, u: 0, gone: 0, from: 0 };
  let { gone, from } = was;
  if (tubes || !loading) {
    [gone, from] = [0, 0];
  } else if (was.tubes) {
    // As many as left the bag: the sixth of a full drum flies as it loads, `tubes` still at five;
    // none does when he puts the launcher away. Not told what he carries, as many as were loaded.
    const left =
      p.rockets === undefined
        ? was.tubes
        : Math.min(Math.max(was.rockets - rockets, 0), ROCKET_TUBES);
    [gone, from] = [left, left > was.tubes ? 0 : was.u];
  }
  // Nothing to load: the last rocket is in its barrel, or the drum is full.
  const on = loading > 0 && (tubes ? tubes < Math.min(rockets, ROCKET_TUBES) : true);
  const u = on ? 1 - loading / ROCKET_LOAD : -1;
  seen.set(p.id, { rockets, tubes, u: Math.max(u, 0), gone, from });
  return cycleAt(rockets, tubes, u, gone, from);
};

/** Where the nose of barrel `i`'s rocket is in the gun's space, the drum turned by `turn`, `f` ahead. */
export const rocketAt = (i: number, turn: number, f: number): Vec3 => {
  const a = DRUM.feed - SIXTH * (i + turn);
  return P(DRUM.ring * Math.cos(a), f, DRUM.ring * Math.sin(a));
};
