// Nobody gets out of the halberds' reach on a rock of the clearing (docs/CAVES.md, The way out; the user, 2026-12-31: "you can
// climb on a rock of the scenery and kill everyone without doing anything"): each class tries, by the real physics, thousands of
// moves after one another round each rock, each from a place got to before, the highest first: runs, jumps, dashes, ledges, wall-runs,
// kicks off a wall, from the next rock, trunk or cliff too. As far as height alone goes: who runs from wall to wall gets over any.
import { describe, expect, it } from 'vitest';
import { KITS, ROLE } from '../kit';
import { move, spawn } from '../physics';
import { EV, KEY, MODE } from '../types';
import type { PlayerState } from '../types';
import { build, hidden } from '../world';
import { FIND_ARMS } from './data';
import { CAVES } from './level';
import { CAVES_PLACES } from './places';
import { GLADE, GROUND, ROCKS, TRUNKS } from './outside.data';

/** During the fight the ship is not there yet, nor the rock that falls behind him in anybody's way. */
const w = build({ ...CAVES, brushes: CAVES.brushes.filter(b => !b.lands && !b.falls) });
const rocks = ROCKS.filter(({ at }) => Math.hypot(at[0] - GLADE[0], at[1] - GLADE[1]) < 23);
/** Nobody plays the xeno here (FIND_ARMS). `runs`: the wall-runs he may make on his way up without getting there. */
const CLASSES = Object.entries({
  marine: { role: ROLE.MARINE, runs: 1 },
  ninja: { role: ROLE.NINJA, runs: 0 },
  hunter: { role: ROLE.HUNTER, runs: 1 },
});
/** The fallen trunks' tops, within a halberd's reach: as high as anybody may stand here. */
const LOW = GROUND + 2 * Math.max(...TRUNKS.slice(2).map(t => t.r)) + 0.05;
const HOLDS: number[] = [MODE.HANG, MODE.CLIMB, MODE.CLING, MODE.DANGLE];
/** Moves tried round a rock, and metres round it he keeps to. */
const MOVES = 8000;
const ROUND = 9;

/** The highest `role` stands or holds on, after `runs` wall-runs at most since the ground, at the rock `at`, half axes `r`. */
const highest = (
  role: number,
  runs: number,
  { at: [cx, cz], r }: (typeof rocks)[number],
): number => {
  let seed = 7;
  const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
  const step = (p: PlayerState, keys: number, yaw: number) =>
    move(p, { keys, yaw, pitch: 0, seq: 0 }, w, 0, [], KITS[role]);
  const over = (p: PlayerState) =>
    Math.hypot((p.x - cx) / (r[0] + 0.6), (p.z - cz) / (r[1] + 0.6)) < 1;
  let top = GROUND;
  const seen = new Set<string>();
  /** The wall-runs it took to a place. */
  const took = new WeakMap<PlayerState, number>();
  /** The places got to, by half metres up. */
  const layers: PlayerState[][] = [];
  const keep = (p: PlayerState, ran: number) => {
    const speed = Math.hypot(p.vx, p.vz);
    const key = [p.x * 2, p.z * 2, p.y * 3, p.vy / 3, Math.atan2(p.vx, p.vz) * 1.3, speed / 4]
      .map(Math.round)
      .concat(p.mode, p.wall, p.jumps, p.dashes, +(p.dash > 0), ran)
      .join();
    if (Math.hypot(p.x - cx, p.z - cz) < ROUND && !seen.has(key)) {
      seen.add(key);
      took.set(p, ran);
      (layers[Math.max(0, Math.floor((p.y - GROUND) * 2))] ??= []).push(p);
    }
  };
  for (let i = 0; i < 150; i++) {
    const [a, d] = [rnd() * 2 * Math.PI, 2.5 + rnd() * 5];
    const p: PlayerState = { ...spawn(0, w, 0), y: GROUND + 0.3 };
    [p.x, p.z] = [cx + Math.cos(a) * d, cz + Math.sin(a) * d];
    for (let k = 0; k < 20; k++) {
      step(p, 0, 0);
    }
    if (p.ground && p.y < LOW) {
      keep(p, 0);
    }
  }
  for (let n = 0; n < MOVES; n++) {
    const up = layers.filter(Boolean);
    const back = Math.floor((rnd() < 0.6 ? rnd() * rnd() : rnd()) * up.length);
    const from = up[up.length - 1 - back];
    const was = from[Math.floor(rnd() * from.length)];
    const p = { ...was };
    let ran = took.get(was)!;
    const act = rnd();
    const press = act < 0.35 ? KEY.JUMP : act > 0.75 ? KEY.DASH : 0;
    // At the rock, more or less, or anywhere.
    const yaw = Math.atan2(p.x - cx, p.z - cz) + (rnd() - 0.5) * [1, 4, 6.2][Math.floor(rnd() * 3)];
    const ticks = 2 + Math.floor(rnd() * (p.ground ? 25 : 9));
    for (let k = 0; k < ticks; k++) {
      step(p, KEY.FORWARD | KEY.SPRINT | (k === 1 ? press : 0), yaw);
      ran = p.ground && p.y < LOW ? 0 : ran + +!!(p.ev & EV.WALLRUN_START);
      if (ran > runs) {
        break;
      }
      if ((p.ground || HOLDS.includes(p.mode)) && over(p)) {
        top = Math.max(top, p.y);
      }
    }
    if (ran <= runs) {
      keep(p, ran);
    }
  }
  return top;
};

describe('the rocks of the clearing', () => {
  it('are cover, all of them', () => {
    expect(rocks.length).toBe(13);
  });

  it('hide none of the supplies from the centre', () => {
    for (const { at } of CAVES_PLACES.supplies!) {
      const eye: [number, number, number] = [GLADE[0], GROUND + 1.6, GLADE[1]];
      expect(hidden(w, eye, [at[0], at[1] + 0.4, at[2]]), `${at}`).toBe(false);
    }
  });

  it.each(CLASSES)('let no %s stand on them nor hold on to them', (_, { role, runs }) => {
    const on = rocks.filter(r => highest(role, runs, r) > LOW).map(({ at }) => at);
    expect(on).toEqual([]);
  });

  it('have no chain to beat: nobody finds the kusarigama in the caves, which pulls him up onto any height', () => {
    expect(Object.values(FIND_ARMS.ninja).flat()).not.toContain('kusarigama');
  });
});
