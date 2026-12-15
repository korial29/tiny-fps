import { beforeAll, describe, expect, it } from 'vitest';
import { RUN_SPEED, TICK_HZ } from '../../shared/constants/core';
import { KITS } from '../../shared/kit';
import { move as step, spawn } from '../../shared/physics';
import { onWire } from '../../shared/protocol/input';
import { KEY } from '../../shared/types';
import type { Choice } from '../../shared/types';
import { load, ROLES } from '../pose/report/run';
import { yard } from '../pose/report/yard';
import { JOINT as J } from '../rig';
import { animate } from '../soldier/animate';
import { stance } from '../soldier/stance';
import type { Runner } from '../soldier/types';

const { FORWARD, BACK, RIGHT, LEFT, SPRINT } = KEY;
/** The physics' tick the keys change at, from a stand or a run settled since the start. */
const AT = 40;
/** The moves (issue #810): the keys before and after AT, and the speed (ahead, to the right) at the start. */
const MOVES: Record<string, [number, number, number, number]> = {
  setoff: [0, FORWARD, 0, 0],
  sprintoff: [0, FORWARD | SPRINT, 0, 0],
  stop: [FORWARD, 0, RUN_SPEED, 0],
  turnback: [FORWARD, BACK, RUN_SPEED, 0],
  turnside: [RIGHT, LEFT, 0, RUN_SPEED],
};
/**
 * The most the pelvis and the chest move against the player's position in a frame, centimetres a
 * 60th of a second, in the 0.4 s after the keys change. A steady run moves them 1.9 cm (the marine
 * and the Hunter) to 3.9 cm (the xeno); the base dropped them 5 to 17 cm on these moves.
 */
const MOST = 4;

/** The largest step of the pelvis and the chest in the window, at a fixed or a varying frame time. */
const worst = (role: string, move: string, vary: boolean) => {
  const [before, after, ahead, right] = MOVES[move];
  const r = ROLES[role];
  const kit = KITS[r];
  // Facing east (+x), his right toward +z.
  const p = spawn(1, yard, 0, 0, kit);
  Object.assign(p, { x: -20, y: 0, z: 40, yaw: (3 * Math.PI) / 2, vx: ahead, vz: right });
  const book = new Map<number, Runner>();
  const looks = new Map<number, Choice>([[1, { role: r, body: 0, tone: 0, hair: 0 }]]);
  const builds = new Map([[1, 0]]);
  let [tick, time, seed, most] = [0, 0, 7, 0];
  let last: number[][] | undefined;
  while (time < AT / TICK_HZ + 0.4) {
    seed = (seed * 16807) % 2147483647;
    const dt = vary ? 1 / 144 + (seed / 2147483647) * (1 / 30 - 1 / 144) : 1 / 60;
    time += dt;
    for (; tick < time * TICK_HZ - 1e-9; tick++) {
      const keys = tick < AT ? before : after;
      step(p, onWire({ keys, yaw: p.yaw, pitch: 0, seq: 0 }), yard, 0, [], kit);
    }
    animate(book, [p], dt, yard, undefined, undefined, builds, looks);
    const { s } = stance(book.get(1)!);
    const now = [J.PELVIS, J.CHEST].map(j => [
      s.pos[j][0] - p.x,
      s.pos[j][1] - p.y,
      s.pos[j][2] - p.z,
    ]);
    if (last && time > AT / TICK_HZ) {
      for (let n = 0; n < 2; n++) {
        const d = Math.hypot(
          now[n][0] - last[n][0],
          now[n][1] - last[n][1],
          now[n][2] - last[n][2],
        );
        most = Math.max(most, (100 * d) / Math.max(1, dt * 60));
      }
    }
    last = now;
  }
  return most;
};

describe('gait: the trunk on a set-off, a stop and a turn back (issue #810)', () => {
  beforeAll(load);

  it.each(['marine', 'hunter', 'ninja', 'xeno'])(
    '%s: the pelvis and the chest never jump',
    role => {
      const out = Object.keys(MOVES).flatMap(move =>
        [false, true]
          .map(
            vary => [`${move} ${vary ? 'varying' : 'fixed'} dt`, worst(role, move, vary)] as const,
          )
          .filter(([, cm]) => cm > MOST)
          .map(([name, cm]) => `${name}: ${cm.toFixed(1)} cm`),
      );
      expect(out).toEqual([]);
    },
  );
});
