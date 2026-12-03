import { describe, expect, it } from 'vitest';
import { EAST, WEST } from '../../../test/pilot';
import { land, flying, off, ramp, rest, rover, run, speeds, upTo } from '../../../test/slope';
import { L0, REST, WR, f32, flat, yard, world } from '../../../test/rover';
import { SPRINT_SPEED } from '../constants/movement';
import { ROVER } from './constants';
import { park } from './park';
import { KEY, NOBODY } from '../types';

describe('park', () => {
  it('puts the rovers of the map on their spawns, at rest, nobody aboard', () => {
    const [a, b] = park(yard);
    expect([a.x, a.y, a.z]).toEqual([10, f32(WR + L0), 5]);
    expect(a.yaw).toBe(0);
    expect(b.yaw).toBe(f32(Math.PI / 2));
    expect([a.vx, a.vy, a.vz, a.pitch, a.roll, a.wy, a.wp, a.wr, a.steer]).toEqual(
      Array(9).fill(0),
    );
    expect([a.driver, a.rider, b.driver, b.rider]).toEqual(Array(4).fill(NOBODY));
  });

  it('has none on a map without rovers', () => {
    expect(park(world())).toEqual([]);
  });
});

describe('drive', () => {
  it('settles on its springs within a second, at half and full gravity', () => {
    for (const [share, sag] of [
      [0.5, 0.083],
      [1, 0.167],
    ]) {
      const w = land(undefined, [], share);
      const r = rover(w, 0, 0, 1, 0);
      expect(r.y).toBe(f32(WR + L0));
      rest(r, w, 60);
      const y = r.y;
      expect(WR + L0 - y).toBeCloseTo(sag, 2);
      for (let n = 0; n < 120; n++) {
        rest(r, w, 1);
        expect(Math.abs(r.y - y)).toBeLessThan(5e-3);
      }
      // Straight down: it neither creeps nor leans.
      expect([r.x, r.z, r.vx, r.vz, r.pitch, r.roll, r.wy]).toEqual(Array(7).fill(0));
      expect(Math.abs(r.vy)).toBeLessThan(5e-3);
    }
  });

  it('tops out near 22 m/s and reverses near 8', () => {
    const r = rover(flat, -250, 0, EAST);
    // Off the line like a sprinter within a second, then far past him.
    run(r, flat, 60, KEY.FORWARD);
    expect(speeds(r).along).toBeGreaterThan(8);
    expect(speeds(r).along).toBeLessThan(SPRINT_SPEED + 1);
    run(r, flat, 660, KEY.FORWARD);
    const top = speeds(r).along;
    expect(top).toBeGreaterThan(21.5);
    expect(top).toBeLessThan(22.5);
    expect(top).toBeGreaterThan(2 * SPRINT_SPEED);
    run(r, flat, 300, KEY.FORWARD);
    expect(speeds(r).along - top).toBeLessThan(0.1);
    // Straight as it goes: no speed across, no turn.
    expect(Math.abs(speeds(r).across)).toBeLessThan(1e-3);
    expect(r.z).toBeCloseTo(0, 3);

    const back = rover(flat, 0, 0, EAST);
    run(back, flat, 360, KEY.BACK);
    expect(speeds(back).along).toBeLessThan(-7.2);
    expect(speeds(back).along).toBeGreaterThan(-8);
    expect(back.x).toBeLessThan(-30);
  });

  it('boosts with Shift and W: off the line faster, on past its top speed, and back down when let go', () => {
    const [r, b] = [rover(flat, -250, 0, EAST), rover(flat, -250, 20, EAST)];
    run(r, flat, 60, KEY.FORWARD);
    run(b, flat, 60, KEY.FORWARD | KEY.SPRINT);
    expect(speeds(b).along).toBeGreaterThan(1.5 * speeds(r).along);
    run(b, flat, 840, KEY.FORWARD | KEY.SPRINT);
    expect(speeds(b).along).toBeGreaterThan(30);
    expect(speeds(b).along).toBeLessThan(ROVER.VBOOST);
    const top = speeds(b).along;
    run(b, flat, 120, KEY.FORWARD);
    expect(speeds(b).along).toBeLessThan(top - 1);
    // Not in reverse.
    const back = rover(flat, 0, 0, EAST);
    run(back, flat, 360, KEY.BACK | KEY.SPRINT);
    expect(speeds(back).along).toBeGreaterThan(-8);
  });

  it('brakes against its motion, harder than it rolls out', () => {
    const stop = (keys: number | undefined): number => {
      const r = rover(flat, -100, 0, EAST);
      upTo(r, flat, 20);
      const from = r.x;
      for (let n = 0; n < 3000 && speeds(r).along > 0.01; n++) {
        if (keys === undefined) {
          rest(r, flat, 1);
        } else {
          run(r, flat, 1, keys);
        }
      }
      return r.x - from;
    };
    const [braked, parked, rolled] = [stop(KEY.BACK), stop(undefined), stop(0)];
    // v² / 2a: the brake holds what the tyres pass on (MUL g), nobody at the wheel is the handbrake.
    expect(braked).toBeGreaterThan(14);
    expect(braked).toBeLessThan(20);
    expect(parked).toBeGreaterThan(braked);
    expect(parked).toBeLessThan(40);
    expect(rolled).toBeGreaterThan(200);
  });

  it("turns to the driver's look and drifts over the grip", () => {
    // Slow, the tyres hold: the nose comes round and the speed with it.
    const slow = rover(flat, 0, 0, 0);
    let slid = 0;
    for (let n = 0; n < 240; n++) {
      run(slow, flat, 1, speeds(slow).along < 4 ? KEY.FORWARD : 0, n < 60 ? 0 : WEST);
      slid = Math.max(slid, Math.abs(speeds(slow).across));
    }
    expect(Math.abs(off(slow, WEST))).toBeLessThan(0.05);
    expect(slid).toBeLessThan(0.2);
    expect(slow.vx).toBeLessThan(-3.5);

    // Fast, a quarter turn to the left: the nose is round within a second, the speed is not.
    const r = rover(flat, 0, 0, 0);
    upTo(r, flat, 15);
    let ticks = 0;
    while (Math.abs(off(r, WEST)) > 0.1 && ticks < 300) {
      run(r, flat, 1, KEY.FORWARD, WEST);
      ticks++;
      // The front wheels never turn past their lock, nor the nose faster than its cap.
      expect(Math.abs(r.steer)).toBeLessThanOrEqual(f32(ROVER.SMAX));
      expect(Math.abs(r.wy)).toBeLessThanOrEqual(ROVER.YMAX);
    }
    expect(ticks).toBeGreaterThan(30);
    expect(ticks).toBeLessThan(60);
    // It slides to the right of its nose, still going north for the most part, leaning out.
    expect(speeds(r).across).toBeGreaterThan(8);
    expect(r.vz).toBeLessThan(-8);
    expect(r.roll).toBeGreaterThan(0.03);
    // The grip then takes the slide away, no faster than MU g, and it leaves to the west.
    let before = speeds(r).across;
    for (let n = 0; n < 150; n++) {
      run(r, flat, 1, KEY.FORWARD, WEST);
      const now = speeds(r).across;
      expect(before - now).toBeLessThan((ROVER.MU * 10 * 2) / 60 + ROVER.YMAX * 25 * (1 / 60));
      before = now;
    }
    expect(Math.abs(speeds(r).across)).toBeLessThan(0.05);
    expect(Math.abs(off(r, WEST))).toBeLessThan(0.02);
    expect(r.vx).toBeLessThan(-15);
    expect(Math.abs(r.vz)).toBeLessThan(0.5);
  });

  it('steers the nose to the look in reverse too', () => {
    const r = rover(flat, 0, 0, 0);
    run(r, flat, 240, KEY.BACK, 0.8);
    expect(speeds(r).along).toBeLessThan(-5);
    expect(Math.abs(off(r, 0.8))).toBeLessThan(0.05);
  });

  it('swings its tail under the handbrake', () => {
    const turn = (hand: number): { ticks: number; slide: number } => {
      const r = rover(flat, 0, 0, 0);
      upTo(r, flat, 15);
      let [ticks, slide] = [0, 0];
      while (Math.abs(off(r, WEST)) > 0.1 && ticks < 300) {
        run(r, flat, 1, KEY.FORWARD | hand, WEST);
        ticks++;
      }
      for (let n = 0; n < 30; n++) {
        run(r, flat, 1, KEY.FORWARD | hand, WEST);
        slide = Math.max(slide, speeds(r).across);
      }
      return { ticks, slide };
    };
    const [free, pulled] = [turn(0), turn(KEY.JUMP)];
    expect(pulled.ticks).toBeLessThan(free.ticks - 5);
    expect(pulled.slide).toBeGreaterThan(free.slide + 1);

    // Straight on it only slows, and holds the rover once stopped.
    const r = rover(flat, 0, 0, 0);
    upTo(r, flat, 15);
    run(r, flat, 60, KEY.JUMP);
    expect(speeds(r).along).toBeLessThan(15 - ROVER.HB + 0.5);
    expect(speeds(r).along).toBeGreaterThan(15 - ROVER.HB - ROVER.ROLL - 0.5);
    expect(Math.abs(off(r, 0))).toBeLessThan(1e-3);
  });

  it('flies off a ramp and lands level', () => {
    const w = land(ramp(20));
    const r = rover(w, -25, 0, EAST);
    const hold = (): boolean => run(r, w, 1, KEY.FORWARD);
    while (r.x < 58) {
      hold();
    }
    // On the ramp it leans back with the slope and climbs with it, at 17 m/s by the lip.
    expect(r.pitch).toBeGreaterThan(0.3);
    expect(r.y).toBeGreaterThan(6);
    expect(speeds(r).along).toBeGreaterThan(16.5);
    expect(speeds(r).along).toBeLessThan(17.5);
    while (!flying(r, w)) {
      hold();
    }
    const from = r.x;
    expect(from).toBeLessThan(63);
    expect(r.vy).toBeGreaterThan(3);
    let [air, top] = [0, 0];
    while (flying(r, w) && air < 600) {
      hold();
      air++;
      top = Math.max(top, r.y);
    }
    // About 1.8 s in the moon's gravity, 30 m past the lip, the nose down to level on the way.
    expect(air / 60).toBeGreaterThan(1.6);
    expect(air / 60).toBeLessThan(2.1);
    expect(r.x - from).toBeGreaterThan(27);
    expect(r.x - from).toBeLessThan(36);
    expect(top).toBeGreaterThan(8.5);
    expect(Math.abs(r.pitch)).toBeLessThan(0.05);
    expect(Math.abs(r.roll)).toBeLessThan(0.01);
    expect(Math.abs(off(r, EAST))).toBeLessThan(0.01);
    // The springs take the fall: it never goes lower than they let it, and drives on.
    let low = Infinity;
    for (let n = 0; n < 120; n++) {
      hold();
      low = Math.min(low, r.y);
    }
    expect(low).toBeGreaterThan(WR + L0 - ROVER.CMAX - 0.05);
    expect(low).toBeLessThan(REST - 0.2);
    expect(r.y).toBeCloseTo(REST, 2);
    expect(Math.abs(r.pitch)).toBeLessThan(0.02);
    expect(speeds(r).along).toBeGreaterThan(16);
  });
});
