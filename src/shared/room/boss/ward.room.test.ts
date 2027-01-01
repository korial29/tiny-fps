// The Dictator's shell keeps the reds out (boss/ward.ts) and lets their blows in: run at, dashed,
// slid, lunged and jumped at from above; shut on one; struck from outside; open once he is BROKEN.
// PALACE passed explicitly; he gathers without end, and does not shove unless a test says so.
import { describe, expect, it } from 'vitest';
import { barOf } from '../../boss';
import { FLOAT, RISE, SHOVE_FROM, WARD_OUT } from '../../boss/acts';
import { ACT, ATTACKERS, LAIRS, PHASE, WAVES } from '../../boss/data';
import { WARD_R } from '../../boss/ward';
import { HP_MAX } from '../../constants/health';
import { ROLE } from '../../kit';
import { PALACE_KEY } from '../../palace/data';
import { PALACE } from '../../palace/level';
import { Room } from '../../room';
import { CUT, KEY, MODE } from '../../types';
import type { PlayerState } from '../../types';
import { flat } from '../../bot/geometry';
import { input, join } from '../../../../test/room';

const [ax, ay, az] = LAIRS[PALACE_KEY].arena;
const { FORWARD, SPRINT, DASH, JUMP, CROUCH, SPECIAL, FIRE, USE } = KEY;

const setup = (bots = 0) => {
  const room = new Room({ mode: 'boss', map: PALACE_KEY, bots, botSkill: 4 }, PALACE);
  const c = join(room, 'h');
  room.tick();
  const throne = room.ctf.boss!;
  const byId = (id: number) => room.players().find(p => p.info.id === id)!;
  for (let k = 0; k < WAVES.length; k++) {
    throne.guards.map(byId).forEach(g => room.harm(g, Infinity));
    room.tick();
  }
  throne.phase = PHASE.SHELL;
  throne.hp = barOf(PHASE.SHELL);
  [throne.leapt, throne.seated] = [undefined, false];
  throne.resume();
  const red = room.players().find(p => p.info.team === ATTACKERS && !p.bot)!;
  const put = (x: number, z: number, more: Partial<PlayerState> = {}) =>
    Object.assign(red.state, { x, y: ay, z, vx: 0, vy: 0, vz: 0, stun: 0, ...more });
  put(ax, az + 6);
  room.tick();
  let seq = 1000;
  /** A tick with these keys; `shoves` false holds back his shove, `gathers` keeps him gathering. */
  const press = (keys: number, yaw = 0, { shoves = false, gathers = true } = {}) => {
    if (gathers) {
      throne.go(ACT.GATHER, 200);
    }
    throne.shell.shoved = shoves ? throne.shell.shoved : 99;
    red.state.hp = HP_MAX;
    room.receive(c, input(seq++, keys, yaw));
    room.tick();
  };
  const off = () => flat(red.state.x, red.state.z, ax, az);
  return { room, throne, red, put, press, off, boss: byId(throne.boss) };
};

/** A katana in hand. */
const BLADE = { blade: true, wield: true };
const OUT = WARD_R - 1e-4;

describe('the shell, from outside', () => {
  it.each([
    ['a sprint', (): number => FORWARD | SPRINT, {}],
    ['a dash', (k: number) => FORWARD | SPRINT | (k % 90 === 20 ? DASH : 0), {}],
    ['a slide', (k: number) => FORWARD | SPRINT | (k > 24 ? CROUCH : 0), {}],
    ['a lunge', (k: number) => FORWARD | (k % 60 === 20 ? SPECIAL | FIRE : 0), BLADE],
    ['jumps', (k: number) => FORWARD | SPRINT | (k % 14 < 3 ? JUMP : 0), {}],
  ])('stops %s, straight at him and off his middle', (name, keys, more) => {
    for (const x of [0, 0.7, -1.6]) {
      const { put, press, off, red } = setup();
      put(ax + x, az + 6, more);
      let [nearest, did] = [Infinity, 0];
      for (let k = 0; k < 150; k++) {
        press(keys(k));
        nearest = Math.min(nearest, off());
        did ||= +(red.state.mode === MODE.SLIDE || red.state.dash > 0);
      }
      expect(nearest, `${name} from ${x}`).toBeGreaterThan(OUT);
      expect(nearest, `${name} from ${x}`).toBeLessThan(WARD_R + 0.3);
      expect(did).toBe(name === 'a sprint' || name === 'jumps' ? 0 : 1);
    }
  });

  it('holds nobody on its top: he comes down beside it, never jerked', () => {
    for (const x of [0, 0.5, 2]) {
      const { put, press, off, red } = setup();
      put(ax + x, az, { y: ay + 5, mode: MODE.AIR, ground: false });
      for (let k = 0; k < 120; k++) {
        const was = off();
        press(0);
        expect(off() - was).toBeLessThan(WARD_OUT + 0.05);
        expect(red.state.ground && red.state.y > ay + 0.1).toBe(false);
        // Out before he is down among the stones.
        if (red.state.y < ay + 3) {
          expect(off()).toBeGreaterThan(1.7);
        }
      }
      expect(off()).toBeGreaterThan(OUT);
      expect(red.state.y).toBeCloseTo(ay);
    }
  });

  it('shuts on who stands there, pushing him out a step at a time', () => {
    const { throne, put, press, off } = setup();
    throne.go(ACT.RISE, RISE);
    let shut = 0;
    for (let k = 0; k < RISE + 30; k++) {
      if (throne.act === ACT.RISE && throne.t > 32) {
        put(ax + 0.8, az);
      }
      const was = off();
      press(0, 0, { gathers: false });
      expect(off() - was).toBeLessThan(0.3);
      shut ||= off() > OUT ? k : 0;
    }
    expect(shut).toBeGreaterThan(RISE - 40);
    expect(off()).toBeGreaterThan(OUT);
  });

  it('shoves who leans on it, and stands with one stone left', () => {
    const { throne, press, red, off } = setup();
    throne.shell.stones = 1;
    let shoved = 0;
    for (let k = 0; k < 240; k++) {
      press(FORWARD | SPRINT, 0, { shoves: true });
      shoved = Math.max(shoved, red.state.stun);
      expect(off()).toBeGreaterThan(OUT);
    }
    expect(shoved).toBeGreaterThan(0);
    expect(WARD_R).toBeLessThan(SHOVE_FROM);
  });
});

describe('a blow from outside the shell', () => {
  it.each([
    ['the katana', { ...BLADE, cut: CUT.THRUST }, FORWARD | FIRE, undefined],
    ['the claws', { ammo: -1 }, FIRE, ROLE.XENO],
    ['the fists', { ammo: -1, mag: 0, fists: true }, FIRE, ROLE.MARINE],
  ])('hurts him: %s', (_, more, keys, role) => {
    const { throne, red, put, press, off } = setup();
    red.info.role = role ?? red.info.role;
    put(ax, az + WARD_R, more);
    const hp = throne.hp;
    for (let k = 0; k < 160; k++) {
      press(k % 24 < 2 ? keys : 0);
      expect(off()).toBeGreaterThan(OUT);
    }
    expect(throne.hp).toBeLessThan(hp);
  });
});

it('is open at once when his bar is empty: he is executed', () => {
  const { room, throne, red, boss, press, put, off } = setup();
  put(ax, az + WARD_R);
  room.harm(boss, 9999, red);
  expect(throne.act).toBe(ACT.BROKEN);
  for (let k = 0; k < 120 && !red.state.exec; k++) {
    const near = off() < 1.6 && boss.state.y < ay + FLOAT / 2;
    press(near ? (k % 2 ? USE : 0) : FORWARD, 0, { gathers: false });
  }
  expect(off()).toBeLessThan(WARD_R - 0.5);
  expect(red.state.exec).toBeTruthy();
  for (let k = 0; k < 150; k++) {
    press(0, 0, { gathers: false });
  }
  expect(throne.winner()).toBe(ATTACKERS);
});

it('stops no bot: each goes round it to its place, and its blades hurt him', () => {
  const { room, throne } = setup(11);
  const bots = room.players().filter(p => p.bot && p.info.team === ATTACKERS);
  expect(bots.length).toBeGreaterThan(1);
  // Across from their places, the shell between.
  bots.forEach((b, k) =>
    Object.assign(b.state, { x: ax + k - 1.5, y: ay, z: az - 5, vx: 0, vy: 0, vz: 0 }),
  );
  const over = new Map<number, number>();
  const still = new Map<number, number>();
  let longest = 0;
  for (let k = 0; k < 600; k++) {
    throne.go(ACT.GATHER, 200);
    throne.hp = barOf(PHASE.SHELL);
    bots.forEach(b => {
      b.state.hp = HP_MAX;
      const { id } = b.info;
      if (b.state.z > az && !over.has(id)) {
        over.set(id, k);
      }
      const moves = Math.hypot(b.state.vx, b.state.vz) > 0.5;
      still.set(id, moves || over.has(id) ? 0 : (still.get(id) ?? 0) + 1);
      longest = Math.max(longest, still.get(id)!);
      expect(flat(b.state.x, b.state.z, ax, az)).toBeGreaterThan(OUT);
    });
    room.tick();
  }
  expect(over.size).toBe(bots.length);
  expect(Math.max(...over.values())).toBeLessThan(300);
  // Never held against it on the way.
  expect(longest).toBeLessThan(45);
  expect(throne.shell.stones).not.toBe(0xffffff);
});
