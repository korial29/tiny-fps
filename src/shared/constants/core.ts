// The match's base numbers: ticks, the player's size, the net, the teams, the flags, the rules.
import type { Rules } from '../types';

// World units are metres. y is up; yaw 0 looks toward -z (see forward in physics.ts).

/** Physics steps per second: one client input per step, the host steps a player per input. */
export const TICK_HZ = 60;
/** A snapshot goes out every SNAP_EVERY host ticks: 60 / 2 = 30 Hz. */
export const SNAP_EVERY = 2;
/**
 * Render delay of the other players, interpolated between snapshots, in ms: about three snapshot
 * intervals, so one lost or late snapshot does not freeze them. The own player is predicted.
 */
export const INTERP_DELAY = 100;

/** Player cylinder. */
export const PLAYER_R = 0.4;
export const PLAYER_H = 1.8;
/** Camera height above the feet. */
export const EYE = 1.6;

/** Metres per second. */
export const RUN_SPEED = 6;
export const JUMP_SPEED = 7;
/** Swimming: top speed in m/s, the rate (1/s) at which the speed follows the wished one, the feet's depth under the surface and the camera height above the feet. */
export const SWIM_SPEED = 4;
export const SWIM_ACCEL = 6;
export const SWIM_DEPTH = 1.1;
export const SWIM_EYE = 1.35;
/** A swimmer who steers with no key drifts up to the surface at this speed (m/s); with FORWARD or BACK he dives and climbs where he looks, at SWIM_SPEED. */
export const SWIM_RISE = 1.5;
/** Metres per second squared. */
export const GRAVITY = 20;
/** Pitch is clamped to ±MAX_PITCH radians, just short of straight up or down. */
export const MAX_PITCH = 1.55;
/** A floor at most this much higher is walked onto; a higher one needs a jump. */
export const STEP_H = 0.5;

/**
 * Host ticks the history of the players goes back (0.5 s): the host rewinds the others to the
 * view tick of an input, clamped to this.
 */
export const MAX_REWIND = 30;

/**
 * Host-side speed-hack guard: each player earns one input per host tick and may bank up to
 * INPUT_BURST of them; inputs beyond the bank are dropped (and not acked).
 */
export const INPUT_BURST = 10;

/** At most 16: the id of a tackler goes on the wire in 4 bits (protocol.ts). */
export const MAX_PLAYERS = 16;

/** Team names and colours (CSS), red then blue: the runners, the flags, the bases and the HUD wear them. */
export const TEAM_NAME = ['Red', 'Blue'];
export const TEAM_COLOR = ['#ff3d4f', '#2f80ff'];

/** Capture the flag. Reach: horizontal metres from a flag stand or a lying flag within which the player touches it. */
export const FLAG_REACH = 1.5;
/** A flag is as tall as this above its foot: a body touches it only if it overlaps that height. */
export const FLAG_H = 2.2;
/** Seconds a dropped flag lies before it goes home by itself. */
export const FLAG_RETURN = 10;

/** Seconds a carrier who is made to drop the flag cannot take it again: he would pick it up where he stands. */
export const FLAG_LOCK = 2;
/** Seconds the end screen of a match stays, then a new match starts. */
export const END_SCREEN = 10;

/** Longest player name, in characters (code points). */
export const MAX_NAME = 16;

export const RULES: Rules = {
  maxPlayers: MAX_PLAYERS,
  scoreLimit: 3,
  timeLimit: 480,
  map: 'highline',
};

/**
 * A vehicle's health (the user, 2026-11-12), a rover's and a ship's alike: HP when parked afresh;
 * at 0 it blows up, its crew goes down with it and its wreck lies WRECK ticks (5 s), falling apart
 * over the last FADE of them, before it is parked afresh. A plasma ball takes its power, a cut its
 * hp, a blast what it takes from a body; of the laser bolts and the rifle's rounds every GRAZE that
 * meet the hull take 1; the rail gun's bolt drains it as it does a player. The wire holds HP in 7
 * bits and WRECK / 4 in a byte. A rover's wreck keeps SKID of its speed along the ground each tick:
 * from top speed it skids under 5 m and lies there.
 */
export const VEHICLE = { HP: 10, WRECK: 300, FADE: 60, GRAZE: 4, SKID: 0.92 } as const;

/**
 * Space over the moon (the user, 2026-11-14): SEAM metres up is the edge of space, where a ship
 * fights only ships. A shot that crosses it either way bursts there, so the ground and the sky never
 * hit each other. TOP is the highest a ship climbs, under the 1024 m a ball's height has on the
 * wire. Over the seam the moon is drawn as a globe seen from ALT metres at TOP (altitude());
 * the ground fades into it over the first FADE metres, through which the globe is seen from the true
 * height, so the two move as one (the user, 2027-01-02: the globe went faster than the base).
 */
export const ORBIT = { SEAM: 300, TOP: 960, ALT: 250_000, FADE: 150 } as const;
