// The orbital station's mission as the HUD tells it (the user, 2026-11-14): a line under the score
// and where its marker points. It shows to a pilot and to who is in the station, and to everyone
// once a strike is armed. Landfall's bunker has its own lines. Pure, no DOM.
import type { GameMode } from '../../shared/mode';
import { PHASE, armable, presses } from '../../shared/station';
import type { StationDef } from '../../shared/station';
import type { StationState } from '../../shared/types';
import type { Vec3 } from '../mesh';

/** The line, whether it is urgent, and what the marker points at: the station from outside, its console from inside. */
export interface Brief {
  text: string;
  hot?: boolean;
  to?: 'station' | 'post';
}

const clock = (s: number) => `${Math.floor(s / 60)}:${`${s % 60}`.padStart(2, '0')}`;

/** The lines of the orbital station's mission and of Landfall's bunker's, `t` the time left. */
const LINES = {
  station: {
    post: 'Secondary mission · find the command post, press E',
    fly: 'Secondary mission · fly up to the orbital station',
    ours: (t: string) => `Orbital strike in ${t} · hold the station`,
    theirs: (t: string) => `Enemy strike in ${t} · cancel it at the station`,
    won: (t: string) => `Enemies disintegrated · go score! ${t}`,
    lost: (t: string) => `Your team was disintegrated · back in ${t}`,
    cool: (t: string) => `Orbital station recharging · ${t}`,
    spent: 'Orbital station spent for this match',
    coming: (t: string) => `Enemy strike in ${t}`,
  },
  bunker: {
    post: 'Secondary mission · press E at the computer',
    fly: '',
    ours: (t: string) => `Flash in ${t} · hold the bunker`,
    theirs: (t: string) => `Enemy flash in ${t} · cancel it in the bunker`,
    won: (t: string) => `Enemies burnt by the flash · go score! ${t}`,
    lost: (t: string) => `Your team was burnt by the flash · back in ${t}`,
    cool: (t: string) => `Bunker recharging · ${t}`,
    spent: 'Bunker spent for this match',
    coming: (t: string) => `Enemy flash in ${t}`,
  },
};

/**
 * The brief of the own player of `team`: `flying` a ship, `inside` the station (Landfall's
 * bunker's when `kind` says so: no ship flies to it), in the game `mode`. The button serves once
 * (the user, 2026-12-11, armable()): once his side has armed it, or in survival for a xenomorph,
 * who never presses it, the station reads as spent where it would offer the mission, and the
 * enemy's countdown sends nobody who cannot cancel it.
 */
export const brief = (
  st: StationState | undefined,
  team: number,
  flying: boolean,
  inside: boolean,
  kind?: 'bunker',
  mode: GameMode = 'ctf',
): Brief | undefined => {
  if (!st) {
    return undefined;
  }
  const l = LINES[kind ?? 'station'];
  const [t, ours] = [clock(st.left), st.team === team];
  const usable = armable(st.used, team, mode);
  if (st.phase === PHASE.READY) {
    return inside
      ? usable
        ? { text: l.post, to: 'post' }
        : { text: l.spent }
      : flying && l.fly && usable
        ? { text: l.fly, to: 'station' }
        : undefined;
  }
  if (st.phase === PHASE.ARMED) {
    return ours
      ? { text: l.ours(t), hot: true }
      : presses(team, mode)
        ? { text: l.theirs(t), hot: true, to: inside ? 'post' : 'station' }
        : { text: l.coming(t), hot: true };
  }
  if (st.phase === PHASE.STRUCK) {
    return ours ? { text: l.won(t) } : { text: l.lost(t), hot: true };
  }
  return flying || inside ? { text: usable ? l.cool(t) : l.spent } : undefined;
};

/** Where a brief's marker points: the middle of the hangar (the bunker's hatch), or the top of the console. */
export const goal = (
  { kind, post: [lo, hi], hall: [a, b], gun }: StationDef,
  to: Brief['to'],
): Vec3 =>
  to === 'post'
    ? [(lo[0] + hi[0]) / 2, hi[1], (lo[2] + hi[2]) / 2]
    : kind === 'bunker'
      ? gun
      : [(a[0] + b[0]) / 2 - 8, a[1] + 7, (a[2] + b[2]) / 2];
