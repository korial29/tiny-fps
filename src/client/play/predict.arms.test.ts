// The prediction against the room with the guns: fire, the weapons a rank gives and their
// reloads, the packs, going down and back. The harness is test/arms.ts.
import { describe, expect, it } from 'vitest';
import { AMMO_MAX, DOWN_TICKS, NADE_MAX } from '../../shared/constants/guns';
import { ROLE } from '../../shared/kit';
import { ROOFTOPS } from '../../shared/map';
import { KEY } from '../../shared/types';
import { LAGS, RACK, race, play } from '../../../test/arms';

describe('prediction against the room', () => {
  it('agrees with the host exactly on a run of random fire: ammo, cool and shots, under every lag', () => {
    for (const team of [0, 1]) {
      for (const seed of [7, 99, 2024]) {
        const steps = play(seed, team);
        for (const [name, lag] of LAGS) {
          const r = race(lag, steps, team, [], [], true);
          const label = `team ${team}, seed ${seed}, ${name} lag`;
          expect([r.worst, r.end, r.final, r.differing], label).toEqual([0, 0, 0, []]);
          // The guards: the rank-1 pistol fired, many times, and went on after a fall.
          expect(r.gun, label).toBeGreaterThanOrEqual(AMMO_MAX - 1);
          expect(r.shots, label).toBeGreaterThan(10);
          expect(r.checked, label).toBeGreaterThan(500);
        }
      }
    }
  }, 60_000);

  it('agrees with the host exactly with the rifle’s launcher: the grenades, their cooldown and the rounds between, under every lag', () => {
    const put = (n: number, keys: (k: number) => number) =>
      Array.from({ length: n }, (_, k) => ({ keys: keys(k), yaw: 0, pitch: 0.4 }));
    // A rank-2 marine, 300 steps with the rifle in hand: FIRE held in bursts, a double click
    // every 37 steps (some inside the cooldown, more than the launcher holds).
    const steps = [
      ...put(
        300,
        k => KEY.RIFLE | (k % 50 < 30 ? KEY.FIRE : 0) | (k % 37 === 5 ? KEY.FIRE | KEY.SPECIAL : 0),
      ),
    ];
    for (const [name, lag] of LAGS) {
      const r = race(lag, steps, 0, [], [], true, { rank: 2 });
      expect([r.worst, r.end, r.final, r.differing], `${name} lag`).toEqual([0, 0, 0, []]);
      expect(r.lastDiffering, `${name} lag`).toEqual([]);
      expect(r.lobs, `${name} lag`).toBe(NADE_MAX);
    }
  }, 60_000);

  it('agrees with the host exactly with the flak shotgun: a barrel, both, the break-open reloads, under every lag', () => {
    const put = (n: number, keys: (k: number) => number) =>
      Array.from({ length: n }, (_, k) => ({ keys: keys(k), yaw: 0, pitch: 0.2 }));
    // A rank-5 marine, 400 steps with the shotgun in hand (RAIL and RIFLE): FIRE held in bursts,
    // both barrels every 41 steps, a reload asked every 97, and a turn to the gun now and then.
    const steps = [
      ...put(
        400,
        k =>
          (k % 120 < 110 ? KEY.RAIL | KEY.RIFLE : 0) |
          (k % 50 < 30 ? KEY.FIRE : 0) |
          (k % 41 === 5 ? KEY.SPECIAL : 0) |
          (k % 97 === 50 ? KEY.RELOAD : 0),
      ),
    ];
    for (const [name, lag] of LAGS) {
      const r = race(lag, steps, 0, [], [], true, { rank: 5 });
      expect([r.worst, r.end, r.final, r.differing], `${name} lag`).toEqual([0, 0, 0, []]);
      expect(r.lastDiffering, `${name} lag`).toEqual([]);
      expect(r.flaks, `${name} lag`).toBeGreaterThanOrEqual(6);
    }
  }, 60_000);

  it('agrees with the host exactly with the Hunter’s wrist laser: the stream, the switches, under every lag', () => {
    const put = (n: number, keys: (k: number) => number) =>
      Array.from({ length: n }, (_, k) => ({ keys: keys(k), yaw: 0, pitch: 0.2 }));
    // A rank-6 Hunter.
    const steps = [
      // Bursts, G and R now and then (neither does anything), and turns to the blades and back.
      ...put(
        600,
        k =>
          (k % 120 < 110 ? KEY.RAIL | KEY.RIFLE : KEY.BLADE) |
          (k % 50 < 40 ? KEY.FIRE : 0) |
          (k % 41 === 5 ? KEY.SPECIAL : 0) |
          (k % 97 === 50 ? KEY.RELOAD : 0),
      ),
    ];
    for (const [name, lag] of LAGS) {
      const r = race(lag, steps, 0, [], [], true, { role: ROLE.HUNTER, rank: 6 });
      expect([r.worst, r.end, r.final, r.differing], `${name} lag`).toEqual([0, 0, 0, []]);
      expect(r.lastDiffering, `${name} lag`).toEqual([]);
      expect(r.pulses, `${name} lag`).toBeGreaterThan(60);
    }
  }, 60_000);

  it('agrees with the host exactly on the secondary fire: the pistol’s bursts and the rail gun’s rings, under every lag', () => {
    for (const hand of [0, KEY.RAIL]) {
      // A rank-6 marine, 300 steps: G every 11 steps (some inside a burst or an overheat), FIRE
      // held in stretches between.
      const steps = Array.from({ length: 300 }, (_, k) => ({
        keys: hand | (k % 11 === 3 ? KEY.SPECIAL : 0) | (k % 60 > 40 ? KEY.FIRE : 0),
        yaw: 0,
        pitch: 0,
      }));
      for (const [name, lag] of LAGS) {
        const r = race(lag, steps, 0, [], [], true, { rank: 6 });
        expect([r.worst, r.end, r.final, r.differing], `${hand} ${name} lag`).toEqual([
          0,
          0,
          0,
          [],
        ]);
        // 12: the pistol's slower cadence (GUN_COOLDOWN 15, the user 2026-12-10) fires 15 (20 before).
        expect(hand ? r.rings : r.shots, `${hand} ${name} lag`).toBeGreaterThan(hand ? 2 : 12);
      }
    }
  }, 60_000);

  it('agrees with the host exactly when an ammo pack lands between two inputs, under every lag', () => {
    // The pick-up is the host's, like a hit: the snapshot carries the new ammo and the replay of the
    // unacked inputs goes on from it. Here it lands at known inputs, the reference with it.
    for (const team of [0, 1]) {
      for (const seed of [7, 99]) {
        const steps = play(seed, team);
        for (const [name, lag] of LAGS) {
          const r = race(lag, steps, team, [], [], true, { grants: [300, 301, 700, 1100] });
          const label = `team ${team}, seed ${seed}, ${name} lag`;
          expect([r.worst, r.end, r.final, r.differing], label).toEqual([0, 0, 0, []]);
          expect(r.granted, label).toBeGreaterThanOrEqual(1);
          expect(r.checked, label).toBeGreaterThan(500);
        }
      }
    }
  }, 60_000);

  it('agrees with the host in the end when a real ammo pack on the start roof is run over with the gun half empty', () => {
    // Where red's gun rack stood, by the pack.
    const rack = RACK[0];
    const pack: [number, number, number] = [14, 10, 66];
    const from = ROOFTOPS.teams[0].spawns[0];
    const to = (a: number[], b: number[]) => Math.atan2(-(b[0] - a[0]), -(b[2] - a[2]));
    const d = Math.hypot(rack[0] - from[0], rack[2] - from[2]);
    const put = (n: number, keys: number, yaw: number) =>
      Array.from({ length: n }, (_, k) => ({
        keys: keys & (k % 2 ? ~KEY.FIRE : ~0),
        yaw,
        pitch: 0,
      }));
    // There, 200 steps of taps, then over the pack tapping on, and still.
    const steps = [
      ...put(Math.round((d - 0.5) * 10) + 3, KEY.FORWARD, to(from, rack)),
      ...put(200, KEY.FIRE, to(from, rack)),
      ...put(60, KEY.FORWARD | KEY.FIRE, to(rack, pack)),
      ...put(60, KEY.FIRE, to(rack, pack)),
    ];
    for (const [name, lag] of LAGS) {
      const r = race(lag, steps, 0, [], [], true, { def: { ...ROOFTOPS, ammo: [pack] } });
      // The reference has no pack: the host's gun is fuller, and the prediction matches the host.
      expect(r.hostAmmo, `${name} lag`).toBeGreaterThan(r.ammo);
      expect(r.lastDiffering, `${name} lag`).toEqual([]);
    }
  }, 60_000);

  it('agrees with the host exactly through down and respawn, under every lag: no move, no shot, then the spawn', () => {
    for (const team of [0, 1]) {
      for (const seed of [7, 99]) {
        const steps = play(seed, team);
        // Hit while firing and running, twice close together (the second lands on a body that is down) and later.
        const downs = [150, 160, 700, 701 + DOWN_TICKS, 1300];
        for (const [name, lag] of LAGS) {
          const r = race(lag, steps, team, [], downs, true);
          const label = `team ${team}, seed ${seed}, ${name} lag`;
          expect([r.worst, r.end, r.final, r.differing], label).toEqual([0, 0, 0, []]);
          // He lay down in the snapshots, and got up again at a spawn each time.
          expect(r.lying, label).toBeGreaterThan(DOWN_TICKS / 2);
          expect(r.respawns, label).toBeGreaterThanOrEqual(downs.length - 1);
          expect(r.checked, label).toBeGreaterThan(300);
        }
      }
    }
  }, 60_000);
});
