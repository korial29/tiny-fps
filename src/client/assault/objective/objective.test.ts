// The landing's points at stake and the player's objective (the user, 2026-12-24: "the objective is
// not clear at all"), and their rings, on the real beachhead.
import { describe, expect, it } from 'vitest';
import { Assault } from '../../../shared/assault/match';
import { HOLD as SUMMIT_HOLD, TAKE } from '../../../shared/assault/data';
import type { HoldZone } from '../../../shared/assault/types';
import { TICK_HZ } from '../../../shared/constants/core';
import { mapOf } from '../../../shared/maps';
import type { Snapshot } from '../../../shared/types';
import { build } from '../../../shared/world';
import { HOLD } from '../../../shared/zone/data';
import { STRIDE } from '../../mesh';
import type { Out } from '../../verts';
import { marks } from '../../hud/marks';
import { RING } from './data';
import { pointRings } from './rings';
import { orderOf, pointsOf } from '.';

const world = build(mapOf('landfall', 'assault'));
const def = world.def.assault!;
/** A player at the foot of `z`; even ids are red, who land. */
const at = (id: number, z: HoldZone, down = 0) =>
  ({ id, x: z.at[0], y: z.at[1], z: z.at[2], down }) as Snapshot['players'][number];
const team = (id: number) => id % 2;
const see = (a: Assault, players: Snapshot['players'], over = false) =>
  pointsOf(def, { assault: a.wire(), players, over }, team);

describe("the landing's points at stake", () => {
  const [one, two] = def.bunkers.map(b => b.zone);

  it('are the bunkers while the summit is locked, then the summit alone, and none at the end', () => {
    const a = new Assault(def);
    expect(see(a, []).map(p => [p.name, p.holder])).toEqual([
      ['Bunker 1', 1],
      ['Bunker 2', 1],
    ]);
    a.fallen[1] = true;
    expect(see(a, []).map(p => p.name)).toEqual(['Summit']);
    expect(see(a, [], true)).toEqual([]);
    expect(pointsOf(undefined, undefined, team)).toEqual([]);
  });

  it('tell who stands in them, the dead left out, and the hold done', () => {
    const a = new Assault(def);
    a.held[0] = (TAKE / 3) * TICK_HZ;
    const [p] = see(a, [at(0, one), at(1, one, 5)]);
    expect(p).toMatchObject({ holder: 0, left: (TAKE * 2) / 3 });
    expect(p.share).toBeCloseTo(1 / 3);
    expect(see(a, [at(0, one), at(1, one)])[0].holder).toBe(HOLD.CONTESTED);
  });

  it('give each side its objective', () => {
    const a = new Assault(def);
    const say = (lands: boolean, players: Snapshot['players'], me?: Snapshot['players'][number]) =>
      orderOf(see(a, players), lands, me)?.text;
    const [red, blue] = [at(0, one), at(1, one)];
    expect(say(true, [])).toBe(`Objective · take a bunker: stay ${TAKE} s in its zone`);
    expect(say(true, [red], red)).toBe(`Taking Bunker 1 · stay in the zone · ${TAKE} s`);
    expect(say(true, [red, blue], red)).toBe('Bunker 1 contested · clear the defenders');
    expect(say(false, [])).toBe('Objective · defend the bunkers');
    expect(say(false, [at(0, two)])).toBe(`Bunker 2 falls in ${TAKE} s · get in its zone`);
    expect(say(false, [red, blue], blue)).toBe('Bunker 1 contested · clear the attackers');
    a.fallen[0] = true;
    expect(say(true, [])).toBe(`Objective · take the summit: stay ${SUMMIT_HOLD} s in its zone`);
    expect(say(false, [])).toBe('Objective · defend the summit');
    expect(orderOf([], true, red)).toBeUndefined();
  });

  it('ring the summit on its floor, all round, and no bunker', () => {
    const a = new Assault(def);
    const quads = () => {
      const out: Out = [];
      pointRings(out, world, see(a, []), () => [0, 0, 1], 0);
      return out.length / STRIDE / 6;
    };
    expect(quads()).toBe(0);
    a.fallen[0] = true;
    expect(quads()).toBe(RING.sides);
  });

  it('are told by a badge with their sign and the hold done', () => {
    const a = new Assault(def);
    a.held[1] = (TAKE / 2) * TICK_HZ;
    const [, m] = marks({
      eye: [0, 0, 0],
      id: 0,
      team: 0,
      yaw: 0,
      flags: [],
      bases: [],
      where: () => undefined,
      project: () => [0.5, 0.5],
      points: see(a, []),
    });
    expect(m).toMatchObject({ kind: 'point', team: 1, badge: { sign: '2', share: 0.5 } });
    expect(m.text).toMatch(/^Bunker 2 50% · \d+ m$/);
  });
});
