// The prediction against the room in melee: fists, the xeno, the Hunter, the katana and a
// course with fire held. The harness is test/arms.ts.
import { describe, expect, it } from 'vitest';
import { DOWN_TICKS } from '../../shared/constants/guns';
import { HEAVY_MAX } from '../../shared/constants/blade';
import { BLOW, STING } from '../../shared/constants/health';
import { STRIKE, step } from '../../shared/gun';
import { ROOFTOPS } from '../../shared/map';
import { spawn } from '../../shared/physics';
import { onWire } from '../../shared/protocol/input';
import { ROLE, kitOf } from '../../shared/kit';
import { EV, KEY, MODE } from '../../shared/types';
import type { Input, PlayerState } from '../../shared/types';
import { world, LAGS, race, COURSE, MOMENTS, fence } from '../../../test/arms';

describe('prediction against the room', () => {
  it('agrees with the host exactly on a brawl with bare fists: chains, hooks and lunges, marine and ninja, under every lag', () => {
    let s = 4242;
    const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    const steps: Omit<Input, 'seq'>[] = [];
    let [keys, every, yaw, turn] = [0, 5, ROOFTOPS.teams[0].spawns[0][3], 0];
    for (let k = 0; k < 1500; k++) {
      if (k % 30 === 0) {
        keys =
          (rnd() < 0.7 ? KEY.FORWARD : 0) |
          (rnd() < 0.5 ? KEY.SPRINT : 0) |
          (rnd() < 0.1 ? KEY.JUMP : 0) |
          (rnd() < 0.1 ? KEY.CROUCH : 0) |
          (rnd() < 0.15 ? KEY.DASH : 0);
        // Presses this many steps apart: some in a blow's recovery, some after it.
        every = [3, 5, 8, 12, 21][Math.floor(rnd() * 5)];
        turn = (rnd() - 0.5) * 0.08;
      }
      yaw += turn;
      steps.push({
        keys: KEY.FISTS | keys | (k % every === 0 ? KEY.FIRE : 0),
        yaw: ((yaw % 6.2832) + 6.2832) % 6.2832,
        pitch: 0,
      });
    }
    // The ninja has no fists (he has his own weapons): only the marine boxes.
    for (const role of [ROLE.MARINE]) {
      // The guard: the blows the fists threw, stepped with no network.
      const p = spawn(0, world, 0);
      const blows = new Set<number>();
      steps.forEach((i, k) => {
        step(p, onWire({ ...i, seq: k }), world, 0, true, [], kitOf(role, ROOFTOPS));
        if (p.swing && p.fists) {
          blows.add(p.cut ?? 0);
        }
      });
      expect([...blows].sort(), `role ${role}`).toEqual([
        BLOW.JAB,
        BLOW.CROSS,
        BLOW.HOOK,
        BLOW.LUNGE,
      ]);
      for (const [name, lag] of LAGS) {
        const r = race(lag, steps, 0, [], [], true, { role });
        expect([r.worst, r.end, r.final, r.differing], `role ${role}, ${name} lag`).toEqual([
          0,
          0,
          0,
          [],
        ]);
      }
    }
  }, 60_000);

  it('agrees with the host exactly for a xeno: walls climbed, dashes chained, claws and tail, under every lag', () => {
    let s = 1337;
    const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    // First up the wall north of the start, and onto the roof above it; then at random.
    const steps: Omit<Input, 'seq'>[] = Array.from({ length: 300 }, () => ({
      keys: KEY.FORWARD | KEY.SPRINT,
      yaw: 0,
      pitch: 0,
    }));
    let [keys, yaw, turn, pitch] = [0, 0, 0, 0];
    for (let k = 0; k < 3000; k++) {
      if (k % 25 === 0) {
        keys =
          (rnd() < 0.8 ? KEY.FORWARD : rnd() < 0.3 ? KEY.BACK : 0) |
          (rnd() < 0.5 ? KEY.SPRINT : 0) |
          (rnd() < 0.15 ? KEY.BLADE : 0) |
          (rnd() < 0.2 ? KEY.LEFT : rnd() < 0.2 ? KEY.RIGHT : 0) |
          (rnd() < 0.15 ? KEY.JUMP : 0) |
          (rnd() < 0.08 ? KEY.CROUCH : 0) |
          (rnd() < 0.3 ? KEY.DASH : 0) |
          (rnd() < 0.3 ? KEY.FIRE : 0) |
          (rnd() < 0.1 ? KEY.SPECIAL : 0);
        turn = (rnd() - 0.5) * 0.1;
        pitch = (rnd() - 0.3) * 0.8;
      }
      // DASH pressed afresh every few steps, so dashes chain.
      const held = k % 4 ? keys & ~KEY.DASH : keys;
      yaw += turn;
      steps.push({ keys: held, yaw: ((yaw % 6.2832) + 6.2832) % 6.2832, pitch });
    }
    // The guard: what it did, stepped with no network.
    const p = spawn(0, world, 0);
    const [modes, blows] = [new Set<number>(), new Set<number>()];
    let [dashes, chained] = [0, 0];
    steps.forEach((i, k) => {
      const ready = p.dash === 0;
      step(p, onWire({ ...i, seq: k }), world, 0, true, [], kitOf(ROLE.XENO, ROOFTOPS));
      modes.add(p.mode);
      dashes += +!!(p.ev & EV.DASH);
      chained += +(!ready && !!(p.ev & EV.DASH));
      if (p.swing) {
        blows.add(p.cut ?? 0);
      }
    });
    expect([...modes]).toEqual(expect.arrayContaining([MODE.CLING, MODE.CLIMB, MODE.AIR]));
    expect([...blows]).toEqual(expect.arrayContaining([BLOW.CLAW_L, BLOW.CLAW_R, STING.LEAP]));
    expect([...blows].some(b => b < BLOW.CLAW_L)).toBe(true);
    expect(dashes).toBeGreaterThan(20);
    expect(chained).toBeGreaterThan(5);
    for (const [name, lag] of LAGS) {
      const r = race(lag, steps, 0, [], [], true, { role: ROLE.XENO });
      expect([r.worst, r.end, r.final, r.differing], `${name} lag`).toEqual([0, 0, 0, []]);
    }
  }, 60_000);

  it('agrees with the host exactly on the claws’ charge: taps, charged swipes and their bounds, on the ground and off it, under every lag', () => {
    const steps: Omit<Input, 'seq'>[] = [];
    // FIRE held this many steps then let go, the tail's button in some, on the move or not.
    const holds = [3, 6, 20, 35, 70, 90];
    const ways = [0, KEY.FORWARD, KEY.BACK, KEY.LEFT, KEY.FORWARD | KEY.JUMP, 0];
    for (let n = 0; n < 24; n++) {
      const held = holds[n % holds.length];
      const way = ways[(n + Math.floor(n / 6)) % ways.length];
      for (let k = 0; k < held + 30; k++) {
        steps.push({
          keys:
            (k > held - 4 ? way : 0) |
            (k < held ? KEY.FIRE : 0) |
            (n % 5 === 3 && k > 10 && k < 40 ? KEY.BLADE : 0),
          yaw: (n * 1.7 + k * 0.004) % 6.2832,
          pitch: 0,
        });
      }
    }
    // The guard: it charged to the top, let go and bounded, stepped with no network.
    const p = spawn(0, world, 0);
    let [bounds, full] = [0, 0];
    steps.forEach((i, k) => {
      const was = { heavy: p.heavy, speed: Math.hypot(p.vx, p.vz) };
      step(p, onWire({ ...i, seq: k }), world, 0, true, [], kitOf(ROLE.XENO, ROOFTOPS));
      const loosed = !was.heavy && !!p.heavy && (p.cut === BLOW.CLAW_L || p.cut === BLOW.CLAW_R);
      full += +(loosed && p.charge === HEAVY_MAX);
      bounds += +(loosed && Math.hypot(p.vx, p.vz) > was.speed + 2);
    });
    expect(full).toBeGreaterThan(4);
    expect(bounds).toBeGreaterThan(5);
    for (const [name, lag] of LAGS) {
      const r = race(lag, steps, 0, [], [], true, { role: ROLE.XENO });
      expect([r.worst, r.end, r.final, r.differing], `${name} lag`).toEqual([0, 0, 0, []]);
    }
  }, 60_000);

  it('agrees with the host exactly on the claws’ bound at a sprint: on the roof, into a wall and off its edges, under every lag', () => {
    const kit = kitOf(ROLE.XENO, ROOFTOPS);
    const run = KEY.FORWARD | KEY.SPRINT;
    // Round the start roof and off it, its charges let go on the way, some with a jump.
    const about: Omit<Input, 'seq'>[] = [];
    for (let n = 0; n < 40; n++) {
      const held = [63, 40, 80][n % 3];
      for (let k = 0; k < held + 26; k++) {
        const jump = n % 7 === 5 && k === held + 6;
        about.push({
          keys: run | (k < held ? KEY.FIRE : 0) | (jump ? KEY.JUMP : 0),
          yaw: (n * 1.9 + k * 0.002) % 6.2832,
          pitch: 0,
        });
      }
    }
    // From the roof's middle straight at the wall north of it, met on step 93 at a plain sprint: let
    // go a few steps before it.
    const wall = [70, 82, 87].map(held =>
      Array.from({ length: 130 }, (_, k) => ({
        keys: run | (k < held ? KEY.FIRE : 0),
        yaw: 0,
        pitch: 0,
      })),
    );
    const arm = { x: 14, y: 10, z: 52 };
    /** The guard, stepped with no network: how many bounds past the sprint's speed a wall and an edge end. */
    const ends = (steps: Omit<Input, 'seq'>[], from: Partial<PlayerState>) => {
      const p = Object.assign(spawn(0, world, 0), from);
      let [walls, edges] = [0, 0];
      steps.forEach((i, k) => {
        const fast = p.mode === MODE.GROUND && Math.hypot(p.vx, p.vz) > kit.sprint + 0.5;
        step(p, onWire({ ...i, seq: k }), world, 0, true, [], kit);
        walls += +(fast && p.mode === MODE.CLING);
        edges += +(fast && p.mode === MODE.AIR && !(p.ev & EV.JUMP));
      });
      return [walls, edges];
    };
    expect(ends(about, {})[1]).toBeGreaterThan(1);
    expect(wall.map(w => ends(w, arm)[0])).toEqual([1, 1, 1]);
    for (const [name, lag] of LAGS) {
      for (const [steps, from] of [
        [about, undefined] as const,
        ...wall.map(w => [w, arm] as const),
      ]) {
        const r = race(lag, steps, 0, [], [], true, { role: ROLE.XENO, arm: from });
        expect([r.worst, r.end, r.final, r.differing], `${name} lag`).toEqual([0, 0, 0, []]);
      }
    }
  }, 60_000);

  it('agrees with the host exactly for a Hunter with all five weapons: blades, pistol, harpoon, cannon and disc, under every lag (the user, 2026-11-26)', () => {
    let s = 4242;
    const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    // Each of his keys in turn and at random, fired, charged, burst and reloaded.
    const picks = [KEY.BLADE, KEY.FISTS, 0, KEY.RAIL, KEY.RIFLE];
    const steps: Omit<Input, 'seq'>[] = [];
    let [pick, keys, yaw] = [0, 0, 0];
    for (let k = 0; k < 2400; k++) {
      if (k % 30 === 0) {
        pick = k < 300 ? picks[(k / 30) % 5] : picks[Math.floor(rnd() * 5)];
        keys =
          (rnd() < 0.5 ? KEY.FORWARD : 0) |
          (rnd() < 0.3 ? KEY.SPRINT : 0) |
          (rnd() < 0.1 ? KEY.JUMP : 0) |
          (rnd() < 0.15 ? KEY.SPECIAL : 0) |
          (rnd() < 0.08 ? KEY.RELOAD : 0);
        yaw += (rnd() - 0.5) * 2;
      }
      // The disc is picked but never thrown: its catch is the host's alone (Room.fly() zeroes `clip`),
      // a correction no prediction foresees.
      const fire =
        pick === KEY.RIFLE ? 0 : k % 30 < 12 || (k % 7 === 0 && rnd() < 0.5) ? KEY.FIRE : 0;
      steps.push({ keys: pick | keys | fire, yaw: ((yaw % 6.2832) + 6.2832) % 6.2832, pitch: 0 });
    }
    const arm = {
      ammo: 12,
      mag: 1,
      rail: 0,
      cap: 15,
      rifle: 0,
      clip: 0,
      side: 60,
      sideMag: 15,
    };
    // The guard: every weapon came to hand and fired.
    const p = { ...spawn(0, world, 0, 0, kitOf(ROLE.HUNTER, ROOFTOPS)), ...arm };
    const hands = new Set<string>();
    const strikes = new Set<number>();
    let pistol = 0;
    steps.forEach((i, k) => {
      const struck = step(
        p,
        onWire({ ...i, seq: k }),
        world,
        0,
        true,
        [],
        kitOf(ROLE.HUNTER, ROOFTOPS),
      );
      strikes.add(struck);
      pistol += +(!!p.sided && struck === STRIKE.SHOT);
      hands.add(
        p.sided
          ? 'pistol'
          : p.wield
            ? 'blades'
            : p.railed
              ? 'cannon'
              : p.rifled
                ? 'disc'
                : 'harpoon',
      );
    });
    expect([...hands].sort()).toEqual(['blades', 'cannon', 'disc', 'harpoon', 'pistol']);
    expect([...strikes]).toEqual(expect.arrayContaining([STRIKE.SHOT, STRIKE.RAIL]));
    expect(pistol).toBeGreaterThan(2);
    for (const [name, lag] of LAGS) {
      const r = race(lag, steps, 0, [], [], true, { role: ROLE.HUNTER, arm });
      expect([r.worst, r.end, r.final, r.differing], `${name} lag`).toEqual([0, 0, 0, []]);
    }
  }, 60_000);

  it('agrees with the host exactly with the katana: the rack, the weapon in hand, the swing and its strike, under every lag', () => {
    for (const team of [0, 1]) {
      for (const seed of [7, 99, 2024]) {
        const steps = fence(seed, team);
        for (const [name, lag] of LAGS) {
          const r = race(lag, steps, team, [], [], true);
          const label = `team ${team}, seed ${seed}, ${name} lag`;
          expect([r.worst, r.end, r.final, r.differing], label).toEqual([0, 0, 0, []]);
          // The guards: he took the katana and swung it, struck many times, and fired the gun too.
          expect(r.cuts, label).toBeGreaterThan(8);
          expect(r.wielded, label).toBeGreaterThan(300);
          // 4: the quicker cuts of 2026-11-28 left seed 7's fuzz 5 shots under a jittery lag (6 before);
          // 3: the slower pistol (GUN_COOLDOWN 15, the user 2026-12-10) left it 4.
          expect(r.shots, label).toBeGreaterThan(3);
          expect(r.checked, label).toBeGreaterThan(500);
        }
      }
    }
  }, 60_000);

  it('agrees with the host exactly with the marine’s sabre, its guard raised, held and dropped, under every lag', () => {
    const steps = fence(99).map((i, k) => ({
      ...i,
      keys: k % 90 < 50 ? (i.keys & ~KEY.FIRE) | KEY.GUARD : i.keys | KEY.BLADE,
    }));
    for (const role of [ROLE.MARINE, ROLE.ASTRONAUT]) {
      for (const [name, lag] of LAGS) {
        const r = race(lag, steps, 0, [], [], true, { role, arm: { blade: true } });
        const label = `role ${role}, ${name} lag`;
        expect([r.worst, r.end, r.final, r.differing], label).toEqual([0, 0, 0, []]);
        expect(r.wielded, label).toBeGreaterThan(300);
        expect(r.cuts, label).toBeGreaterThan(3);
      }
    }
  }, 60_000);

  it('agrees with the host exactly when he goes down with the katana in hand and swinging, and gets up without it', () => {
    for (const team of [0, 1]) {
      const steps = fence(31, team);
      const downs = [400, 401, 800, 801 + DOWN_TICKS, 1300];
      for (const [name, lag] of LAGS) {
        const r = race(lag, steps, team, [], downs, true);
        const label = `team ${team}, ${name} lag`;
        expect([r.worst, r.end, r.final, r.differing], label).toEqual([0, 0, 0, []]);
        expect(r.respawns, label).toBeGreaterThanOrEqual(downs.length - 1);
        expect(r.cuts, label).toBeGreaterThan(5);
      }
    }
  }, 60_000);

  it('agrees with the host exactly on the course of every move with fire held and hits taken on it', () => {
    const steps = COURSE.inputs.map((i, k) => ({
      ...i,
      keys: i.keys | (k % 40 < 25 ? KEY.FIRE : 0),
    }));
    const downs = [MOMENTS[1], MOMENTS[3], MOMENTS[5]];
    for (const [name, lag] of LAGS) {
      const r = race(lag, steps, 0, [], downs, true);
      expect([r.worst, r.end, r.final, r.differing], `${name} lag`).toEqual([0, 0, 0, []]);
      expect(r.lying, `${name} lag`).toBeGreaterThan(DOWN_TICKS);
    }
  }, 60_000);
});
