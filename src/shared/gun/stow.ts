// The weapon put away through a parkour move, and drawn back after it. The user, 2026-12-08:
// no shot while the weapon is stowed for a parkour move. The client puts the gun away in the
// same states and eases it back at the same pace (client/body/motion.ts stowed(),
// soldier/animate.ts Runner.stow): the sim's draw ends about as the drawn gun is whole again.
import { EV, MODE } from '../types';
import type { PlayerState } from '../types';

/**
 * Ticks after a parkour move before the weapon fires again: the draw. The client eases the gun
 * back at 10 a second (body/data/motion.ts RATES.gun): at 0.2 s it is 86 % of the way.
 */
export const DRAW_TICKS = 12;
/**
 * Ticks of a wall jump's push off the wall (client/clip/kick.ts PUSH, 0.18 s): the hand is on the
 * wall, the weapon still away, before its draw starts.
 */
export const PUSH_TICKS = 11;

/**
 * The moves that put the weapon away: a wall-run, a hang and a climb, a big drop's roll and its
 * hard landing, a vault (the user, 2026-12-08). A wall jump is a wall-run's end; its push holds it away (stowOn()).
 */
export const stowing = (p: Pick<PlayerState, 'mode'>): boolean =>
  p.mode === MODE.WALLRUN ||
  p.mode === MODE.HANG ||
  p.mode === MODE.CLIMB ||
  p.mode === MODE.ROLL ||
  p.mode === MODE.HARD ||
  p.mode === MODE.VAULT;

/**
 * One step on, after the move: in a move that puts it away the draw waits its whole length; a
 * wall jump (EV.JUMP with EV.WALLRUN_END) adds its push; else it runs down.
 */
export const stowOn = (p: PlayerState): void => {
  p.draw = stowing(p)
    ? DRAW_TICKS
    : p.ev & EV.JUMP && p.ev & EV.WALLRUN_END
      ? PUSH_TICKS + DRAW_TICKS
      : Math.max(0, (p.draw ?? 0) - 1);
};

/** The weapon is away (a parkour move) or not yet drawn back: no shot, no throw, no reload starts. */
export const holstered = (p: Pick<PlayerState, 'mode' | 'draw'>): boolean =>
  stowing(p) || (p.draw ?? 0) > 0;
