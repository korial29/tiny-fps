import { describe, expect, it } from 'vitest';
import {
  DASH_SPEED,
  STUMBLE_KNOCK,
  STUMBLE_TICKS,
  TACKLE_COOLDOWN,
  TACKLE_REACH,
} from './constants/movement';
import { PLAYER_R, SNAP_EVERY } from './constants/core';
import { reaches, tackling } from './tackle';
import { spawn } from './physics';
import { FLAG, KEY, MODE, TEAM } from './types';
import { build1, match, until } from '../../test/tackle';

const { FORWARD, SPRINT, DASH, CROUCH } = KEY;

describe('the tackle rule', () => {
  it('tackles an enemy carrier with a dash: the flag drops under him and he stumbles along the dash', () => {
    const m = match();
    m.put(m.cy, 0);
    m.put(m.bob, 2);
    m.carry(m.bob);
    m.ticks(SNAP_EVERY);
    expect(m.flag(TEAM.RED).state).toBe(FLAG.CARRIED);

    expect(
      until(
        () => m.flag(TEAM.RED).state === FLAG.DROPPED,
        () => m.send(m.cy, FORWARD | DASH),
      ),
    ).toBe(true);
    // Under him, where he stood.
    expect(m.flag(TEAM.RED)).toMatchObject({ x: 2, y: 1, z: 0 });
    expect(m.state(m.bob)).toMatchObject({ stun: STUMBLE_TICKS, vx: Math.fround(STUMBLE_KNOCK) });
    expect(m.state(m.bob).vz).toBeCloseTo(0, 5);
    // A tackle, not a bump: his hands work (2026-12-11), and the tackler's own move is untouched:
    // he is still dashing at full speed.
    expect(m.state(m.bob).bump).toBeFalsy();
    expect(m.state(m.cy).vx).toBeCloseTo(DASH_SPEED, 4);
    expect(m.state(m.cy).ram).toBeFalsy();

    // The snapshot says who tackled, while the stumble lasts, then nothing.
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.cy).players.find(p => p.id === 1)).toMatchObject({
      stun: STUMBLE_TICKS,
      by: 2,
    });
    for (let k = 0; k < STUMBLE_TICKS; k++) {
      m.send(m.bob, 0);
      m.ticks(1);
    }
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.cy).players.find(p => p.id === 1)).toMatchObject({ stun: 0, by: 0 });
  });

  it('tackles with a slide too', () => {
    const m = match();
    m.put(m.cy, 0, 0, { mode: MODE.SLIDE, t: 5, vx: 8 });
    m.put(m.bob, 1.8);
    m.carry(m.bob);
    m.ticks(SNAP_EVERY);
    expect(
      until(
        () => m.flag(TEAM.RED).state === FLAG.DROPPED,
        () => m.send(m.cy, FORWARD | CROUCH),
      ),
    ).toBe(true);
    expect(m.state(m.cy).mode).toBe(MODE.SLIDE);
    expect(m.state(m.bob).stun).toBe(STUMBLE_TICKS);
    expect(m.state(m.bob).vx).toBeGreaterThan(0);
  });

  it('does not tackle with a walk, a run or a sprint into him', () => {
    const m = match();
    m.put(m.cy, 0);
    m.put(m.bob, 2);
    m.carry(m.bob);
    m.ticks(SNAP_EVERY);
    for (let k = 0; k < 40; k++) {
      m.send(m.cy, FORWARD | SPRINT);
      m.ticks(1);
    }
    // He has run into him and stops against him (soft collision, the user 2026-12-11).
    expect(m.state(m.cy).x).toBeGreaterThan(2 - 2 * PLAYER_R - 0.1);
    expect(m.state(m.cy).x).toBeLessThan(2 - 2 * PLAYER_R + 0.06);
    expect(m.flag(TEAM.RED).state).toBe(FLAG.CARRIED);
    expect(m.state(m.bob).stun).toBe(0);
  });

  it('does not tackle a teammate carrier', () => {
    const m = match();
    m.put(m.cy, 0);
    m.put(m.ann, 2);
    // Ann carries the blue flag: she is Cy's teammate.
    m.carry(m.ann);
    m.ticks(SNAP_EVERY);
    for (let k = 0; k < 10; k++) {
      m.send(m.cy, FORWARD | DASH);
    }
    // Into him, and stopped against him (soft collision): no tackle for all that.
    expect(m.state(m.cy).x).toBeGreaterThan(2 - 2 * PLAYER_R - 0.1);
    expect(m.flag(TEAM.BLUE).state).toBe(FLAG.CARRIED);
    expect(m.state(m.ann).stun).toBe(0);
  });

  it('does not tackle a carrier out of reach, and does tackle one at the edge of it', () => {
    const reach = 2 * PLAYER_R + TACKLE_REACH;
    const [a, b] = [spawn(0, build1(), 0), spawn(1, build1(), 0)];
    const at = (x: number, y = 0) => Object.assign({}, b, { x: a.x + x, y: a.y + y });
    expect(reaches(a, at(reach - 0.01))).toBe(true);
    expect(reaches(a, at(reach + 0.01))).toBe(false);
    // Over his head, or under his feet.
    expect(reaches(a, at(0, 1.7))).toBe(true);
    expect(reaches(a, at(0, 1.9))).toBe(false);
    expect(reaches(at(0, 1.9), a)).toBe(false);
    // A slide is low: a body 1 m up passes over it.
    expect(reaches({ ...a, mode: MODE.SLIDE }, at(0, 1))).toBe(false);
  });

  it('tackles from the dash timer or the slide mode, not after the burst', () => {
    const s = spawn(0, build1(), 0);
    expect(tackling(s)).toBe(false);
    expect(tackling({ ...s, dash: 60 })).toBe(true);
    expect(tackling({ ...s, dash: 51 })).toBe(true);
    expect(tackling({ ...s, dash: 50 })).toBe(false);
    expect(tackling({ ...s, mode: MODE.SLIDE })).toBe(true);
    expect(tackling({ ...s, mode: MODE.CROUCH })).toBe(false);
  });
});

describe('the tackle with lag', () => {
  it('counts a tackle that hit where the tackler saw the carrier, though he has moved on', () => {
    const m = match();
    m.put(m.cy, 0);
    m.put(m.bob, 2);
    m.carry(m.bob);
    const seen = m.even();
    // Bob is 8 m further by the time Cy's inputs arrive, on the host...
    m.put(m.bob, 10);
    m.ticks(SNAP_EVERY * 2);
    expect(m.state(m.bob).x).toBe(10);
    // ...but Cy dashes at where he drew him: 4 ticks of history back.
    expect(
      until(
        () => m.flag(TEAM.RED).state === FLAG.DROPPED,
        () => m.send(m.cy, FORWARD | DASH, seen),
      ),
    ).toBe(true);
    expect(m.state(m.bob).stun).toBe(STUMBLE_TICKS);
    // Not under him where he is now: the flag lies where he stands on the host.
    expect(m.flag(TEAM.RED).x).toBe(10);
  });

  it('does not count one that missed in the tackler view, though the carrier is there now', () => {
    const m = match();
    m.put(m.cy, 0);
    m.put(m.bob, 10);
    m.carry(m.bob);
    const seen = m.even();
    // Bob has come to 2 m on the host since; Cy drew him at 10 m.
    m.put(m.bob, 2);
    m.ticks(SNAP_EVERY * 2);
    for (let k = 0; k < 10; k++) {
      m.send(m.cy, FORWARD | DASH, seen);
    }
    // Into him, and stopped against him (soft collision): no tackle for all that.
    expect(m.state(m.cy).x).toBeGreaterThan(2 - 2 * PLAYER_R - 0.1);
    expect(m.flag(TEAM.RED).state).toBe(FLAG.CARRIED);
    expect(m.state(m.bob).stun).toBe(0);
    // With the view of now, the same dash would hit.
    const n = match();
    n.put(n.cy, 0);
    n.put(n.bob, 2);
    n.carry(n.bob);
    n.ticks(SNAP_EVERY);
    expect(
      until(
        () => n.flag(TEAM.RED).state === FLAG.DROPPED,
        () => n.send(n.cy, FORWARD | DASH),
      ),
    ).toBe(true);
  });
});

describe('the tackle cooldown', () => {
  it('lets one dash tackle one carrier, and the same player tackle again after TACKLE_COOLDOWN ticks', () => {
    const m = match();
    m.put(m.cy, 0);
    m.put(m.bob, 1.9);
    m.put(m.dee, 1.9, 0.3);
    m.carry(m.bob);
    m.ticks(SNAP_EVERY);
    expect(
      until(
        () => m.flag(TEAM.RED).state === FLAG.DROPPED,
        () => m.send(m.cy, FORWARD | DASH),
      ),
    ).toBe(true);
    // The tackler is by the flag, but a tackled flag lies FLAG_LOCK seconds before anyone sends it
    // home: Dee, the carrier's teammate, picks it up where it lies, in the same dash's way.
    m.ticks(1);
    expect(m.flag(TEAM.RED)).toMatchObject({ state: FLAG.CARRIED, by: 3 });
    m.send(m.cy, FORWARD | DASH);
    m.send(m.cy, FORWARD | DASH);
    expect(m.state(m.dee).stun).toBe(0);
    expect(m.flag(TEAM.RED)).toMatchObject({ state: FLAG.CARRIED, by: 3 });
    // After the cooldown, and the dash's own, he tackles again.
    m.send(m.cy, 0);
    m.ticks(Math.max(TACKLE_COOLDOWN, 60));
    m.put(m.cy, 0);
    m.put(m.dee, 1.9, 0.3);
    m.carry(m.dee);
    m.ticks(SNAP_EVERY);
    expect(
      until(
        () => m.flag(TEAM.RED).state === FLAG.DROPPED,
        () => m.send(m.cy, FORWARD | DASH),
      ),
    ).toBe(true);
    expect(m.state(m.dee).stun).toBe(STUMBLE_TICKS);
  });
});
