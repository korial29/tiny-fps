import { describe, expect, it } from 'vitest';
import { EAST, GUN, SWORD, match } from '../../../test/weapon';
import type { Peer } from '../../../test/weapon';
import { HP_MAX } from '../constants/health';
import { PLASMA_HP } from '../constants/guns';
import { RUN_SPEED, SNAP_EVERY } from '../constants/core';
import { PARRY, PARRY_SIDE, PARRY_WIDE } from '../constants/blade';
import { ROLE } from '../kit';
import type { Flying } from '../plasma';
import { CUT, KEY } from '../types';
import type { PlayerState } from '../types';

const { FORWARD, FIRE, SPRINT } = KEY;

describe('the ninja’s parry', () => {
  const WEST = Math.PI / 2;
  /**
   * Cy (red) shoots `n` balls east, one at a time, at Bob (blue) 10 m off with the katana in hand,
   * facing `yaw`, of the class `role`; both healed before each. Bob's parries and the balls that
   * came back to Cy.
   */
  const volley = (n: number, role: number, yaw = WEST, over: Partial<PlayerState> = {}) => {
    const m = match();
    m.room.receive(m.bob, JSON.stringify({ t: 'body', body: 0, role }));
    const keep = (c: Peer) => ({ shots: m.state(c).shots, hits: m.state(c).hits });
    let [parried, back] = [0, 0];
    for (let k = 0; k < n; k++) {
      m.put(m.cy, 0, 0, { ...GUN, ...keep(m.cy) });
      m.put(m.bob, 10, 0, { ...SWORD, wield: true, yaw, ...keep(m.bob), ...over });
      m.fire(m.cy);
      parried += m.state(m.bob).hp === HP_MAX ? 1 : 0;
      back += (HP_MAX - m.state(m.cy).hp) / PLASMA_HP;
    }
    return { m, parried, back };
  };

  it('strikes back about PARRY of the balls that come at the ninja from in front', () => {
    const { parried } = volley(60, ROLE.NINJA);
    expect(parried / 60).toBeGreaterThan(PARRY - 0.15);
    expect(parried / 60).toBeLessThan(PARRY + 0.15);
  });

  it('sends a parried ball along his look, his own, at the full strength of the shot', () => {
    const { m, parried, back } = volley(20, ROLE.NINJA);
    expect(back).toBeGreaterThan(0);
    // A ball he sent back down the line to Cy took PLASMA_HP, not the half of his guns; the others went wide.
    expect(back).toBeLessThanOrEqual(parried);
    expect(m.state(m.bob).hits).toBe(back);
    // The shooter counts the hits that landed, not the ones the blade met.
    expect(m.state(m.cy).hits).toBe(20 - parried);
  });

  it('sends about PARRY_WIDE of the balls it meets off to a side, as often left as right', () => {
    const m = match();
    m.room.receive(m.bob, JSON.stringify({ t: 'body', body: 0, role: ROLE.NINJA }));
    const turns: number[] = [];
    for (let k = 0; k < 200; k++) {
      m.put(m.cy, 0, 0, { ...GUN, shots: m.state(m.cy).shots });
      m.put(m.bob, 10, 0, { ...SWORD, wield: true, yaw: WEST, shots: m.state(m.bob).shots });
      m.ticks(SNAP_EVERY);
      m.tap(m.cy);
      for (let t = 0; t < 40; t++) {
        m.room.tick();
        const b = (m.room['balls'] as Flying[]).find(f => f.by === 1 && f.back);
        if (b) {
          // Bob faces west (-x): how far the ball's way turns from his look, left positive.
          turns.push(Math.atan2(-b.dz, -b.dx));
          break;
        }
      }
      m.land();
    }
    const wide = turns.filter(t => Math.abs(t) > 1e-3);
    expect(turns.length).toBeGreaterThan(100);
    expect(wide.length / turns.length).toBeGreaterThan(PARRY_WIDE - 0.1);
    expect(wide.length / turns.length).toBeLessThan(PARRY_WIDE + 0.1);
    for (const t of wide) {
      expect(Math.abs(t)).toBeCloseTo(PARRY_SIDE, 5);
    }
    const left = wide.filter(t => t > 0).length;
    expect(left).toBeGreaterThan(wide.length * 0.25);
    expect(left).toBeLessThan(wide.length * 0.75);
  });

  it('meets nothing from behind, without the katana in hand, or as a marine', () => {
    expect(volley(20, ROLE.NINJA, EAST).parried).toBe(0);
    expect(volley(20, ROLE.NINJA, WEST, { wield: false }).parried).toBe(0);
    expect(volley(20, ROLE.MARINE).parried).toBe(0);
  });

  it('parries on the run as well as standing', () => {
    const m = match();
    m.room.receive(m.bob, JSON.stringify({ t: 'body', body: 0, role: ROLE.NINJA }));
    let parried = 0;
    for (let k = 0; k < 30; k++) {
      m.put(m.cy, 0, 0, { ...GUN, shots: m.state(m.cy).shots });
      m.put(m.bob, 12, 0, { ...SWORD, yaw: WEST, shots: m.state(m.bob).shots });
      const to = (m.state(m.cy).shots + 1) & 255;
      for (let t = 0; t < 40; t++) {
        m.send(m.bob, FORWARD | SPRINT, { yaw: WEST });
        m.send(m.cy, m.state(m.cy).shots === to || t % 2 ? 0 : FIRE);
        m.room.tick();
      }
      expect(m.state(m.bob).wield).toBe(true);
      expect(Math.abs(m.state(m.bob).vx)).toBeGreaterThan(RUN_SPEED * 0.8);
      parried += m.state(m.bob).hp === HP_MAX ? 1 : 0;
      m.land();
    }
    expect(parried / 30).toBeGreaterThan(PARRY - 0.2);
    expect(parried / 30).toBeLessThan(PARRY + 0.2);
  });

  it('meets nothing while he cuts or charges a cut', () => {
    expect(volley(20, ROLE.NINJA, WEST, { swing: 5, cut: CUT.SLASH }).parried).toBe(0);
    expect(volley(20, ROLE.NINJA, WEST, { charge: 10 }).parried).toBe(0);
  });

  it('puts the ball he sends back in the snapshot as his', () => {
    const m = match();
    m.room.receive(m.bob, JSON.stringify({ t: 'body', body: 0, role: ROLE.NINJA }));
    const seen = new Set<number>();
    for (let k = 0; k < 10; k++) {
      m.put(m.cy, 0, 0, { ...GUN, shots: m.state(m.cy).shots });
      // 25 m off: at PLASMA_SPEED a ball sent straight back flies two ticks, a snapshot's.
      m.put(m.bob, 25, 0, { ...SWORD, wield: true, yaw: WEST, shots: m.state(m.bob).shots });
      m.ticks(SNAP_EVERY);
      m.tap(m.cy);
      for (let t = 0; t < 40; t++) {
        m.room.tick();
        if (m.room['ticks'] % SNAP_EVERY === 0) {
          (m.snap(m.ann).balls ?? []).forEach(b => b.by === 1 && !b.burst && seen.add(b.id));
        }
      }
      m.land();
    }
    expect(seen.size).toBeGreaterThan(3);
  });
});
