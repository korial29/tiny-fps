// The garrison at work in the fort (docs/INFILTRATION.md): a real room's bots walk every round of the
// map and stand at each of the officer's posts, nobody stuck, with the player quiet at his start.
import { describe, expect, it } from 'vitest';
import { join, ticks } from '../../../test/room';
import { flanksOf } from '../bot/infiltration';
import { TICK_HZ } from '../constants/core';
import { BODYGUARDS, FLANK_R, GUARDS, ROUND_AT } from '../infiltration/data';
import { drawOf } from '../infiltration/draw';
import { ALERT } from '../infiltration/types';
import type { Vec3 } from '../infiltration/types';
import { ROLE } from '../kit';
import { canStand } from '../physics/collision';
import { Room } from '../room';
import type { PlayerState } from '../types';
import { build } from '../world';
import { FORT } from './level';
import { PLACES } from './places';

const w = build(FORT);
const { posts, shelter, rounds, start, searchlights } = PLACES;
const off = (p: PlayerState, [x, y, z]: readonly number[]) => Math.hypot(p.x - x, p.y - y, p.z - z);

/** The fewest seeds whose draws have, together, every round and every post. */
const seeds = (() => {
  const left = new Set<unknown>([...rounds, ...posts]);
  const out: number[] = [];
  for (let seed = 1; left.size && seed < 500; seed++) {
    const { post, rounds: drawn } = drawOf(PLACES, seed);
    const news = [post, ...drawn].filter(v => left.has(v));
    // A post is worth a seed; so is a good share of the rounds left.
    if (news.length >= Math.min(4, left.size)) {
      news.forEach(v => left.delete(v));
      out.push(seed);
    }
  }
  return left.size ? [] : out;
})();

describe('the fort: the garrison at work', () => {
  it('has room for a bodyguard on either side of each post and of the shelter', () => {
    for (const [x, y, z, yaw] of [...posts, [...shelter, 0]]) {
      const flanks = flanksOf(w, [x, y, z], yaw);
      expect(flanks).toHaveLength(BODYGUARDS);
      for (const f of flanks) {
        expect(Math.hypot(f[0] - x, f[1] - y, f[2] - z), `${f}`).toBeCloseTo(FLANK_R, 1);
        expect(canStand({ x: f[0], y: f[1], z: f[2] } as PlayerState, w), `${f}`).toBe(true);
      }
    }
  });

  it('is drawn whole by a few seeds', () => {
    expect(seeds.length).toBeGreaterThan(0);
    expect(seeds.length).toBeLessThan(8);
  });

  it.each(seeds)('walks its rounds and stands at its post, calm: seed %i', seed => {
    const room = new Room(
      { mode: 'assassination', infiltration: true, botRoles: { foes: [ROLE.MARINE] }, seed },
      FORT,
    );
    join(room);
    ticks(room, 2);
    const sneak = room.ctf.sneak!;
    const { draw, flanks, guards } = sneak;
    const men = room.players().filter(p => p.bot);
    expect(men).toHaveLength(1 + BODYGUARDS + GUARDS);
    /** The points each guard has not been at. */
    const left = new Map(
      [...guards].flatMap(([id, g]) =>
        g.role === 'guard' ? [[id, new Set<Vec3>(draw.rounds[g.n].points)]] : [],
      ),
    );
    const falls: string[] = [];
    for (let t = 0; t < 75 * TICK_HZ; t++) {
      room.tick();
      for (const { info, state: p } of men) {
        const g = guards.get(info.id)!;
        for (const v of left.get(info.id) ?? []) {
          if (off(p, v) < ROUND_AT + 0.1) {
            left.get(info.id)!.delete(v);
          }
        }
        if (g.role !== 'guard') {
          const spot =
            g.role === 'officer'
              ? draw.post
              : g.role === 'sentry'
                ? searchlights![g.n].post
                : flanks.post[g.n];
          expect(off(p, spot), `${g.role} ${g.n}`).toBeLessThan(ROUND_AT + 0.1);
        } else if (p.vy < -9) {
          falls.push(`${draw.rounds[g.n].points[0]} at ${p.x}, ${p.y}, ${p.z}`);
        }
      }
    }
    expect(falls).toEqual([]);
    expect(
      [...left].flatMap(([id, v]) =>
        [...v].map(p => `round of ${draw.rounds[guards.get(id)!.n].points[0]} misses ${p}`),
      ),
    ).toEqual([]);
    expect(sneak.alarm ? ALERT.ALARM : ALERT.CALM).toBe(ALERT.CALM);
    const man = room.players().find(p => !p.bot)!;
    expect(off(man.state, start)).toBeLessThan(0.1);
  });
});
