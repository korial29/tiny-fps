import { describe, expect, it } from 'vitest';
import { EAST, GUN, SWORD, match } from '../../../test/weapon';
import type { Peer } from '../../../test/weapon';
import { GUARD_FULL, GUARD_PARRY, PARRY } from '../constants/blade';
import { NADE, NADE_RANGE, NADE_SPEED } from '../constants/guns';
import { HP_MAX } from '../constants/health';
import { SNAP_EVERY } from '../constants/core';
import { shields } from '../gun/shield';
import { KITS, ROLE } from '../kit';
import type { Flying } from '../plasma';
import { ROCKET } from '../rocket/constants';
import { KEY } from '../types';
import type { Ball, PlayerState } from '../types';

const WEST = Math.PI / 2;
const { BLADE, FIRE, GUARD } = KEY;

/** Bob, of `role`, 10 m east of Cy with his blade in hand; `texts` are the 'fend' messages everyone got. */
const face = (role: number, yaw: number, over: Partial<PlayerState> = {}) => {
  const m = match();
  m.room.receive(m.bob, JSON.stringify({ t: 'body', body: 0, role }));
  const texts: { t: string }[] = [];
  const { send } = m.ann;
  m.ann.send = d => {
    if (typeof d === 'string') {
      texts.push(JSON.parse(d));
    }
    send(d);
  };
  const stand = () => {
    m.put(m.cy, 0, 0, { ...GUN, shots: m.state(m.cy).shots });
    m.put(m.bob, 10, 0, { ...SWORD, wield: true, yaw, shots: m.state(m.bob).shots, ...over });
  };
  stand();
  return { m, stand, fends: () => texts.filter(t => t.t === 'fend') };
};

/**
 * Cy shoots Bob `n` times, a ball at a time; Bob holds his guard so that it is `up` ticks old when the ball lands (0: none).
 * The balls that did not hurt him, and those he sent back.
 */
const volley = (n: number, role: number, up: number, yaw = WEST) => {
  const s = face(role, yaw);
  const { m } = s;
  let [unhurt, back] = [0, 0];
  for (let k = 0; k < n; k++) {
    s.stand();
    m.ticks(SNAP_EVERY);
    m.tap(m.cy);
    let sent = false;
    for (let t = 0; t < 40; t++) {
      // The guard's age is set as the ball flies: what counts is what it is when the ball lands.
      m.state(m.bob).guard = up;
      m.room.tick();
      sent ||= (m.room['balls'] as Flying[]).some(b => b.by === 1 && !!b.back);
    }
    unhurt += m.state(m.bob).hp === HP_MAX ? 1 : 0;
    back += sent ? 1 : 0;
    m.land();
  }
  return { ...s, unhurt, back };
};

describe('shots against the marine’s shield (the user, 2026-12-31)', () => {
  it('guard down, strikes back about PARRY of the balls from ahead, as the ninja does', () => {
    for (const role of [ROLE.MARINE, ROLE.ASTRONAUT]) {
      const { unhurt, back } = volley(60, role, 0);
      expect(unhurt / 60).toBeGreaterThan(PARRY - 0.15);
      expect(unhurt / 60).toBeLessThan(PARRY + 0.15);
      expect(back).toBe(unhurt);
    }
  });

  it('guard held, stops every shot from ahead and sends none back', () => {
    const { unhurt, back, fends, m } = volley(12, ROLE.MARINE, GUARD_PARRY + 1);
    expect([unhurt, back, m.state(m.cy).hits]).toEqual([12, 0, 0]);
    // Told to all, as a shot stopped, never a parry.
    expect(fends()).toHaveLength(12);
    expect(fends()[0]).toEqual({ t: 'fend', by: 2, who: 1, shot: true });
  });

  it('guard just raised, always sends the shot back', () => {
    const { unhurt, back, fends } = volley(12, ROLE.MARINE, GUARD_PARRY);
    expect([unhurt, back, fends()]).toEqual([12, 12, []]);
  });

  it('lets the shots from behind and from the side through, guard up or down', () => {
    for (const up of [0, GUARD_PARRY, GUARD_FULL]) {
      for (const yaw of [EAST, 0, Math.PI]) {
        expect([up, yaw, volley(6, ROLE.MARINE, up, yaw).unhurt]).toEqual([up, yaw, 0]);
      }
    }
  });

  it('stops no shot without the sabre in hand', () => {
    const { m } = face(ROLE.MARINE, WEST);
    const ball = { dx: 1, dz: 0, power: 1 } as Ball;
    const p = m.state(m.bob);
    const met = (over: Partial<PlayerState>) =>
      shields({ ...p, ...over }, ball, KITS[ROLE.MARINE], () => 0);
    expect(met({ guard: 0 })).toBe('parry');
    expect(met({ guard: GUARD_FULL })).toBe('block');
    for (const guard of [0, 1, GUARD_FULL]) {
      expect(met({ wield: false, guard })).toBeUndefined();
      expect(met({ swing: 5, guard })).toBeUndefined();
    }
  });

  it('lets a grenade and a rocket burst on a guard held up', () => {
    for (const power of [NADE, ROCKET]) {
      const nade = power === NADE;
      const s = face(ROLE.MARINE, WEST);
      const { m } = s;
      (m.room['balls'] as Partial<Flying>[]).push({
        ...{ id: 1, by: 2, team: 0, power, x: 9, y: 2, z: 0, dx: 1, dy: 0, dz: 0 },
        ...{ left: nade ? NADE_RANGE : 60, bounces: 0 },
        ...(nade && { v: NADE_SPEED }),
      } as Partial<Flying>);
      let hurt = false;
      for (let t = 0; t < 60; t++) {
        m.state(m.bob).guard = GUARD_PARRY;
        m.room.tick();
        hurt ||= m.state(m.bob).hp < HP_MAX || !!m.state(m.bob).down;
      }
      expect([power, hurt]).toEqual([power, true]);
    }
  });

  it('leaves the ninja’s guard as it was: held up it stops no shot, its passive parry apart', () => {
    for (const up of [GUARD_PARRY, GUARD_FULL]) {
      const { unhurt, back, fends } = volley(40, ROLE.NINJA, up);
      expect(unhurt / 40).toBeLessThan(PARRY + 0.15);
      expect([back, fends()]).toEqual([unhurt, []]);
    }
  });

  it('changes nothing of the marine’s own state that his client predicts', () => {
    const run = (shoots: boolean) => {
      const { m } = face(ROLE.MARINE, WEST);
      const told: PlayerState[] = [];
      const send = (c: Peer, keys: number, yaw: number) => m.send(c, keys, { yaw });
      for (let t = 0; t < 90; t++) {
        send(m.bob, BLADE | GUARD, WEST);
        send(m.cy, shoots && t > 24 && t % 2 ? FIRE : 0, EAST);
        m.room.tick();
        told.push({ ...m.state(m.bob) });
      }
      return { told, shots: m.state(m.cy).shots };
    };
    const [shot, calm] = [run(true), run(false)];
    expect(shot.shots).toBeGreaterThan(2);
    expect(shot.told).toEqual(calm.told);
  });
});
