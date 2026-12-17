import { describe, expect, it } from 'vitest';
import { Sim } from '../../../../test/pilot';
import { ROOFTOPS } from '../../../shared/map';
import { go, leap } from '../../../shared/routes/legs';
import { build } from '../../../shared/world';
import { measureLines } from './format';
import { report } from './measure';
import { flyTrip } from './routes';
import { defaults, fileTargets, hold, picks } from './targets';

describe('the map report', () => {
  it('pins the report of ROOFTOPS: its symmetry gaps, clearances, racks and vertices', async () => {
    const r = await report('rooftops', ROOFTOPS);
    expect(r.measure).toEqual({
      // The test course is not mirrored: blue's roof F is 2.4 m above red's A.
      'sym.brushes': 27.3,
      'sym.unmatched': 22,
      'sym.bases': 2.4,
      'sym.spawns': 4.924,
      'sym.racks': 14.539,
      'sym.pickups': 29.3,
      'overlap.count': 0,
      'overlap.depth': 0,
      'crack.count': 0,
      'room.spawn': 12.6,
      'room.flag': 9.1,
      'room.rack': 15.6,
      'room.pickup': 0.1,
      'spawn.spacing': 3.5,
      'racks.missing': 0,
      'pickups.problems': 0,
      'verts.all': 190908,
      'verts.near': 190908,
      'verts.far': 190908,
    });
    expect(r.notes).toEqual([
      'mirror line z = 32.35',
      'sym.brushes: brush 21 (30, 8, 64) to (34, 9.6, 68) has no twin within 27.3 m',
    ]);
    // ROOFTOPS is not in MAPS: no route, and no default target.
    expect(r.routes).toEqual({});
    expect(defaults('rooftops', false)).toEqual({});
  });

  it("flies a trip's legs with the real physics: where each landed, how far from its aim, and the first that failed", () => {
    const w = build(ROOFTOPS);
    // A to B over the 4.2 m gap, then a run into the 2.4 m face of C, which ends on B, not on C.
    const f = flyTrip(w, {
      start: x => Sim.at(x).put(21, 10, 70),
      legs: [leap([21, 58], [21, 48], 10), go(21, 30, 12.4)],
    });
    expect(f.failed).toBe(1);
    expect(f.landings.map(l => [l.n, l.k, l.aim])).toEqual([
      [0, 'leap', [21, 10, 48]],
      [1, 'go', [21, 12.4, 30]],
    ]);
    // The leap lands 3.8 m short of its aim, past the edge of B (53.5 m); the run stops against C's
    // face (36 m), its feet still on B, 2.4 m under the roof it aimed for.
    expect(f.landings.map(l => [...l.at.map(v => +v.toFixed(3)), +l.miss.toFixed(3)])).toEqual([
      [21, 10, 51.788, 3.788],
      [21, 10, 36.4, 6.835],
    ]);
  });

  it('holds measures to targets, a * for one part of a name, and fails one that leaves its target', () => {
    const m = { 'route.high.red.fail': -1, 'route.high.blue.fail': 3, 'room.spawn': 1 };
    expect(picks('route', 'route.high.red.fail')).toBe(true);
    expect(picks('route.*.red.fail', 'route.high.red.fail')).toBe(true);
    expect(picks('route.*.red.fail', 'route.high.blue.fail')).toBe(false);
    expect(picks('room', 'route.high.red.fail')).toBe(false);
    const checks = hold(m, { 'route.*.*.fail': [-1, 0], 'room.spawn': [1.2, 0.25] });
    expect(checks.map(c => [c.name, c.ok])).toEqual([
      ['route.high.red.fail', true],
      ['route.high.blue.fail', false],
      ['room.spawn', true],
    ]);
    // Only the names shown are held; an unknown name throws.
    expect(hold(m, { 'route.*.*.fail': [-1, 0] }, ['room.spawn'])).toEqual([]);
    expect(() => hold(m, { 'room.flag': [0, 1] })).toThrow(/unknown measure room.flag/);
    expect(
      fileTargets({ 'room.spawn': [2, 1], highline: { 'room.spawn': [1, 0] } }, 'highline'),
    ).toEqual({
      'room.spawn': [1, 0],
    });
    expect(defaults('highline', true)['overlap.count']).toEqual([0, 0]);
    expect(defaults('landfall', true)['overlap.count']).toBeUndefined();
  });

  it('prints a line per measure with its unit, and its delta and OK or FAIL when held', async () => {
    const r = await report('rooftops', ROOFTOPS, false);
    const names = ['sym.bases', 'racks.missing'];
    const lines = measureLines(r, names, hold(r.measure, { 'sym.bases': [0, 0.001] }));
    expect(lines[0]).toMatch(/^sym\.bases +2\.4 m +target 0 \+-0\.001 +delta \+2\.4 +FAIL$/);
    expect(lines[1]).toMatch(/^racks\.missing +0$/);
  });
});
