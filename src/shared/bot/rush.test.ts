// A generated map's route run (Leg.rush): the bot running it does not stop to fight, while a run
// without the flag, as every hand-made map's, still lets it (the user, 2026-12-16: generated
// conquest maps only).
import { describe, expect, it } from 'vitest';
import type { Leg } from '../routes/legs';
import { HIGH, LOW, MID, UP } from '../routes/highline';
import { LAGOON } from '../routes/lagoon';
import { CROWN, ISLETS, VAULT, WAYS } from '../routes/seraph';
import { spawn } from '../physics';
import { FLAG, KEY, TEX } from '../types';
import type { FlagState } from '../types';
import { build } from '../world';
import { Bot } from './index';
import type { Seen } from './index';

const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };

/** The shots a bot fires over `n` ticks, held at the start of a route run onto a second floor, an enemy 15 m ahead on it. */
const shots = (leg: Leg, n = 600): number => {
  const floor = (z0: number, z1: number, y: number) => ({
    min: [-30, y - 5, z0] as [number, number, number],
    max: [30, y, z1] as [number, number, number],
    top: TEX.TILE,
    side: TEX.TILE,
  });
  const world = build({
    brushes: [floor(-10, 50, 0), floor(-60, -10, 0.3)],
    teams: [
      { base: [0, 0, 40], spawns: [[0, 0, 0, 0]] },
      { base: [0, 0.3, -40], spawns: [[0, 0.3, -15, Math.PI]] },
    ],
    floor: -20,
    sun: { dir: [0, 1, 0], color: [1, 1, 1] },
    sky: [
      [0, 0, 1],
      [1, 1, 1],
    ],
    routes: [[{ from: [0, 0, 0], legs: [leg] }]],
  });
  const bot = new Bot(0, 7);
  const me: Seen = { id: 0, team: 0, state: { ...spawn(0, world, 0, 0), ammo: 60, mag: 30 } };
  const foe: Seen = { id: 9, team: 1, state: { ...spawn(1, world, 0, 1), x: 0, z: -15 } };
  let fired = 0;
  for (let k = 0; k < n; k++) {
    // Held where the run starts: only its keys are looked at.
    Object.assign(me.state, { x: 0, z: 0, held: 0 });
    fired += bot.think({ me, others: [foe], flags: [home, home], world }).keys & KEY.FIRE ? 1 : 0;
  }
  return fired;
};

describe('Bot: a route run', () => {
  it("skips the duel on a generated map's rushed run, and fights on a hand-made one's", () => {
    // Just across onto the second floor: the route's link is its way there.
    const run: Leg = { k: 'go', to: [0, -12], y: 0.3, sprint: true };
    expect(shots(run)).toBeGreaterThan(20);
    expect(shots({ ...run, rush: true })).toBe(0);
  });

  it("rushes none of the hand-made maps' legs: Highline's, Seraphfall's, the lagoon's", () => {
    const legs = [
      ...[HIGH, MID, LOW, ...WAYS].flatMap(r => [...r.flag, ...r.out, ...r.in]),
      ...Object.values(UP).flatMap(u => u.legs),
      ...CROWN.up,
      ...CROWN.down,
      ...VAULT.legs,
      ...ISLETS.flatMap(i => i.legs),
      ...LAGOON.out,
      ...LAGOON.in,
    ];
    expect(legs.length).toBeGreaterThan(50);
    expect(legs.filter(l => l.k === 'go' && l.rush)).toEqual([]);
  });
});
