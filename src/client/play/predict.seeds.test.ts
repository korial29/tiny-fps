import { describe, expect, it } from 'vitest';
import { STRIKE, step } from '../../shared/gun';
import { ROOFTOPS } from '../../shared/map';
import { spawn } from '../../shared/physics';
import { onWire } from '../../shared/protocol/input';
import { kitOf } from '../../shared/kit';
import { KEY, MODE, TEX } from '../../shared/types';
import { build } from '../../shared/world';
import type { WorldDef } from '../../shared/world';
import * as lines from '../../../test/lines';
import { Sim } from '../../../test/pilot';
import { holstered } from '../../shared/gun/stow';
import { world, script, SEEDS, LAGS, race, COURSE, MOMENTS, cover } from './predict.seeds.setup';

describe('prediction against the room', () => {
  it('fires no shot while the gun is put away for a parkour move, host and prediction alike', () => {
    // The course with a roll for the hard landing, and the plain one; FIRE tapped all along (two
    // steps held, two let go: the pistol fires as it is let go).
    const rolled = Sim.at(world, 0);
    lines.gapAB(rolled);
    lines.ledgeBC(rolled);
    lines.alleyCE(rolled, true);
    lines.ledgeE(rolled);
    lines.wallrunE(rolled);
    for (const course of [COURSE.inputs, rolled.inputs]) {
      const tapped = course.map((i, k) => ({ ...i, keys: i.keys | (k % 4 < 2 ? KEY.FIRE : 0) }));
      // The same inputs on the bare sim: where the gun is away, no shot; elsewhere it does fire.
      // A rank-1 marine: the pistol from the spawn (rank/).
      const ref = spawn(0, world, 0, 0, kitOf(undefined, ROOFTOPS, 1));
      const seen = new Set<number>();
      let [shots, away] = [0, 0];
      tapped.forEach((i, k) => {
        const fired = step(
          ref,
          onWire({ ...i, seq: k }),
          world,
          0,
          true,
          [],
          kitOf(undefined, ROOFTOPS, 1),
        );
        seen.add(ref.mode);
        if (holstered(ref)) {
          away++;
          expect(fired, `step ${k}, mode ${ref.mode}`).toBe(STRIKE.NONE);
          expect(ref.charge ?? 0, `step ${k}`).toBe(0);
        }
        shots += +(fired === STRIKE.SHOT);
      });
      expect(away).toBeGreaterThan(60);
      expect(shots).toBeGreaterThan(5);
      // The run went through every move that puts it away.
      for (const m of [MODE.HANG, MODE.CLIMB, MODE.WALLRUN]) {
        expect(seen.has(m), `mode ${m}`).toBe(true);
      }
      expect(seen.has(MODE.ROLL) || seen.has(MODE.HARD)).toBe(true);
      // And the room and the predictor agree on it, step for step.
      for (const [name, lag] of LAGS) {
        const r = race(lag, tapped, 0, [], [], true);
        expect(r.worst, `${name} lag`).toBe(0);
        expect(r.final, `${name} lag`).toBe(0);
        expect(r.differing, `${name} lag`).toEqual([]);
        expect(r.shots, `${name} lag`).toBe(shots);
      }
    }
  }, 60_000);

  it('agrees with the host exactly when a tackle lands, in every move, under every lag', () => {
    const free = race(LAGS[1][1], COURSE.inputs);
    for (const [name, lag] of LAGS) {
      const r = race(lag, COURSE.inputs, 0, MOMENTS);
      expect(r.worst, `${name} lag`).toBe(0);
      expect(r.end, `${name} lag`).toBe(0);
      expect(r.final, `${name} lag`).toBe(0);
      // The stumble itself, the timer and the knocked speed included, and the snapshots showed it.
      expect(r.differing, `${name} lag`).toEqual([]);
      expect(r.stunned, `${name} lag`).toBeGreaterThan(MOMENTS.length * 10);
      // Most snapshots were compared, the ones just before a tackle's own apart.
      expect(r.checked, `${name} lag`).toBeGreaterThan(500);
      // A guard: the tackles did change the run.
      expect(r.at, `${name} lag`).not.toEqual(free.at);
    }
  }, 60_000);

  it('agrees with the host exactly over a vault and a vault onto a box, under every lag', () => {
    // ROOFTOPS and, on the start roof (y 10), a hurdle 1 m high and 0.3 m deep across the run north
    // from the first spawn, and a box 1 m high and 3 m deep beside it to come back south onto.
    const def: WorldDef = {
      ...ROOFTOPS,
      brushes: [
        ...ROOFTOPS.brushes,
        { min: [4, 10, 62], max: [9, 11, 62.3], top: TEX.TILE, side: TEX.BRICK },
        { min: [10, 10, 60], max: [13, 11, 63], top: TEX.TILE, side: TEX.BRICK },
      ],
    };
    const s = Sim.at(build(def), 0);
    s.goTo(6, 59, { sprint: true });
    // A guard: over the hurdle, then onto the box (on its top, running) and off its far end.
    expect(s.modes.has(MODE.VAULT)).toBe(true);
    s.modes.clear();
    s.goTo(11.5, 58);
    s.until(p => p.z > 61.5, KEY.FORWARD | KEY.SPRINT, Math.PI, 120);
    expect(s.modes.has(MODE.VAULT)).toBe(true);
    expect(s.p).toMatchObject({ mode: MODE.GROUND, y: 11 });
    s.goTo(11.5, 66, { sprint: true });
    s.settle();
    expect(s.p.y).toBe(10);
    for (const [name, lag] of LAGS) {
      const r = race(lag, s.inputs, 0, [], [], false, { def });
      expect(r.worst, `${name} lag`).toBe(0);
      expect(r.end, `${name} lag`).toBe(0);
      expect(r.final, `${name} lag`).toBe(0);
    }
  }, 60_000);

  it('makes every predicted run actually jump, climb, bump, fall, respawn and press on walls', () => {
    // Guards the scripts: a run that never left spawn would agree trivially.
    for (const seed of [12345, ...SEEDS]) {
      const c = cover(script(seed));
      expect(c.platform, `seed ${seed}, platform`).toBe(Math.fround(12.6));
      // 12.4 m is the roof, 12.85 m the pipe lying on it.
      expect(c.high, `seed ${seed}, high roof`).toBeGreaterThanOrEqual(Math.fround(12.4));
      expect(c.stairs, `seed ${seed}, stairs`).toBeGreaterThanOrEqual(6);
      expect(c.respawns, `seed ${seed}, respawns`).toBeGreaterThanOrEqual(1);
      expect(c.low, `seed ${seed}, low`).toBeLessThan(ROOFTOPS.floor + 5);
      expect(c.bump, `seed ${seed}, bumps`).toBeGreaterThanOrEqual(2);
      expect(c.walls, `seed ${seed}, walls`).toBeGreaterThan(10);
    }
  });
});
