// A bot leaving HIGHLINE's spawn roof: the steel crates on it stand off its ways. Midtown's start
// ran straight into the crate at x 42-45, z 222-225, and bots slid along its north face for
// seconds, Hunters the longest (2026-12-20).
import { describe, expect, it } from 'vitest';
import { AMMO_MAX } from '../constants/guns';
import { restock } from '../gun/racks';
import { KITS, ROLE } from '../kit';
import { HIGHLINE } from '../map';
import { move, spawn } from '../physics';
import { FLAG } from '../types';
import type { FlagState } from '../types';
import { build } from '../world';
import { Bot } from '.';

const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };

describe('a bot leaving HIGHLINE’s spawn roof', () => {
  const world = build(HIGHLINE);
  // The roof's crates (two steel, one concrete a side), red's (z from 120 up) and their mirrors.
  const crates = HIGHLINE.brushes.filter(
    b => b.min[1] === 26 && b.max[1] > 27 && b.max[1] < 27.5 && Math.abs(b.min[2] - 120) > 100,
  );

  it.each([ROLE.MARINE, ROLE.NINJA, ROLE.XENO, ROLE.HUNTER])(
    'class %i runs off it from every spawn of both teams without stalling at a crate',
    role => {
      expect(crates).toHaveLength(6);
      const kit = KITS[role];
      for (const team of [0, 1]) {
        for (let s = 0; s < HIGHLINE.teams[team].spawns.length; s++) {
          const id = 1;
          const state = { ...spawn(id, world, s, team), ammo: AMMO_MAX, mag: 5, blade: true };
          const bot = new Bot(id);
          let [k, stalled] = [0, 0];
          // Off the roof: below it, or past its north edge (z 212, mirrored).
          const off = () => state.y < 25 || Math.abs(state.z - 120) < 92;
          for (; k < 60 * 12 && !off(); k++) {
            const i = bot.think({
              me: { id, team, state },
              others: [],
              flags: [home, home],
              world,
              kit,
            });
            move(state, { ...i, seq: k & 0xffff }, world, team, [], kit);
            // The racks fill its weapons on arrival, as the room's step does.
            restock(state, world, kit, true);
            const pressed = crates.some(
              b =>
                Math.hypot(
                  Math.max(b.min[0] - state.x, 0, state.x - b.max[0]),
                  Math.max(b.min[2] - state.z, 0, state.z - b.max[2]),
                ) < 0.6,
            );
            if (pressed && Math.hypot(state.vx, state.vz) < 3) {
              stalled++;
            }
          }
          expect({ team, s, stalled }).toEqual({ team, s, stalled: 0 });
          expect({ team, s, off: off() }).toEqual({ team, s, off: true });
        }
      }
    },
  );
});
