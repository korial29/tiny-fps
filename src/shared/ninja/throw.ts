// The ninja's throws (the user, 2026-12-03: natural, not mechanical): a click winds the throw up and
// the projectile leaves at the end of the wind-up (constants.ts BOMB_WIND and the others), aimed
// where the look is on that step, for the host and the predicting client alike. Called by gun.ts's
// step for the hands that throw; no DOM, no Node API.
//
// `charge` counts the wind-up, 1 on the click's step up to the weapon's wind, then the release; 0
// when none is under way. `burst` names what is wound while it runs (0 a throw of the weapon in
// hand, SMOKE_MARK a smoke bomb with the bombs in hand, STREAM_MARK the next shuriken of a held
// stream, the kit's `burst` a volley of shuriken), and
// after the release counts the volley left. Both are on the wire (protocol.ts `charge`),
// so the predictor replays a wind-up from the host's snapshot and both see where the hand is.
//
// A bomb's throw charges (the user, 2026-12-10): its wind-up stops at the cock (cockOf()) while its
// key is held, `charge` counting on up to BOMB_CHARGE; let go, `burst` takes LOOSE_MARK and `cool`
// counts the whip (whipOf()) down to the release, which leaves at the speed of the charge (flingOf()).
// A tap lets go at the cock, so it leaves at the end of the wind-up as before, at NADE_SPEED.
import { NADE, NADE_COOL, NADE_HOLD, NADE_SPEED } from '../constants/guns';
import { STRIKE } from '../gun/strike';
import type { Strike } from '../gun/strike';
import type { Kit } from '../kit';
import { KEY } from '../types';
import type { Input, PlayerState } from '../types';
import type { World } from '../world';
import {
  BOMB_CHARGE,
  BOMB_FLING,
  BOMB_WHIP,
  BOMB_WIND,
  FAN_GAP,
  FAN_SPREAD,
  HOOK_WIND,
  SHURIKEN,
  SHURIKEN_COOL,
  SHURIKEN_FAN,
  SHURIKEN_STREAM,
  SHURIKEN_WIND,
  SMOKE,
  SMOKE_WHIP,
  SMOKE_WIND,
} from './constants';
import { casting } from './hook';

/** The hands that throw, as gun.ts numbers them: the rail gun's, the rifle's and the pistol's slots. */
export const HAND = { HOOK: 2, BOMB: 3, SHURIKEN: 4 } as const;

/** `burst` while a smoke bomb is wound up with the bombs in hand. */
export const SMOKE_MARK = 1;
/** `burst` while the next shuriken of a held stream is wound up (shorter: SHURIKEN_STREAM). */
export const STREAM_MARK = 2;
/** `burst`'s bit once a bomb's throw is let go: its whip runs (`cool`) to the release. */
export const LOOSE_MARK = 2;

/** The ticks from the click to the release of a throw from `hand`, `burst` its mark. */
export const windOf = (hand: number, burst = 0): number =>
  hand == HAND.HOOK
    ? HOOK_WIND
    : hand == HAND.SHURIKEN
      ? burst == STREAM_MARK
        ? SHURIKEN_STREAM
        : SHURIKEN_WIND
      : burst & SMOKE_MARK
        ? SMOKE_WIND
        : BOMB_WIND;

/** Whether the bomb's throw `p` winds up is a smoke bomb. */
export const smoking = (p: PlayerState): boolean => !!((p.burst ?? 0) & SMOKE_MARK);

/** The ticks of a bomb's whip, from the cocked arm to the release, `burst` its marks. */
export const whipOf = (burst: number): number => (burst & SMOKE_MARK ? SMOKE_WHIP : BOMB_WHIP);

/** The tick of a bomb's wind-up where the arm is cocked, held there while its key is. */
export const cockOf = (burst: number): number => windOf(HAND.BOMB, burst) - whipOf(burst);

/** How far a bomb's throw wound up to `charge` is charged: 0 a tap, 1 held BOMB_CHARGE ticks. */
export const drawnOf = (charge: number, burst: number): number => {
  const k = cockOf(burst);
  return Math.min(1, Math.max(0, (charge - k) / (BOMB_CHARGE - k)));
};

/** The speed (m/s) a bomb's throw wound up to `charge` leaves at: NADE_SPEED to BOMB_FLING. */
export const flingOf = (charge: number, burst: number): number =>
  NADE_SPEED + (BOMB_FLING - NADE_SPEED) * drawnOf(charge, burst);

/**
 * The tick a bomb's wind-up is at, as the arm draws it: the charge's up to the cock, held there,
 * then the whip's as `cool` runs it down.
 */
export const windTick = (p: PlayerState): number => {
  const b = p.burst ?? 0;
  const k = cockOf(b);
  return b & LOOSE_MARK ? k + whipOf(b) - p.cool : Math.min(p.charge ?? 0, k);
};

/** Drops a throw being wound up, or a fan under way, spending nothing more. */
export const dropThrow = (p: PlayerState) => {
  [p.charge, p.burst] = [0, 0];
};

/** Starts the wind-up of a throw marked `mark` (see the head of the file). */
const wind = (p: PlayerState, mark: number): Strike => {
  [p.charge, p.burst] = [1, mark];
  return STRIKE.NONE;
};

/** The next of a fan of shuriken under way (`burst` of them left). */
const next = (p: PlayerState): Strike => {
  p.burst!--;
  p.shots = (p.shots + 1) & 255;
  p.ammo--;
  p.mag!--;
  p.power = SHURIKEN;
  p.cool = p.burst ? FAN_GAP : Math.min(15, SHURIKEN_COOL * 2);
  return STRIKE.SHOT;
};

/**
 * How far off the look the shot `p` has just thrown leaves, yaw: a volley's first down the look, the
 * next two each side. Only a volley's shots leave a `cool` (next()): a single throw's is all in the
 * wind-up of the next (release()).
 */
export const fanOf = (p: PlayerState): number =>
  p.sided && p.power === SHURIKEN && p.cool ? ([-1, 1, 0][p.burst ?? 0] ?? 0) * FAN_SPREAD : 0;

/** The release at the end of the wind-up: what leaves, and its ammunition spent. */
const release = (p: PlayerState, i: Input, hand: number, load: number): Strike => {
  if (hand == HAND.BOMB) {
    if (p.burst! & SMOKE_MARK) {
      // The smoke bomb: its launcher's cool runs from here, as a grenade's (gun.ts).
      p.nades!--;
      [p.lob, p.cool, p.power] = [NADE_COOL, NADE_HOLD, SMOKE];
    } else {
      // The explosive one has no cool: the next has to come out of the pouch (the reload).
      p.rifle!--;
      p.clip!--;
      p.power = NADE;
    }
    p.burst = 0;
    p.shots = (p.shots + 1) & 255;
    return STRIKE.NADE;
  }
  if (p.burst && p.burst != STREAM_MARK) {
    return next(p);
  }
  p.shots = (p.shots + 1) & 255;
  // The next one released a cool after this one when FIRE is held: its wind-up overlaps the cool.
  p.ammo--;
  p.mag!--;
  [p.power, p.cool] = [SHURIKEN, Math.max(0, SHURIKEN_COOL - SHURIKEN_STREAM)];
  // With no cool left the next wind-up starts on this very step: a held stream keeps its cadence.
  p.burst = 0;
  if (!p.cool && i.keys & KEY.FIRE && load > 1) {
    [p.charge, p.burst] = [1, STREAM_MARK];
  }
  return STRIKE.SHOT;
};

/**
 * One step of a bomb's wind-up (see the head of the file): on to the cock, held there while its key
 * is, then let go; the release once the whip is over, at the charge's speed (`fling`).
 */
const bombing = (p: PlayerState, i: Input, load: number): Strike => {
  const b = p.burst ?? 0;
  if (b & LOOSE_MARK) {
    if (p.cool) {
      return STRIKE.NONE;
    }
    p.fling = flingOf(p.charge!, b);
    p.charge = 0;
    return release(p, i, HAND.BOMB, load);
  }
  if (p.charge! >= cockOf(b) && !(i.keys & (b & SMOKE_MARK ? KEY.SPECIAL : KEY.FIRE))) {
    [p.burst, p.cool] = [b | LOOSE_MARK, whipOf(b)];
    return STRIKE.NONE;
  }
  p.charge = Math.min(p.charge! + 1, BOMB_CHARGE);
  return STRIKE.NONE;
};

/**
 * One step of the ninja's throwing hand `hand` (HAND), after gun.ts has run the cool, the reload
 * and the swap: winds a throw up on a click (FIRE; SPECIAL a smoke bomb with the bombs, a volley with
 * the shuriken, the kusarigama's hook), releases it at the end, and throws the rest of a volley. Busy hands or a
 * reload under way drop a wind-up (a smoke bomb only busy hands, as it is thrown during a reload).
 */
export const throwing = (
  p: PlayerState,
  i: Input,
  hand: number,
  kit: Kit,
  busy: boolean,
  w: World,
): Strike => {
  if (hand == HAND.HOOK) {
    return casting(p, i, busy, w);
  }
  const load = hand == HAND.SHURIKEN ? (p.mag ?? 0) : (p.clip ?? 0);
  const ready = !busy && !p.reload && load > 0;
  if (p.charge) {
    const smoke = hand == HAND.BOMB && smoking(p);
    if (smoke ? busy || !p.nades : !ready) {
      dropThrow(p);
      return STRIKE.NONE;
    }
    if (hand == HAND.BOMB) {
      return bombing(p, i, load);
    }
    if (++p.charge <= windOf(hand, p.burst)) {
      return STRIKE.NONE;
    }
    p.charge = 0;
    return release(p, i, hand, load);
  }
  // A fan under way goes on while the weapon is ready; the bombs have none.
  if (hand == HAND.BOMB || !ready) {
    p.burst = 0;
  }
  if (p.burst) {
    return p.cool ? STRIKE.NONE : next(p);
  }
  if (hand == HAND.BOMB && i.keys & KEY.SPECIAL && !busy && p.nades && !p.lob) {
    return wind(p, SMOKE_MARK);
  }
  if (hand != HAND.BOMB && i.keys & KEY.SPECIAL && ready && !p.cool) {
    return wind(p, kit.burst ?? SHURIKEN_FAN);
  }
  if (i.keys & KEY.FIRE && ready && !p.cool) {
    return wind(p, 0);
  }
  return STRIKE.NONE;
};
