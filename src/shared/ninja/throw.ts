// The ninja's throws (the user, 2026-12-03: natural, not mechanical): a click winds the throw up and
// the projectile leaves at the end of the wind-up (constants.ts KUNAI_WIND and the others), aimed
// where the look is on that step, for the host and the predicting client alike. Called by gun.ts's
// step for the hands that throw; no DOM, no Node API.
//
// `charge` counts the wind-up, 1 on the click's step up to the weapon's wind, then the release; 0
// when none is under way. `burst` names what is wound while it runs (0 a throw of the weapon in
// hand, SMOKE_MARK a smoke bomb with the kunai in hand, STREAM_MARK the next shuriken of a held
// stream, the kit's `burst` a fan of shuriken, SPIKE_VOLLEY one of bo-shuriken), and
// after the release counts the volley or the fan left. Both are on the wire (protocol.ts `charge`),
// so the predictor replays a wind-up from the host's snapshot and both see where the hand is.
// A later charged kunai (hold to charge) would grow the kunai's wind-up here.
import { NADE_COOL, NADE_HOLD } from '../constants/guns';
import { STRIKE } from '../gun/strike';
import type { Strike } from '../gun/strike';
import type { Kit } from '../kit';
import { KEY } from '../types';
import type { Input, PlayerState } from '../types';
import {
  FAN_GAP,
  FAN_SPREAD,
  KUNAI,
  KUNAI_WIND,
  SHURIKEN,
  SHURIKEN_COOL,
  SHURIKEN_FAN,
  SHURIKEN_STREAM,
  SHURIKEN_WIND,
  SMOKE_WIND,
  SPIKE,
  SPIKE_VOLLEY,
  SPIKE_WIND,
} from './constants';

/** The hands that throw, as gun.ts numbers them: the rail gun's, the rifle's and the pistol's slots. */
export const HAND = { SPIKES: 2, KUNAI: 3, SHURIKEN: 4 } as const;

/** `burst` while a smoke bomb is wound up with the kunai in hand. */
export const SMOKE_MARK = 1;
/** `burst` while the next shuriken of a held stream is wound up (shorter: SHURIKEN_STREAM). */
export const STREAM_MARK = 2;

/** The ticks from the click to the release of a throw from `hand`, `burst` its mark. */
export const windOf = (hand: number, burst = 0): number =>
  hand == HAND.SPIKES
    ? SPIKE_WIND
    : hand == HAND.SHURIKEN
      ? burst == STREAM_MARK
        ? SHURIKEN_STREAM
        : SHURIKEN_WIND
      : burst
        ? SMOKE_WIND
        : KUNAI_WIND;

/** Drops a throw being wound up, or a volley under way, spending nothing more. */
export const dropThrow = (p: PlayerState) => {
  [p.charge, p.burst] = [0, 0];
};

/** Starts the wind-up of a throw marked `mark` (see the head of the file). */
const wind = (p: PlayerState, mark: number): Strike => {
  [p.charge, p.burst] = [1, mark];
  return STRIKE.NONE;
};

/** The next of a volley of bo-shuriken or of a fan of shuriken under way (`burst` of them left). */
const next = (p: PlayerState, hand: number): Strike => {
  p.burst!--;
  p.shots = (p.shots + 1) & 255;
  if (hand == HAND.SPIKES) {
    p.rail!--;
    p.cap!--;
    p.power = SPIKE;
  } else {
    p.ammo--;
    p.mag!--;
    p.power = SHURIKEN;
  }
  p.cool = p.burst ? FAN_GAP : Math.min(15, SHURIKEN_COOL * 2);
  return STRIKE.SHOT;
};

/**
 * How far off the look the shot `p` has just thrown leaves, yaw: a volley's first down the look, the
 * next two each side. Only a volley's shots leave a `cool` (next()): a single throw's is all in the
 * wind-up of the next (release()).
 */
export const fanOf = (p: PlayerState): number =>
  (p.railed || p.sided) && (p.power === SPIKE || p.power === SHURIKEN) && p.cool
    ? ([-1, 1, 0][p.burst ?? 0] ?? 0) * FAN_SPREAD
    : 0;

/** The release at the end of the wind-up: what leaves, and its ammunition spent. */
const release = (p: PlayerState, i: Input, hand: number, kit: Kit, load: number): Strike => {
  if (hand == HAND.KUNAI && p.burst) {
    // The smoke bomb: its launcher's cool runs from here, as a grenade's (gun.ts).
    p.nades!--;
    p.burst = 0;
    [p.lob, p.cool] = [NADE_COOL, NADE_HOLD];
    p.shots = (p.shots + 1) & 255;
    return STRIKE.NADE;
  }
  if (p.burst && p.burst != STREAM_MARK) {
    return next(p, hand);
  }
  p.shots = (p.shots + 1) & 255;
  // The next one released a cool after this one when FIRE is held: its wind-up overlaps the cool.
  if (hand == HAND.KUNAI) {
    p.rifle!--;
    p.clip!--;
    [p.power, p.cool] = [KUNAI, Math.max(0, kit.rifleCool - KUNAI_WIND)];
  } else if (hand == HAND.SPIKES) {
    p.rail!--;
    p.cap!--;
    [p.power, p.cool] = [SPIKE, 0];
  } else {
    p.ammo--;
    p.mag!--;
    [p.power, p.cool] = [SHURIKEN, Math.max(0, SHURIKEN_COOL - SHURIKEN_STREAM)];
  }
  // With no cool left the next wind-up starts on this very step: a held stream keeps its cadence.
  p.burst = 0;
  if (!p.cool && i.keys & KEY.FIRE && load > 1) {
    [p.charge, p.burst] = [1, hand == HAND.SHURIKEN ? STREAM_MARK : 0];
  }
  return STRIKE.SHOT;
};

/**
 * One step of the ninja's throwing hand `hand` (HAND), after gun.ts has run the cool, the reload
 * and the swap: winds a throw up on a click (FIRE; SPECIAL a smoke bomb with the kunai, a volley
 * with the shuriken and the bo-shuriken), releases it at the end, and throws the rest of a volley or a fan. Busy hands or a
 * reload under way drop a wind-up (a smoke bomb only busy hands, as it is thrown during a reload).
 */
export const throwing = (
  p: PlayerState,
  i: Input,
  hand: number,
  kit: Kit,
  busy: boolean,
): Strike => {
  const load =
    hand == HAND.SHURIKEN ? (p.mag ?? 0) : hand == HAND.SPIKES ? (p.cap ?? 0) : (p.clip ?? 0);
  const ready = !busy && !p.reload && load > 0;
  if (p.charge) {
    const smoke = hand == HAND.KUNAI && !!p.burst;
    if (smoke ? busy || !p.nades : !ready) {
      dropThrow(p);
      return STRIKE.NONE;
    }
    if (++p.charge <= windOf(hand, p.burst)) {
      return STRIKE.NONE;
    }
    p.charge = 0;
    return release(p, i, hand, kit, load);
  }
  // A volley or a fan under way goes on while the weapon is ready; the kunai has none.
  if (hand == HAND.KUNAI || !ready) {
    p.burst = 0;
  }
  if (p.burst) {
    return p.cool ? STRIKE.NONE : next(p, hand);
  }
  if (hand == HAND.KUNAI && i.keys & KEY.SPECIAL && !busy && p.nades && !p.lob) {
    return wind(p, SMOKE_MARK);
  }
  if (hand != HAND.KUNAI && i.keys & KEY.SPECIAL && ready && !p.cool) {
    return wind(p, hand == HAND.SPIKES ? SPIKE_VOLLEY : (kit.burst ?? SHURIKEN_FAN));
  }
  if (i.keys & KEY.FIRE && ready && !p.cool) {
    return wind(p, 0);
  }
  return STRIKE.NONE;
};
