// The rockfall behind him in the room, on the real level (docs/CAVES.md "The rockfall"; the user, 2026-12-31): wherever and
// however he comes out of the gorge he is clear of it, no class gets back through or over it, his page has it as the host does,
// and a death puts him back before it.
import { describe, expect, it } from 'vitest';
import { peer, roster } from '../../../../test/room';
import { STEP as MS } from '../../../../test/predict';
import { createPredictor } from '../../../client/play/predict';
import { SCENE_TICKS, SKIP_AFTER } from '../../caves/data';
import { CAVES } from '../../caves/level';
import { SEALS, TIERS } from '../../caves/rockfall';
import { PART } from '../../caves/types';
import type { Vec3 } from '../../caves/types';
import { PLAYER_R } from '../../constants/core';
import { ROLE } from '../../kit';
import { lcg } from '../../maths/rng';
import { decodeSnapshot } from '../../protocol/decode';
import { encodeInput } from '../../protocol/input';
import { Room } from '../../room';
import { readyCaves } from './ready';
import { isGuard } from '../../survival/crawler/kits';
import { KEY } from '../../types';
import { build } from '../../world';

readyCaves();
const CLASSES = [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER];
const FOOT = TIERS[0][0];

/** The last part, his page with him, and a step of both on `keys`. */
const level = (role: number) => {
  const room = new Room(
    { mode: 'survival', escape: true, ranked: true, maxPlayers: 15, escapeStep: PART.ASCENT },
    CAVES,
  );
  const conn = peer();
  room.connect(conn);
  room.receive(conn, JSON.stringify({ t: 'join', name: 'a', role, rank: 9 }));
  room.ctf.caves!.awake = true;
  const [man] = room.humans();
  const page = createPredictor(build(CAVES));
  const teams = new Map(roster(conn).players.map(p => [p.id, p.team]));
  page.you(man.info.id, 0, role, teams, 1);
  let [now, seen] = [0, 0];
  const read = () => {
    for (; seen < conn.bins.length; seen++) {
      page.snapshot(decodeSnapshot(conn.bins[seen])!, now);
    }
  };
  const step = (keys = 0, yaw = -Math.PI / 2, pitch = 0) => {
    now += MS;
    const sent = encodeInput(page.step({ keys, yaw, pitch }, now));
    const own = page.me(1);
    room.receive(conn, sent);
    room.tick();
    const mine = own && [own.x, own.y, own.z, own.vx, own.vy, own.vz];
    const { x, y, z, vx, vy, vz } = man.state;
    read();
    return { mine, his: [x, y, z, vx, vy, vz] };
  };
  const put = ([x, y, z]: Vec3) => {
    Object.assign(man.state, { x, y, z, vx: 0, vy: 0, vz: 0 });
    room.tick();
    read();
  };
  return { room, man, state: room.world.caves!, step, put };
};
type Level = ReturnType<typeof level>;
/** Out of the gorge along `yaw` till the scene stops him. */
const comeOut = ({ state, step }: Level, keys = KEY.FORWARD | KEY.SPRINT, yaw = -Math.PI / 2) => {
  for (let k = 0; k < 400 && state.scene < 0; k++) {
    step(typeof keys === 'number' && k % 50 < 25 ? keys : KEY.FORWARD | KEY.SPRINT, yaw);
  }
  expect(state.def.scenes[state.scene]?.kind).toBe('threat');
};
const skip = ({ state, step }: Level) => {
  for (let k = 0; k <= SKIP_AFTER; k++) {
    step();
  }
  step(KEY.USE);
  step();
  expect(state.scene).toBe(-1);
};

describe('the rockfall behind him', () => {
  it.each(CLASSES)(
    'comes down clear of class %i, however he comes out',
    role => {
      const more = [0, KEY.CROUCH, KEY.JUMP, KEY.DASH];
      for (const z of [49.6, 51, 53, 55.4]) {
        for (const extra of more) {
          for (const yaw of [-1.2, -1.57, -1.94]) {
            const l = level(role);
            l.put([64.6, 35.3, z]);
            expect(l.state.fell).toBe(false);
            comeOut(l, KEY.FORWARD | KEY.SPRINT | extra, yaw);
            const { x } = l.man.state;
            expect(l.state.fell).toBe(true);
            expect(x).toBeGreaterThan(FOOT + 4);
            expect(x).toBeLessThan(71);
          }
        }
      }
    },
    60000,
  );

  it.each(CLASSES)(
    'lets class %i neither through nor over, on the host and on his page alike',
    role => {
      const l = level(role);
      const { man, step, state } = l;
      l.put([66, 35, 53]);
      comeOut(l);
      skip(l);
      const rnd = lcg(5 + role);
      const spare = [KEY.JUMP, KEY.CROUCH, KEY.DASH, KEY.SPECIAL, KEY.FIRE, KEY.LEFT, KEY.RIGHT];
      let [keys, yaw, pitch, least, high, differ] = [0, 1.57, 0, Infinity, 0, 0];
      for (let k = 0; k < 60 * 40; k++) {
        if (k % 20 === 0) {
          keys = spare.reduce(
            (m, b) => (rnd() < 0.35 ? m | b : m),
            KEY.FORWARD | KEY.SPRINT | (rnd() < 0.2 ? KEY.BLADE : 0),
          );
          // Now along it, now at it, now up its face and at the bridge over it.
          yaw = 1.57 + 2.4 * (rnd() - 0.5);
          pitch = -0.2 + 1.3 * rnd();
        }
        if (man.state.x > 68.5) {
          yaw = 1.57;
        }
        man.state.hp = l.room.kit(man).hp;
        const { mine, his } = step(k % 20 < 10 ? keys : keys & ~KEY.JUMP, yaw, pitch);
        if (mine && JSON.stringify(mine) !== JSON.stringify(his)) {
          differ++;
        }
        expect(man.state.down).toBe(0);
        least = Math.min(least, man.state.x);
        high = Math.max(high, man.state.y);
      }
      expect(state.fell).toBe(true);
      expect(least).toBeGreaterThan(FOOT + PLAYER_R - 0.02);
      expect(least).toBeLessThan(FOOT + PLAYER_R + 0.2);
      expect(high).toBeGreaterThan(36);
      expect(differ).toBe(0);
    },
    60000,
  );

  it('is down at once for one who skips the scene, and stays so in the snapshots', () => {
    const l = level(ROLE.MARINE);
    l.put([67, 35, 53]);
    expect(l.room.ctf.wire().caves!.fell).toBe(false);
    comeOut(l);
    skip(l);
    expect(l.room.ctf.wire().caves!.fell).toBe(true);
    for (let k = 0; k < 240; k++) {
      l.step(KEY.FORWARD | KEY.SPRINT, 1.57);
    }
    expect(l.man.state.x).toBeCloseTo(FOOT + PLAYER_R, 1);
  });

  it('takes the brood that came after him with it', () => {
    const l = level(ROLE.MARINE);
    l.put([60, 35, 53]);
    const { room } = l;
    const guards = () => room.players().filter(p => p.bot && isGuard(p.info)).length;
    expect(guards()).toBe(6);
    const xeno = room.players().find(p => p.bot && !isGuard(p.info));
    if (!xeno) {
      room.enlist(room.players(), 1);
    }
    expect(room.players().filter(p => p.bot).length).toBeGreaterThan(6);
    l.put([67, 35, 53]);
    comeOut(l);
    expect(guards()).toBe(6);
    expect(room.players().filter(p => p.bot)).toHaveLength(6);
  });

  it.each(CLASSES)(
    'has class %i back before it after a death, out of the reach of the six',
    role => {
      const l = level(role);
      const { room, man, state, step } = l;
      l.put([67, 35, 53]);
      comeOut(l);
      for (let k = 0; k <= SCENE_TICKS.threat; k++) {
        step();
      }
      room.harm(man, Infinity);
      for (let k = 0; man.state.down && k < 1200; k++) {
        step();
      }
      expect(state).toMatchObject({ fell: true, scene: -1 });
      const { x, y, z } = man.state;
      expect(x).toBeGreaterThan(FOOT + 1);
      expect(x).toBeLessThan(69);
      expect(z).toBeGreaterThan(SEALS.z[0] + 3);
      expect(z).toBeLessThan(SEALS.z[1] - 3);
      expect(y).toBe(35);
      // He looks at the plain.
      expect(Math.sin(man.state.yaw)).toBeCloseTo(-1, 3);
      step();
      step();
      const six = room.players().filter(p => p.bot && isGuard(p.info));
      expect(six).toHaveLength(6);
      const hp = man.state.hp;
      for (let k = 0; k < 600; k++) {
        step();
        six.forEach((g, i) => {
          const at = state.def.ambushes.at(-1)!.lairs[i].at;
          expect(Math.hypot(g.state.x - at[0], g.state.z - at[2])).toBeLessThan(0.1);
          expect(Math.hypot(g.state.x - x, g.state.z - z)).toBeGreaterThan(14);
        });
      }
      expect([man.state.hp, man.state.x]).toEqual([hp, x]);
      expect(room.ctf.caves!.joined).toBeUndefined();
    },
  );
});
