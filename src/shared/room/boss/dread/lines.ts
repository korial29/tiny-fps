// The Dreadnought's two lines (docs/DREADNOUGHT.md): its rotary gun's, which sweeps an arc, and its
// laser's, which turns once round it over who crouches. A wall or a cover stops both.
import { ACT } from '../../../boss/data';
import { BEAM, GUN } from '../../../boss/dread/data';
import type { Throne } from '../../../boss/match';
import { toward, turn } from '../../../bot/geometry';
import { PLAYER_R, TICK_HZ } from '../../../constants/core';
import { hash } from '../../../maths/hash';
import { forward, heightOf } from '../../../physics';
import { norm } from '../../../physics/maths';
import { ARM } from '../../../protocol/arm';
import { FRAG } from '../../../protocol/text';
import type { PlayerState } from '../../../types';
import { hidden } from '../../../world';
import type { Room } from '../../../room';
import type { Player } from '../../shared';
import { apart, wound } from '../body';

/** Whether the line from `p` along `yaw`, `y` over its feet and `r` thick, passes over the spot of `q` before `range`. */
const crosses = (
  p: PlayerState,
  q: PlayerState,
  yaw: number,
  r: number,
  range: number,
): boolean => {
  const [fx, fz] = forward(yaw);
  const [dx, dz] = [q.x - p.x, q.z - p.z];
  const ahead = dx * fx + dz * fz;
  return ahead > 0 && ahead <= range && Math.abs(dx * fz - dz * fx) <= r + PLAYER_R;
};

/** Tells the gun at `foe`: its line's start, and the arc it sweeps, toward the side he runs to. */
export const spin = (throne: Throne, p: PlayerState, foe: PlayerState): void => {
  const d = throne.dread;
  const at = toward(p.x, p.z, foe.x, foe.z);
  const [fx, fz] = forward(at);
  // Left of its look is positive: (fz, -fx) is its left.
  const aside = foe.vx * fz - foe.vz * fx;
  const way = Math.sign(Math.abs(aside) > 1 ? aside : hash(throne.seed, throne.now, 61) - 0.5) || 1;
  const pace = Math.min(GUN.turn, GUN.pace / Math.max(1, apart(p, foe)));
  d.turn = (way * pace) / TICK_HZ;
  d.arc = d.turn * GUN.ticks;
  d.line = norm(at - d.arc * GUN.lead);
};

/** A tick of its line: it turns, and its arc runs out. */
const advance = (throne: Throne): void => {
  const d = throne.dread;
  d.line = norm(d.line + d.turn);
  d.arc -= d.turn;
};

/** A tick of the sweep: whoever is in the line, in sight of the muzzle, is hit. */
export const spray = (room: Room, throne: Throne, boss: Player, up: readonly Player[]): void => {
  advance(throne);
  const [{ line }, p] = [throne.dread, boss.state];
  throne.aim = line;
  const [fx, fz] = forward(line);
  for (const foe of up) {
    const q = foe.state;
    if (
      crosses(p, q, line, GUN.r, GUN.range) &&
      !hidden(room.world, [p.x, p.y + GUN.y, p.z], [q.x, q.y + heightOf(q) * 0.6, q.z])
    ) {
      wound(room, boss, foe, GUN.hit, FRAG.GUN, fx, fz, ARM.RIFLE);
    }
  }
};

/** Tells the laser: from behind it, seen from `foe`; two beams from either side of him under half its bar. */
export const charge = (throne: Throne, p: PlayerState, foe: PlayerState): void => {
  const d = throne.dread;
  d.twin = throne.enraged();
  const way = hash(throne.seed, throne.now, 62) < 0.5 ? -1 : 1;
  d.arc = way * 2 * Math.PI;
  d.turn = d.arc / (d.twin ? BEAM.slow : BEAM.ticks);
  d.line = norm(toward(p.x, p.z, foe.x, foe.z) + (d.twin ? Math.PI / 2 : Math.PI));
};

/** Whether `q` is as high as the beam: neither crouched under it nor over it. */
const level = (p: PlayerState, q: PlayerState): boolean =>
  q.y + heightOf(q) > p.y + BEAM.y - BEAM.r && q.y < p.y + BEAM.y + BEAM.r;

/** A tick of the laser: whoever stands in a beam is burnt. */
export const lase = (room: Room, throne: Throne, boss: Player, up: readonly Player[]): void => {
  advance(throne);
  const [d, p] = [throne.dread, boss.state];
  for (const line of d.twin ? [d.line, d.line + Math.PI] : [d.line]) {
    for (const foe of up) {
      const q = foe.state;
      if (
        crosses(p, q, line, BEAM.r, BEAM.range) &&
        level(p, q) &&
        !hidden(room.world, [p.x, p.y + BEAM.y, p.z], [q.x, p.y + BEAM.y, q.z])
      ) {
        // Thrown the way the beam goes round.
        const [fx, fz] = forward(line + (Math.sign(d.turn) * Math.PI) / 2);
        wound(room, boss, foe, BEAM.hit, FRAG.RAIL, fx, fz, ARM.RAIL);
      }
    }
  }
};

/** Whether its look is on its line, near enough to fire: `slack` radians. */
export const faces = (throne: Throne, slack: number, to = throne.dread.line): boolean =>
  Math.abs(turn(throne.aim, to)) <= slack;

/** The ticks its laser burns: one turn. */
export const beamTicks = (throne: Throne): number =>
  throne.act === ACT.BEAM_WIND && throne.dread.twin ? BEAM.slow : BEAM.ticks;
