import { describe, expect, it } from 'vitest';
import { strike } from '../../blade';
import { TICK_HZ } from '../../constants/core';
import { ROLE } from '../../kit';
import { HIGHLINE } from '../../map';
import { eyeHeight, spawn } from '../../physics';
import { blast, fly, launch } from '../../plasma';
import { RAIL_RANGE } from '../../constants/guns';
import { beam } from '../../rail';
import { Room } from '../../room';
import { MODE } from '../../types';
import type { PlayerState } from '../../types';
import { build } from '../../world';
import { WAVE_BREAK, XENOS } from '..';
import { girthOf, tallOf } from './body';
import { CRAWLER_BOX, KIND } from './data';

const world = build(HIGHLINE);
const me = { ...spawn(1, world, 0, 0), pitch: 0 };
const [fx, fz] = [-Math.sin(me.yaw), -Math.cos(me.yaw)];
/** A body `d` metres ahead of `me`, its feet `dy` over his, as a crawler or a man. */
const foe = (d: number, dy: number, over: Partial<PlayerState> = {}): PlayerState => ({
  ...me,
  id: 2,
  x: me.x + fx * d,
  y: me.y + dy,
  z: me.z + fz * d,
  crawler: true,
  ...over,
});
/** `me` with a level look: his eye `h` metres over the feet of a body standing at `foe`'s `dy`. */
const under = (h: number) => eyeHeight(me) - h;

describe('the body hits meet on a crawler', () => {
  // The user, 2026-12-12: its hitbox matches what is seen, for every weapon, on the ground and leaping.
  const modes = [MODE.GROUND, MODE.AIR];

  it('lets a ball pass at 0.7 m and stops it at 0.3 m', () => {
    for (const mode of modes) {
      const shot = (h: number, over = {}) =>
        fly(world, launch(me, 0), 5, [foe(3, under(h), { mode, ...over })]);
      expect(shot(0.7)).toBeUndefined();
      expect(shot(0.3)?.id).toBe(2);
      expect(shot(0.7, { crawler: undefined })?.id).toBe(2);
    }
  });

  it('lets a beam pass at 0.7 m and beside its legs, and stops it at 0.3 m', () => {
    for (const mode of modes) {
      const rail = (h: number, side = 0) => {
        const f = foe(3, under(h), { mode });
        const at = { ...f, x: f.x - fz * side, z: f.z + fx * side };
        return beam(world, me, [at], RAIL_RANGE, [0, 0], false).hit;
      };
      expect(rail(0.7)).toBeUndefined();
      expect(rail(0.3)?.id).toBe(2);
      expect(rail(0.3, 0.25)?.id).toBe(2);
      expect(rail(0.3, 0.37)).toBeUndefined();
    }
  });

  it("ends the rail gun's seeking bolt on its small body, not on a man's", () => {
    const f = foe(3, under(0.7), { mode: modes[0] });
    const { hit, at } = beam(world, me, [f]);
    expect(hit?.id).toBe(2);
    // Its cap is round (nearest()), its radius over its top at most.
    expect(at![1]).toBeLessThanOrEqual(f.y + CRAWLER_BOX[1] + CRAWLER_BOX[0]);
    expect(beam(world, me, [{ ...f, y: f.y - 0.5 }]).hit).toBeUndefined();
  });

  it('lets a cut or a fist pass whose feet are 0.7 m over it, not 0.3 m', () => {
    for (const reach of [
      { reach: 2.5, arc: 1 },
      { reach: 1.2, arc: 0.6 },
    ]) {
      for (const mode of modes) {
        expect(strike(world, me, [foe(1.2, -0.7, { mode })], reach)).toHaveLength(0);
        expect(strike(world, me, [foe(1.2, -0.3, { mode })], reach)).toHaveLength(1);
      }
    }
  });

  it('takes a blast by the distance to its own top', () => {
    const f = foe(3, 1);
    const at = (h: number, over = {}) =>
      blast(world, [f.x, f.y + h, f.z], { ...f, ...over }, 1, 10);
    expect(at(0.3)).toBe(10);
    expect(at(1)).toBe(5);
    expect(at(1.6)).toBe(0);
    expect(at(1.6, { crawler: undefined })).toBe(10);
  });

  it('is the one the host tests with, as each shooter drew it', () => {
    const r = new Room({ mode: 'survival', bots: 0, botSkill: 2, crawlers: 'only' }, HIGHLINE);
    const conn = { send: () => undefined };
    r.connect(conn);
    r.receive(conn, JSON.stringify({ t: 'join', name: 'p', role: ROLE.NINJA, tone: 2 }));
    for (let k = 0; k < (WAVE_BREAK + 1) * TICK_HZ; k++) {
      r.tick();
    }
    const man = r.players().find(p => p.info.team !== XENOS)!;
    const seen = r.enemies(man, r.ticks);
    expect(r.players().some(p => p.info.kind === KIND.CRAWLER)).toBe(true);
    expect(seen.length).toBeGreaterThan(0);
    for (const q of seen) {
      expect([girthOf(q), tallOf(q)]).toEqual(CRAWLER_BOX);
    }
    expect(tallOf(man.state)).toBeGreaterThan(1);
  });
});
