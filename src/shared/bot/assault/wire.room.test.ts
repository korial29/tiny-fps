// The landing's bots and the barbed wire (assault/wire.ts): their mesh leaves the strips out, walkers'
// and climbers', so their ways go round; one caught walks out by the nearer side. And they leave the
// fight for no rack, a lone one of each weapon on the map (the user, 2026-12-22), one side's alone.
import { describe, expect, it } from 'vitest';
import { WIRE_PAST, WIRE_SPEED } from '../../assault/data';
import { wireAt } from '../../assault/wire';
import { TICK_HZ } from '../../constants/core';
import { navOf, path } from '../../nav';
import type { Vec3 } from '../../nav';
import { floors } from '../../nav/geometry';
import { Room } from '../../room';
import type { Player } from '../../room/shared';
import { build } from '../../world';
import type { WorldDef } from '../../world';
import { BEACHHEAD, WIRED, WIRES } from '../../../../test/assault';
import { join } from '../../../../test/room';
import { outOf } from '.';

const world = build(WIRED);

describe('the bots’ mesh', () => {
  it.each([false, true])('has no floor in the wire, and ways round it (climbing: %s)', climbs => {
    for (const [z, x0, x1] of [
      [-30, -38, -26],
      [-22, -36, -28],
    ]) {
      const from: Vec3 = [x0, 1, z];
      const steps = path(navOf(world, climbs), world, from, [x1, 1, z]);
      expect(steps.at(-1)!.to[0]).toBeCloseTo(x1);
      let at = from;
      for (const { to } of steps) {
        for (let k = 0; k <= 50; k++) {
          const [x, , z2] = at.map((v, n) => v + ((to[n] - v) * k) / 50);
          expect(wireAt(world, { x, y: 1, z: z2 })).toBeUndefined();
        }
        at = to;
      }
    }
  });

  it('keeps the floor of another height, over the wire or far under it', () => {
    const high = WIRES.map(r => ({
      ...r,
      a: [r.a[0], 9, r.a[2]] as Vec3,
      b: [r.b[0], 9, r.b[2]] as Vec3,
    }));
    const def: WorldDef = { ...WIRED, assault: { ...WIRED.assault!, wires: high } };
    expect(floors(build(def))).toEqual(floors(build(BEACHHEAD)));
    expect(floors(world).length).toBeGreaterThan(floors(build(BEACHHEAD)).length);
  });
});

describe('a bot caught in the wire', () => {
  it('makes for the nearer side, the other one where another run crosses that', () => {
    const p = { x: -31.5, y: 1, z: -30 };
    expect(outOf(world, WIRES[0], p)[0]).toBeCloseTo(-31 + WIRE_PAST);
    const twice: WorldDef = {
      ...WIRED,
      assault: {
        ...WIRED.assault!,
        wires: [WIRES[0], { ...WIRES[0], a: [-30, 1, -40], b: [-30, 1, -20] }],
      },
    };
    expect(outOf(build(twice), WIRES[0], p)[0]).toBeCloseTo(-33 - WIRE_PAST);
  });

  it('walks out of it', () => {
    const room = new Room({ mode: 'assault', bots: 5 }, WIRED);
    join(room, 'me');
    room.tick();
    const a = room.ctf.assault!;
    const bots = ([...room['peers'].values()] as Player[]).filter(p => p.bot);
    a.aboard.clear();
    const inside = new Map(bots.map((p, k) => [p, -31.6 - 0.8 * (k % 2)]));
    const rows = [...inside].map(([p, x], k) => ({ p, x, z: -36 + 3 * k }));
    for (const { p, x, z } of rows) {
      Object.assign(p.state, { x, y: 1, z, vx: 0, vz: 0 });
    }
    // At most 0.6 m to go at WIRE_SPEED, and half a second to turn and set off.
    const out = new Map<Player, number>();
    for (let k = 0; k < (1 / WIRE_SPEED + 0.5) * TICK_HZ; k++) {
      room.tick();
      for (const { p } of rows) {
        if (!wireAt(room.world, p.state) && !out.has(p)) {
          out.set(p, p.state.x);
        }
      }
    }
    expect(rows.length).toBe(4);
    for (const { p, x } of rows) {
      expect(out.get(p)! > -32).toBe(x > -32);
    }
  });
});

describe('the racks', () => {
  it('draw no bot from the landing, whichever side’s they are', () => {
    // One of each on the map, the attackers' side alone, by the way up.
    const [red, blue] = BEACHHEAD.teams;
    const lone = { rifle: [-20, 1, -5], blade: [-20, 1, 5], rail: [-10, 1, 0] };
    const bare = Object.fromEntries(
      Object.entries(red).filter(([k]) => ['spawns', 'base'].includes(k)),
    );
    const def = {
      ...BEACHHEAD,
      teams: [
        { ...bare, ...lone },
        { ...bare, spawns: blue.spawns, base: blue.base },
      ],
    } as unknown as WorldDef;
    const room = new Room({ mode: 'assault', bots: 7 }, def);
    join(room, 'me');
    const spots = Object.values(lone).map(v => v.join());
    let seen = 0;
    for (let k = 0; k < 60 * TICK_HZ; k++) {
      room.tick();
      for (const p of [...room['peers'].values()] as Player[]) {
        if (p.bot) {
          // Its weapons spent, as a long fight leaves them.
          Object.assign(p.state, { ammo: Math.min(p.state.ammo, 0), mag: 0, rifle: -1 });
          const goal = p.bot['goal'];
          seen += +!!goal;
          expect(spots).not.toContain(goal?.join());
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});
