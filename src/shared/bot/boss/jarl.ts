// Red's bots against the Jarl (docs/JARL.md; bot/boss/goal.ts turns this into keys): what each of his
// told acts asks for, seen its Persona's reaction after it is told and heeded or not, weighed once.
// Out of the sweep, the open hand and the claws: back; off the axe's line, out and home; off the
// leap's mark. Its blades go in on his openings alone.
import { ACT } from '../../boss/data';
import type { Lair } from '../../boss/data';
import { FLURRY, GRAB, HOWL, LEAP_R, SWEEP } from '../../boss/jarl/data';
import type { Raid } from '../../boss/jarl/state';
import type { Vec3 } from '../../nav';
import { norm } from '../../physics/maths';
import type { PlayerState } from '../../types';
import { flat, toward } from '../geometry';
import { AWAY_PAST, BOUND_IN, DODGE_SHARE, MARK_SHARE } from './data';
import { boltDodge, lineDodge } from './dodge';

/** The threat an act is a part of: 0 for none. The bot weighs each once. */
const THREAT: Readonly<Record<number, number>> = {
  [ACT.SWEEP_WIND]: 1,
  [ACT.SWEEP]: 1,
  [ACT.THROW_WIND]: 2,
  [ACT.BARE]: 2,
  [ACT.LEAP_WIND]: 3,
  [ACT.LEAP]: 3,
  [ACT.GRAB_WIND]: 4,
  [ACT.FLURRY]: 5,
  [ACT.HOWL_WIND]: 6,
};

/** How near him each act that is stepped back from reaches, metres. */
const REACHES: Readonly<Record<number, number>> = {
  [ACT.SWEEP_WIND]: SWEEP.reach,
  [ACT.SWEEP]: SWEEP.reach,
  [ACT.GRAB_WIND]: GRAB.reach,
  [ACT.FLURRY]: FLURRY.reach + 1,
  [ACT.HOWL_WIND]: HOWL.r,
};

/** His acts red's blades go in on: out of breath, his axe out, on his knee, his hands full. Not his howl: a flurry follows it. */
const OPEN: ReadonlySet<number> = new Set([ACT.REST, ACT.BARE, ACT.KNEEL, ACT.HOLD]);
export const opening = (act: number): boolean => OPEN.has(act);

/** A spot kept BOUND_IN inside his arena's bounds. */
export const within = ({ bounds: b }: Lair, [x, y, z]: Vec3): Vec3 =>
  b
    ? [
        Math.max(b[0] + BOUND_IN, Math.min(b[2] - BOUND_IN, x)),
        y,
        Math.max(b[1] + BOUND_IN, Math.min(b[3] - BOUND_IN, z)),
      ]
    : [x, y, z];

/** The threat a bot sees now, the tick it was told, and whether it heeds it. */
export interface Wits {
  threat: number;
  since: number;
  heeds: boolean;
}

export const wits = (): Wits => ({ threat: 0, since: 0, heeds: false });

/** The ways tried from `way`, the nearest first. */
const TRIED = [0, 0.7, -0.7, 1.3, -1.3] as const;

/**
 * The way red `p` gets out of what the Jarl `him` tells at the tick `now`, as a yaw; undefined with nothing to
 * leave. `aim` is his blow's way, `r` a roll in [0, 1), `react` and `duck` the bot's Persona's.
 */
export const jarlDodge = (
  w: Wits,
  p: PlayerState,
  him: PlayerState,
  { act, aim, raid }: { act: number; aim: number; raid: Raid },
  now: number,
  { react, duck }: { react: number; duck: number },
  r: () => number,
  open: (yaw: number) => boolean,
): number | undefined => {
  const threat = THREAT[act] ?? 0;
  if (threat !== w.threat) {
    const share = threat === THREAT[ACT.LEAP] ? MARK_SHARE : DODGE_SHARE;
    [w.threat, w.since, w.heeds] = [threat, now, !!threat && r() < share + duck];
  }
  if (!threat || !w.heeds || now - w.since < react) {
    return undefined;
  }
  if (raid.mark) {
    return boltDodge(p, [raid.mark], 0, open, LEAP_R, Infinity);
  }
  let way: number | undefined;
  if (threat === THREAT[ACT.BARE]) {
    const { axe } = raid;
    const back = axe?.back ? toward(axe.x, axe.z, him.x, him.z) : undefined;
    way = lineDodge(p, axe ?? him, back ?? aim, true);
  } else if (flat(p.x, p.z, him.x, him.z) < (REACHES[act] ?? 0) + AWAY_PAST) {
    way = toward(him.x, him.z, p.x, p.z);
  }
  if (way === undefined) {
    return undefined;
  }
  const from = way;
  return TRIED.map(k => norm(from + k)).find(open);
};
