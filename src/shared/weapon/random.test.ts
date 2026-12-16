import { describe, expect, it } from 'vitest';
import { GUN, SWORD, match } from '../../../test/weapon';
import { swingOf } from '../blade';
import { AMMO_MAX, AMMO_PACK, DOWN_TICKS, GUN_COOLDOWN } from '../constants/guns';
import { HP_MAX } from '../constants/health';
import { KEY } from '../types';

const { FORWARD, LEFT, RIGHT, BACK, FIRE, JUMP, BLADE } = KEY;

describe('random cuts', () => {
  it('keeps the katana fields in range, and the snapshot equal to the state, whoever cuts whom', () => {
    const m = match();
    const all = [m.ann, m.bob, m.cy, m.dee];
    let s = 777;
    const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    all.forEach((c, k) => m.put(c, 4 + k * 2, 2 + k, { ...SWORD, ...(k % 2 ? GUN : {}) }));
    const keys = new Map(all.map(c => [c, 0]));
    let hits = 0;
    let went = 0;
    let zaps = 0;
    let limbs = 0;
    let prev = all.map(c => ({ ...m.state(c) }));
    for (let k = 0; k < 6000; k++) {
      all.forEach((c, n) => {
        if (k % 5 === 0) {
          keys.set(
            c,
            (rnd() < 0.7 ? FIRE : 0) |
              (rnd() < 0.5 ? BLADE : 0) |
              (rnd() < 0.3 ? FORWARD : 0) |
              (rnd() < 0.2 ? LEFT : 0) |
              (rnd() < 0.2 ? RIGHT : 0) |
              (rnd() < 0.1 ? BACK : 0),
          );
        }
        const foes = all.filter((_, j) => j % 2 !== n % 2);
        const f = m.state(foes[Math.floor(rnd() * foes.length)]);
        const me = m.state(c);
        const yaw =
          rnd() < 0.8 ? Math.atan2(-(f.x - me.x), -(f.z - me.z)) + (rnd() - 0.5) * 0.4 : rnd() * 6;
        m.send(c, keys.get(c)!, { yaw, pitch: (rnd() - 0.5) * 0.2 });
      });
      m.ticks(1);
      all.forEach((c, n) => {
        const p = m.state(c);
        const label = `tick ${k}, player ${p.id}`;
        expect(p.hp, label).toBeGreaterThanOrEqual(0);
        expect(p.hp, label).toBeLessThanOrEqual(HP_MAX);
        expect(p.swing, label).toBeGreaterThanOrEqual(0);
        expect(p.swing, label).toBeLessThanOrEqual(swingOf(p).ticks);
        expect(p.cut, label).toBeLessThan(4);
        expect(p.stun, label).toBeLessThanOrEqual(48);
        // A zap is a stumble; down is health 0 with nothing in hand.
        expect(!p.zap || p.stun > 0, label).toBe(true);
        expect(p.down > 0, label).toBe(p.hp === 0);
        if (p.down) {
          expect([p.blade, p.wield, p.swing], label).toEqual([false, false, 0]);
        }
        // A limb is lost only while down.
        expect(!p.lost || p.down > 0, label).toBe(true);
        limbs += +(!!p.lost && !prev[n].lost);
        // In hand only with the katana, and the swing runs only with the katana in hand, or with
        // no weapon at all: a punch.
        expect(!p.wield || p.blade, label).toBe(true);
        const bare = p.ammo < 0 && !p.blade && (p.rail ?? -1) < 0 && (p.rifle ?? -1) < 0;
        expect(!p.swing || p.wield || bare, label).toBe(true);
        expect((p.hits - prev[n].hits) & 255, label).toBeLessThanOrEqual(1);
        hits += (p.hits - prev[n].hits) & 255;
        went += +(p.down > 0 && prev[n].down === 0);
        zaps += +(!!p.zap && !prev[n].zap);
        prev[n] = { ...p };
      });
      if (k % 50 === 0) {
        // Give the dead their katana back, and keep everyone near each other.
        all.forEach((c, n) => {
          const p = m.state(c);
          if (!p.down && !p.blade) {
            p.blade = true;
          }
          if (Math.hypot(p.x - 12, p.z - 8) > 10) {
            Object.assign(p, { x: 4 + n * 2, z: 2 + n });
          }
        });
        m.even();
        const back = new Map(m.snap(m.ann).players.map(p => [p.id, p]));
        for (const c of all) {
          const p = m.state(c);
          expect(back.get(p.id), `tick ${k}`).toMatchObject({
            hp: p.hp,
            blade: !!p.blade,
            wield: !!p.wield,
            swing: p.swing ?? 0,
            cut: p.cut ?? 0,
            zap: !!p.zap,
            stun: p.stun,
            hits: p.hits,
            lost: p.lost ?? 0,
          });
        }
        prev = all.map(c => ({ ...m.state(c) }));
      }
    }
    expect(hits).toBeGreaterThan(30);
    expect(went).toBeGreaterThan(2);
    expect(zaps).toBeGreaterThan(10);
    expect(limbs).toBeGreaterThan(0);
  }, 60_000);
});

describe('random fire', () => {
  it('keeps every gun field in range, and the snapshot equal to the state, whoever shoots whom', () => {
    const m = match();
    const all = [m.ann, m.bob, m.cy, m.dee];
    let s = 4242;
    const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    all.forEach((c, k) => m.put(c, 4 + k * 3, 2 + k, GUN));
    const keys = new Map(all.map(c => [c, 0]));
    const down = new Set<number>();
    let hits = 0;
    let went = 0;
    let respawned = 0;
    let taken = 0;
    let prev = all.map(c => ({ ...m.state(c) }));
    for (let k = 0; k < 6000; k++) {
      all.forEach((c, n) => {
        if (k % 5 === 0) {
          // FIRE half of the time, and a walk, a hop or nothing with it.
          keys.set(
            c,
            (rnd() < 0.6 ? FIRE : 0) | (rnd() < 0.5 ? FORWARD : 0) | (rnd() < 0.1 ? JUMP : 0),
          );
        }
        // At a random enemy, with a little noise, or at nothing.
        const foes = all.filter((_, j) => j % 2 !== n % 2);
        const f = m.state(foes[Math.floor(rnd() * foes.length)]);
        const me = m.state(c);
        const yaw =
          rnd() < 0.8 ? Math.atan2(-(f.x - me.x), -(f.z - me.z)) + (rnd() - 0.5) * 0.2 : rnd() * 6;
        m.send(c, keys.get(c)!, { yaw, pitch: (rnd() - 0.5) * 0.2 });
      });
      m.ticks(1);
      // Out of ammo or in the ground? Fill it from the rack now and then, and keep them on the slab.
      all.forEach((c, n) => {
        const p = m.state(c);
        const label = `tick ${k}, player ${p.id}`;
        expect(p.hp, label).toBeGreaterThanOrEqual(0);
        expect(p.hp, label).toBeLessThanOrEqual(HP_MAX);
        expect(p.ammo, label).toBeGreaterThanOrEqual(-1);
        expect(p.ammo, label).toBeLessThanOrEqual(AMMO_MAX);
        expect(p.cool, label).toBeLessThanOrEqual(GUN_COOLDOWN);
        expect(p.down, label).toBeLessThanOrEqual(DOWN_TICKS);
        // Down is health 0 and no gun, and health 0 is down.
        expect(p.down > 0, label).toBe(p.hp === 0);
        if (p.down) {
          expect(p.ammo, label).toBe(-1);
          down.add(p.id);
        }
        for (const v of [p.shots, p.hits]) {
          expect(Number.isInteger(v) && v >= 0 && v < 256, label).toBe(true);
        }
        // Shots go up by one at most a tick (one every GUN_COOLDOWN inputs); hits by two, for two
        // balls in flight, a near one after a far one, can land on the same tick.
        expect((p.shots - prev[n].shots) & 255, label).toBeLessThanOrEqual(1);
        expect((p.hits - prev[n].hits) & 255, label).toBeLessThanOrEqual(2);
        hits += (p.hits - prev[n].hits) & 255;
        went += +(p.down > 0 && prev[n].down === 0);
        respawned += +(p.down === 0 && prev[n].down > 0);
        // Ammo only goes up at a rack or an ammo pack.
        if (p.ammo > prev[n].ammo) {
          expect(p.ammo === AMMO_MAX || p.ammo - prev[n].ammo === AMMO_PACK, label).toBe(true);
          taken += +(p.ammo - prev[n].ammo === AMMO_PACK);
        }
        prev[n] = { ...p };
      });
      if (k % 50 === 0) {
        // Give the dead their guns back, so the run keeps firing: a rack is far away.
        all.forEach(c => {
          if (m.state(c).ammo <= 0 && !m.state(c).down) {
            m.state(c).ammo = AMMO_MAX;
          }
        });
        // And keep everyone near each other.
        all.forEach((c, n) => {
          const p = m.state(c);
          if (Math.hypot(p.x - 12, p.z - 8) > 14) {
            Object.assign(p, { x: 4 + n * 3, z: 2 + n });
          }
        });
        // The snapshot of this very tick.
        m.even();
        const back = new Map(m.snap(m.ann).players.map(p => [p.id, p]));
        for (const c of all) {
          const p = m.state(c);
          expect(back.get(p.id), `tick ${k}`).toMatchObject({
            hp: p.hp,
            ammo: p.ammo,
            cool: p.cool,
            down: p.down,
            shots: p.shots,
            hits: p.hits,
          });
        }
        prev = all.map(c => ({ ...m.state(c) }));
        // Now and then one with a half empty gun stands on an ammo pack (they are far off the fight).
        if (k % 200 === 0 && !m.state(all[1]).down) {
          Object.assign(m.state(all[1]), { x: 20, z: -20, ammo: 10 });
        }
        prev = all.map(c => ({ ...m.state(c) }));
      }
    }
    // The run is not a trivial one: shots hit, players went down and came back.
    expect(hits).toBeGreaterThan(50);
    expect(went).toBeGreaterThan(3);
    expect(respawned).toBeGreaterThan(1);
    expect(taken).toBeGreaterThan(2);
    expect(down.size).toBeGreaterThan(1);
  }, 60_000);
});
