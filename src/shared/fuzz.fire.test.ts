import { describe, expect, it } from 'vitest';
import {
  AMMO_MAX,
  GUN_MAG,
  DOWN_TICKS,
  GUN_COOLDOWN,
  GUN_RELOAD,
  RAIL_CAP,
  RAIL_MAX,
  RAIL_RELOAD,
  RIFLE_CLIP,
  RIFLE_RELOAD,
} from './constants/guns';
import { ARMOR_MAX, HP_MAX } from './constants/health';
import {
  FLAK_COOL,
  FLAK_LOAD,
  FLAK_MAX,
  FLAK_PELLETS,
  FLAK_RELOAD,
  FLAK_SHARDS,
} from './flak/constants';
import { MAX_PITCH } from './constants/core';
import { swingOf } from './blade';
import { ROCKET_LOAD, ROCKET_MAX, ROCKET_TUBES } from './rocket/constants';
import { STRIKE, step } from './gun';
import { ROOFTOPS } from './map';
import { spawn } from './physics';
import { decodeSnapshot } from './protocol/decode';
import { encodeSnapshot } from './protocol/encode';
import { onWire } from './protocol/input';
import { KEY } from './types';
import type { PlayerState } from './types';
import { build } from './world';
import { IDLE } from '../../test/teams';

const world = build(ROOFTOPS);

const inside = (p: PlayerState) =>
  world.def.brushes.some(
    b =>
      p.x > b.min[0] + 1e-3 &&
      p.x < b.max[0] - 1e-3 &&
      p.z > b.min[2] + 1e-3 &&
      p.z < b.max[2] - 1e-3 &&
      p.y > b.min[1] + 1e-3 &&
      p.y < b.max[1] - 1e-3,
  );

describe('random fire on ROOFTOPS', () => {
  it('keeps the gun fields in range and on the wire, whatever is pressed, hit or not', () => {
    // Every key at random, FIRE and BLADE included, held a few steps; the host's hits dropped in at
    // random (health down, down for DOWN_TICKS, the weapons gone), and a gun and a katana handed
    // back now and then.
    let shots = 0;
    let rails = 0;
    let rings = 0;
    let cuts = 0;
    let wielded = 0;
    let flaks = 0;
    let volleys = 0;
    let downs = 0;
    let wasDown = false;
    for (const [seed, team] of [
      [11, 0],
      [12, 1],
      [13, 0],
      [14, 1],
    ]) {
      let s = seed;
      const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
      const p = spawn(0, world, 0, team);
      let keys = 0;
      let yaw = p.yaw;
      for (let k = 0; k < 20000; k++) {
        if (k % 6 === 0) {
          keys = (rnd() < 0.8 ? KEY.FORWARD : 0) | (Math.floor(rnd() * 0x1000) & ~KEY.FORWARD);
          // One RAIL in four with RIFLE too: the flak shotgun's choice. (RIFLE alone is never
          // pressed here.)
          keys |= keys & KEY.RAIL && k % 24 === 0 ? KEY.RIFLE : 0;
          // G less often: each rail gun's ring overheats it for 2 s, and its bolt would seldom go out.
          keys &= rnd() < 0.15 ? ~0 : ~KEY.SPECIAL;
          yaw += (rnd() - 0.5) * 1.5;
        }
        const before = p.shots;
        const struck = step(
          p,
          onWire({ seq: 0, keys, yaw, pitch: Math.sin(k / 40) * MAX_PITCH }),
          world,
          team,
        );
        const label = `seed ${seed}, step ${k}`;
        // A plasma shot, a laser shot and the rail gun's ring count a shot; its bolt is a step spent
        // zapping. The flak shotgun counts each ball it throws: a barrel's shards, or the pellets of
        // the shells it fired at once (`power`).
        const balls =
          struck === STRIKE.FLAK
            ? FLAK_SHARDS
            : struck === STRIKE.BUCK
              ? FLAK_PELLETS * p.power!
              : struck === STRIKE.ROCKETS || struck === STRIKE.BOUNCERS
                ? p.power!
                : +(
                    struck === STRIKE.SHOT ||
                    struck === STRIKE.LASER ||
                    struck === STRIKE.NADE ||
                    struck === STRIKE.RING
                  );
        expect((p.shots - before) & 255, label).toBe(balls);
        expect((struck !== STRIKE.FLAK && struck !== STRIKE.BUCK) || !!p.flaked, label).toBe(true);
        flaks += +(struck === STRIKE.FLAK || struck === STRIKE.BUCK);
        expect(
          (struck !== STRIKE.ROCKETS && struck !== STRIKE.BOUNCERS) || !!p.rocketed,
          label,
        ).toBe(true);
        volleys += +(struck === STRIKE.ROCKETS || struck === STRIKE.BOUNCERS);
        expect(struck !== STRIKE.RING || !!p.railed, label).toBe(true);
        expect((struck !== STRIKE.LASER && struck !== STRIKE.NADE) || !!p.rifled, label).toBe(true);
        expect(struck === STRIKE.RAIL, label).toBe(!!p.zapping);
        expect(!p.zapping || !!p.railed, label).toBe(true);
        shots += +(struck === STRIKE.SHOT);
        rails += +(struck === STRIKE.RAIL);
        rings += +(struck === STRIKE.RING);
        cuts += +(struck === STRIKE.CUT);
        wielded += +!!p.wield;
        // In hand: the katana in mid swing, else the weapon wanted (BLADE, RAIL, RIFLE, or none for
        // the gun) when he has it, else the first he has of the gun, the katana, the rail gun and
        // the rifle; one at most.
        // RAIL and RIFLE together want the flak shotgun (5), BLADE and RAIL the rocket launcher (6).
        const has = [
          p.ammo >= 0,
          !!p.blade,
          (p.rail ?? -1) >= 0,
          (p.rifle ?? -1) >= 0,
          false,
          (p.flak ?? -1) >= 0,
          (p.rockets ?? -1) >= 0,
        ];
        const want =
          (keys & (KEY.BLADE | KEY.RAIL | KEY.RIFLE)) === (KEY.BLADE | KEY.RAIL)
            ? 6
            : keys & KEY.BLADE
              ? 1
              : (keys & (KEY.RAIL | KEY.RIFLE)) === (KEY.RAIL | KEY.RIFLE)
                ? 5
                : keys & KEY.RAIL
                  ? 2
                  : keys & KEY.RIFLE
                    ? 3
                    : 0;
        const hand = p.swing && p.blade ? 1 : has[want] ? want : has.indexOf(true);
        if (!p.down && !p.lock) {
          expect([!!p.wield, !!p.railed, !!p.rifled, !!p.flaked, !!p.rocketed], label).toEqual([
            hand == 1,
            hand == 2,
            hand == 3,
            hand == 5,
            hand == 6,
          ]);
        }
        if (!p.down && rnd() < 0.002) {
          Object.assign(p, {
            hp: 0,
            down: DOWN_TICKS,
            ammo: -1,
            cool: 0,
            blade: false,
            wield: false,
            swing: 0,
            rail: -1,
            railed: false,
            mag: 0,
            cap: 0,
            reload: 0,
            rifle: -1,
            clip: 0,
            rifled: false,
            nades: 0,
            lob: 0,
            flak: -1,
            shells: 0,
            flaked: false,
            rockets: -1,
            tubes: 0,
            volley: 0,
            tight: false,
            loading: 0,
            rocketed: false,
          });
        } else if (!p.down && p.hp > 1 && rnd() < 0.01) {
          p.hp--;
          // Some armour now and then, as an armour pickup gives it: on the wire with the health.
          p.armor = Math.floor(rnd() * (ARMOR_MAX + 1));
        }
        // With no weapon at all as the step left him: a swing is then a punch.
        const bare =
          p.ammo < 0 &&
          !p.blade &&
          (p.rail ?? -1) < 0 &&
          (p.rifle ?? -1) < 0 &&
          (p.flak ?? -1) < 0 &&
          (p.rockets ?? -1) < 0;
        // The weapons come back at random now and then, as a respawn's rank would give them.
        if (!p.down && p.ammo <= 0 && rnd() < 0.02) {
          [p.ammo, p.mag] = [AMMO_MAX, GUN_MAG];
        }
        if (!p.down && !p.blade && rnd() < 0.01) {
          p.blade = true;
        }
        if (!p.down && (p.rockets ?? -1) <= 0 && k % 97 === 0) {
          p.rockets = ROCKET_MAX;
        }
        if (!p.down && (p.rail ?? -1) <= 0 && rnd() < 0.01) {
          [p.rail, p.cap] = [RAIL_MAX, RAIL_CAP];
        }
        if (!p.down && (p.flak ?? -1) <= 0 && rnd() < 0.01) {
          [p.flak, p.shells] = [FLAK_MAX, FLAK_LOAD];
        }
        downs += +(p.down > 0 && !wasDown);
        wasDown = p.down > 0;
        for (const v of [p.x, p.y, p.z, p.vx, p.vy, p.vz]) {
          expect(Number.isFinite(v), label).toBe(true);
        }
        expect(inside(p), label).toBe(false);
        expect(p.y, label).toBeGreaterThan(ROOFTOPS.floor - 3);
        expect(p.hp, label).toBeGreaterThanOrEqual(0);
        expect(p.hp, label).toBeLessThanOrEqual(HP_MAX);
        expect(p.ammo, label).toBeGreaterThanOrEqual(-1);
        expect(p.ammo, label).toBeLessThanOrEqual(AMMO_MAX);
        // Twice the cooldown after the pistol's burst, or the flak shotgun's, within the 4 bits
        // `cool` has on the wire.
        expect(p.cool, label).toBeLessThanOrEqual(Math.max(2 * GUN_COOLDOWN, FLAK_COOL));
        expect(p.cool, label).toBeLessThanOrEqual(15);
        expect(p.down, label).toBeLessThanOrEqual(DOWN_TICKS);
        expect(p.down > 0, label).toBe(p.hp === 0);
        expect(p.down > 0 ? p.ammo : -1, label).toBe(-1);
        // The battery holds no more than the gun has, nor the capsule than the rail gun.
        expect(p.mag, label).toBeLessThanOrEqual(Math.min(GUN_MAG, Math.max(p.ammo, 0)));
        expect(p.cap ?? 0, label).toBeLessThanOrEqual(
          Math.min(RAIL_CAP, Math.max(p.rail ?? -1, 0)),
        );
        expect(p.reload, label).toBeLessThanOrEqual(
          Math.max(GUN_RELOAD, RAIL_RELOAD, RIFLE_RELOAD, FLAK_RELOAD),
        );
        // The flak shotgun's barrels hold no more than the shells he carries.
        expect(p.flak ?? -1, label).toBeGreaterThanOrEqual(-1);
        expect(p.flak ?? -1, label).toBeLessThanOrEqual(FLAK_MAX);
        expect(p.shells ?? 0, label).toBeLessThanOrEqual(
          Math.min(FLAK_LOAD, Math.max(p.flak ?? -1, 0)),
        );
        expect(!p.flaked || (p.flak ?? -1) >= 0, label).toBe(true);
        // The rocket launcher's barrels too, and they are loaded only in hand, never full: six are launched.
        expect(p.tubes ?? 0, label).toBeLessThanOrEqual(
          Math.min(ROCKET_TUBES - 1, Math.max(p.rockets ?? -1, 0)),
        );
        expect(!p.tubes, label).toBe(!p.volley);
        expect(!p.tubes || !!p.rocketed, label).toBe(true);
        expect(p.loading ?? 0, label).toBeLessThanOrEqual(ROCKET_LOAD);
        expect(p.clip ?? 0, label).toBeLessThanOrEqual(
          Math.min(RIFLE_CLIP, Math.max(p.rifle ?? -1, 0)),
        );
        expect(p.shots & 255, label).toBe(p.shots);
        // The katana: the swing runs in the katana's ticks, only with the katana in hand, and
        // only a katana that is there is in hand.
        expect(p.swing, label).toBeGreaterThanOrEqual(0);
        expect(p.swing, label).toBeLessThanOrEqual(swingOf(p).ticks);
        expect(!p.wield || p.blade, label).toBe(true);
        // Or a punch, with no weapon at all.
        expect(!p.swing || p.wield || bare, label).toBe(true);
        expect(!p.down || (!p.blade && !p.wield && !p.swing), label).toBe(true);
        expect(p.rail ?? -1, label).toBeGreaterThanOrEqual(-1);
        expect(p.rail ?? -1, label).toBeLessThanOrEqual(RAIL_MAX);
        expect(!p.railed || (p.rail ?? -1) >= 0, label).toBe(true);
        if (k % 5 === 0) {
          const [back] = decodeSnapshot(
            encodeSnapshot({ tick: 0, players: [{ ...p, ack: 0, by: 0 }], ...IDLE }),
          )!.players;
          expect(back, label).toMatchObject({
            hp: p.hp,
            armor: p.armor ?? 0,
            ammo: p.ammo,
            cool: p.cool,
            down: p.down,
            shots: p.shots,
            hits: p.hits,
            blade: !!p.blade,
            wield: !!p.wield,
            swing: p.swing ?? 0,
            cut: p.cut ?? 0,
            zap: !!p.zap,
            rail: p.rail ?? -1,
            railed: !!p.railed,
            zapping: !!p.zapping,
            flak: p.flak ?? -1,
            shells: p.shells ?? 0,
            flaked: !!p.flaked,
            rockets: p.rockets ?? -1,
            tubes: p.tubes ?? 0,
            volley: p.volley ?? 0,
            tight: !!p.tight,
            loading: p.loading ?? 0,
            rocketed: !!p.rocketed,
          });
        }
      }
    }
    // The run fired and went down and got up many times: or it proves little.
    expect(shots).toBeGreaterThan(300);
    expect(rails).toBeGreaterThan(100);
    expect(rings).toBeGreaterThanOrEqual(5);
    expect(cuts).toBeGreaterThan(300);
    expect(wielded).toBeGreaterThan(5000);
    expect(flaks).toBeGreaterThan(20);
    expect(volleys).toBeGreaterThan(20);
    expect(downs).toBeGreaterThan(20);
  }, 60_000);
});
