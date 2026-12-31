// Nobody gets out of the halberds' reach on a rock of the clearing (docs/CAVES.md, The way out; the user, 2026-12-31: "you can
// climb on a rock of the scenery and kill everyone without doing anything"): each class tries, by the real physics, thousands of
// moves after one another round each rock, each from a place got to before, the highest first: runs, jumps, dashes, ledges, wall-runs,
// kicks off a wall, from the next rock, trunk or cliff too; and the ninja his kusarigama, which nobody finds in the caves.
import { describe, expect, it } from 'vitest';
import { KITS, ROLE } from '../kit';
import { anchor, reach } from '../ninja/grapple';
import { move, spawn } from '../physics';
import { KEY, MODE } from '../types';
import type { PlayerState } from '../types';
import { build, hidden, ray } from '../world';
import { CAVES } from './level';
import { CAVES_PLACES } from './places';
import { GLADE, GROUND, ROCKS, TRUNKS } from './outside.data';

/** During the fight the ship is not there yet, nor the rock that falls behind him in anybody's way. */
const w = build({ ...CAVES, brushes: CAVES.brushes.filter(b => !b.lands && !b.falls) });
const rocks = ROCKS.filter(({ at }) => Math.hypot(at[0] - GLADE[0], at[1] - GLADE[1]) < 23);
/** Nobody plays the xeno here (FIND_ARMS). */
const CLASSES = Object.entries({ marine: ROLE.MARINE, ninja: ROLE.NINJA, hunter: ROLE.HUNTER });
/** The fallen trunks' tops, within a halberd's reach: as high as anybody may stand here. */
const LOW = GROUND + 2 * Math.max(...TRUNKS.slice(2).map(t => t.r)) + 0.05;
const HOLDS: number[] = [MODE.HANG, MODE.CLIMB, MODE.CLING, MODE.DANGLE];
/** The cliffs' own rim, out of the fight, which who runs from wall to wall reaches: as he passes over it he is on no rock. */
const RIM = GROUND + 8.5;
/** Moves tried round a rock, and metres round it he keeps to. */
const MOVES = 8000;
const ROUND = 9;

type Rock = (typeof rocks)[number];
const over = (p: PlayerState, { at, r }: Rock) =>
  Math.hypot((p.x - at[0]) / (r[0] + 0.6), (p.z - at[1]) / (r[1] + 0.6)) < 1;
const step = (p: PlayerState, role: number, keys: number, yaw: number) =>
  move(p, { keys, yaw, pitch: 0, seq: 0 }, w, 0, [], KITS[role]);
/** Whether he stands or holds on `rock`, over a trunk's top. */
const held = (p: PlayerState, rock: Rock) =>
  (p.ground || HOLDS.includes(p.mode)) && p.y > LOW && p.y < RIM && over(p, rock);

/** Whether `role` gets to stand or hold on `rock`, whatever he runs, jumps and kicks off on his way. */
const climbs = (role: number, rock: Rock): boolean => {
  const [cx, cz] = rock.at;
  let seed = 7;
  const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
  const seen = new Set<string>();
  /** The places got to, by half metres up. */
  const layers: PlayerState[][] = [];
  const keep = (p: PlayerState) => {
    const speed = Math.hypot(p.vx, p.vz);
    const key = [p.x * 2, p.z * 2, p.y * 3, p.vy / 3, Math.atan2(p.vx, p.vz) * 1.3, speed / 4]
      .map(Math.round)
      .concat(p.mode, p.wall, p.jumps, p.dashes, +(p.dash > 0))
      .join();
    if (Math.hypot(p.x - cx, p.z - cz) < ROUND && !seen.has(key)) {
      seen.add(key);
      (layers[Math.max(0, Math.floor((p.y - GROUND) * 2))] ??= []).push(p);
    }
  };
  for (let i = 0; i < 150; i++) {
    const [a, d] = [rnd() * 2 * Math.PI, 2.5 + rnd() * 5];
    const p: PlayerState = { ...spawn(0, w, 0), y: GROUND + 0.3 };
    [p.x, p.z] = [cx + Math.cos(a) * d, cz + Math.sin(a) * d];
    for (let k = 0; k < 20; k++) {
      step(p, role, 0, 0);
    }
    if (p.ground && p.y < LOW) {
      keep(p);
    }
  }
  for (let n = 0; n < MOVES; n++) {
    const up = layers.filter(Boolean);
    const back = Math.floor((rnd() < 0.6 ? rnd() * rnd() : rnd()) * up.length);
    const from = up[up.length - 1 - back];
    const p = { ...from[Math.floor(rnd() * from.length)] };
    const act = rnd();
    const press = act < 0.35 ? KEY.JUMP : act > 0.75 ? KEY.DASH : 0;
    // At the rock, more or less, or anywhere.
    const yaw = Math.atan2(p.x - cx, p.z - cz) + (rnd() - 0.5) * [1, 4, 6.2][Math.floor(rnd() * 3)];
    const ticks = 2 + Math.floor(rnd() * (p.ground ? 25 : 9));
    for (let k = 0; k < ticks; k++) {
      step(p, role, KEY.FORWARD | KEY.SPRINT | (k === 1 ? press : 0), yaw);
      if (held(p, rock)) {
        return true;
      }
    }
    keep(p);
  }
  return false;
};

/** Whether a ninja's kusarigama takes him onto `rock` (it may hold him to the cliff behind), thrown from every side at every height of it. */
const towed = (rock: Rock): boolean => {
  const ninja = KITS[ROLE.NINJA];
  for (let n = 0; n < 16 * 10; n++) {
    const [a, pitch] = [(n % 16) * (Math.PI / 8), 0.2 + Math.floor(n / 16) * 0.12];
    const p: PlayerState = { ...spawn(0, w, 0), y: GROUND + 0.3 };
    [p.x, p.z] = [rock.at[0] + Math.sin(a) * 4.5, rock.at[1] + Math.cos(a) * 4.5];
    for (let k = 0; k < 20; k++) {
      step(p, ROLE.NINJA, 0, a);
    }
    if (!p.ground || p.y > LOW) {
      continue;
    }
    [p.yaw, p.pitch, p.rail, p.tow] = [a, pitch, 0, 0];
    anchor(p, w);
    for (let k = 0; k < 150; k++) {
      reach(p);
      move(
        p,
        { keys: k > 90 ? KEY.FORWARD | KEY.JUMP : 0, yaw: a, pitch, seq: 0 },
        w,
        0,
        [],
        ninja,
      );
      if (p.ground && held(p, rock)) {
        return true;
      }
    }
  }
  return false;
};

describe('the rocks of the clearing', () => {
  it('are cover, all of them', () => {
    expect(rocks.length).toBeGreaterThanOrEqual(13);
  });

  it('hide none of the supplies from the centre', () => {
    for (const { at } of CAVES_PLACES.supplies!) {
      const eye: [number, number, number] = [GLADE[0], GROUND + 1.6, GLADE[1]];
      expect(hidden(w, eye, [at[0], at[1] + 0.4, at[2]]), `${at}`).toBe(false);
    }
  });

  it.each(CLASSES)('let no %s stand on them nor hold on to them', (_, role) => {
    expect(rocks.filter(r => climbs(role, r)).map(({ at }) => at)).toEqual([]);
  });

  it('give the chain of a kusarigama nothing to pull on', () => {
    expect(rocks.filter(towed).map(({ at }) => at)).toEqual([]);
  });

  it('stop a shot at their drawn shape, and let it pass over', () => {
    for (const { at, top } of rocks) {
      const [x, z] = at;
      expect(hidden(w, [x - 4, GROUND + 1.6, z], [x + 4, GROUND + 1.6, z]), `${at}`).toBe(true);
      expect(
        GROUND + 10 - ray(w, [x, GROUND + 10, z], [0, -1, 0], 20),
        `${at}`,
      ).toBeLessThanOrEqual(top);
    }
  });
});
