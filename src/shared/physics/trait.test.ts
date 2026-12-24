// A slowed body (a conquest army's Heavy, the user, 2026-12-24) makes every jump its class makes:
// takeOff() gives it its class's speed in the air, its ground speed alone drops.
import { describe, expect, it } from 'vitest';
import { Sim } from '../../../test/pilot';
import { HIGH, LOW, MID, fly, trip } from '../../../test/routes';
import type { Route } from '../../../test/routes';
import { SPRINT_SPEED } from '../constants/movement';
import { touches } from '../ctf';
import { KITS, ROLE, kitOf } from '../kit';
import { HIGHLINE } from '../map';
import { CHAINS, HALO, RIBS, twin } from '../routes/seraph';
import { SERAPH } from '../seraph';
import { EV, KEY } from '../types';
import { build } from '../world';
import { spawn } from './state';

const HEAVY = { pace: 0.85, armor: 3 };
const highline = build(HIGHLINE);
const seraph = build(SERAPH);
const ROUTES: [string, Route, boolean][] = [
  ['Highline high', HIGH, false],
  ['Highline middle', MID, false],
  ['Highline low', LOW, false],
  ['Halo', HALO, true],
  ['Ribs', RIBS, true],
  ['Chains', CHAINS, true],
];

describe('a slowed body', () => {
  for (const role of [ROLE.MARINE, ROLE.HUNTER]) {
    for (const [name, r, stone] of ROUTES) {
      it(`of class ${role} crosses the ${name} and back, never falling`, () => {
        const w = stone ? seraph : highline;
        const s = new Sim(spawn(0, w, r.start, 0), w);
        s.kit = kitOf(role, w.def, undefined, undefined, HEAVY);
        expect(s.kit.sprint).toBe(SPRINT_SPEED * 0.85);
        const legs = stone ? trip(r, 'red', twin) : trip(r, 'red');
        const there = fly(s, legs.there);
        expect(there, JSON.stringify(there.failed)).toMatchObject({ ok: true });
        expect(touches(s.p, w.def.teams[1].base)).toBe(true);
        const back = fly(s, legs.back);
        expect(back, JSON.stringify(back.failed)).toMatchObject({ ok: true });
        expect(s.ev & EV.RESPAWN).toBe(0);
      });
    }
  }

  it('runs slower, and takes off at its class’s sprint, no faster', () => {
    const speed = (s: Sim) => Math.hypot(s.p.vx, s.p.vz);
    const s = Sim.at(highline);
    s.kit = kitOf(ROLE.MARINE, highline.def, undefined, undefined, HEAVY);
    s.run(70, KEY.FORWARD | KEY.SPRINT);
    expect(speed(s)).toBeCloseTo(SPRINT_SPEED * 0.85, 3);
    s.step(KEY.FORWARD | KEY.SPRINT | KEY.JUMP);
    expect(speed(s)).toBeCloseTo(SPRINT_SPEED, 3);
  });
});

describe('a trait’s kit', () => {
  it('is built once for each trait object, and leaves the class’s alone', () => {
    const before = { ...KITS[0] };
    const kit = kitOf(0, HIGHLINE, undefined, undefined, HEAVY);
    expect(kitOf(0, HIGHLINE, undefined, undefined, HEAVY)).toBe(kit);
    expect(kitOf(0, HIGHLINE)).toBe(KITS[0]);
    expect(KITS[0]).toEqual(before);
    expect(kitOf(0, HIGHLINE, 5, undefined, HEAVY).rank).toBe(5);
    expect(kitOf(0, HIGHLINE, undefined, undefined, { health: 0.75 }).hp).toBe(6);
  });
});
