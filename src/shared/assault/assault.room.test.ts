// The landing through the room (assault/, room/assault.ts): the barge waves and their carry, the
// dead attacker waiting for the next wave, the defenders at the rear, a bunker taken, contested and
// paused, the summit locked then won, the rounds swapped, the winner and the time limit. The arena
// with the landing's places (test/assault.ts) passed explicitly: no real map is needed.
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { DOWN_TICKS } from '../constants/guns';
import { Room } from '../room';
import type { Player } from '../room/shared';
import { KEY } from '../types';
import type { Rules } from '../types';
import { BEACHHEAD, LANDING } from '../../../test/assault';
import { join, roster, snap, ticks } from '../../../test/room';
import type { Peer } from '../../../test/room';
import { encodeInput } from '../protocol/input';
import { LEAD_TICKS, RUN_TICKS, WAVE_TICKS, bargeSpot, roundTicks } from '.';
import {
  ASSAULT_TIME,
  DEFEND_DOWN,
  DEFEND_LATE,
  FIRST_WAIT,
  HOLD,
  NONE,
  ONLY_ROUND,
  ROUND,
  TAKE,
} from './data';
import { Assault } from './match';
import type { HoldZone } from './types';

/** A red attacker and a blue defender in the arena's landing, after the round's first tick. */
const setup = (rules: Partial<Rules> = {}) => {
  const room = new Room({ mode: 'assault', bots: 0, ...rules }, BEACHHEAD);
  const rc = join(room, 'red');
  const bc = join(room, 'blue');
  room.tick();
  const a = room.ctf.assault!;
  const of = (c: Peer) => room['peers'].get(c)!;
  const seqs = new Map<Peer, number>();
  /** One input of `c`, then a host tick. */
  const step = (c: Peer, keys = 0, yaw = 0) => {
    const seq = seqs.get(c) ?? 0;
    seqs.set(c, seq + 1);
    room.receive(c, encodeInput({ seq, keys, yaw, pitch: 0 }));
    room.tick();
  };
  return { room, rc, bc, red: of(rc), blue: of(bc), a, step };
};

/** The round's tick the first barges ground at: LEAD further out than a wave's run. */
const GROUNDED = LEAD_TICKS + RUN_TICKS;

const feet = (p: Player) => ({ x: p.state.x, y: p.state.y, z: p.state.z });

/** Puts `p` at the foot of zone `z`, still. */
const into = (p: Player, z: HoldZone) =>
  Object.assign(p.state, { x: z.at[0], y: z.at[1], z: z.at[2], vx: 0, vy: 0, vz: 0 });

/** The rear's seats, one of them drawn for each defender (rear.room.test.ts). */
const REAR = LANDING.rear.map(([x, y, z]) => ({ x, y, z }));

const away = (p: Player) => Object.assign(p.state, { x: 0, y: 1, z: 0 });

describe('the landing: the room', () => {
  it('plays two rounds in its own time, red landing first, the mode in the roster', () => {
    const { room, rc, red, blue, a } = setup();
    expect(room.rules.timeLimit).toBe(ASSAULT_TIME);
    expect(roster(rc).mode).toBe('assault');
    expect([red.info.team, blue.info.team]).toEqual([0, 1]);
    expect([a.round, a.attack, a.t]).toEqual([1, 0, 0]);
  });
});

describe('the landing: the barges', () => {
  it('boards the attackers at the round start and carries them to the shore', () => {
    const { rc, red, blue, a, step } = setup();
    expect(a.aboard.get(red.info.id)).toEqual([0, 0]);
    const start = bargeSpot(LANDING.barges[0], 0, -LEAD_TICKS);
    expect(feet(red)).toEqual({ x: start.x, y: start.y, z: start.z });
    expect(REAR).toContainEqual(feet(blue));
    // Standing still, he keeps his slot to the float32; no weapon works aboard.
    for (let k = 1; k <= GROUNDED; k++) {
      step(rc, KEY.FIRE, 1);
      const spot = bargeSpot(LANDING.barges[0], 0, k - LEAD_TICKS);
      expect(feet(red)).toEqual({ x: spot.x, y: spot.y, z: spot.z });
      expect(red.state.vx).toBe(spot.vx);
    }
    expect(red.state.yaw).toBeCloseTo(1, 3);
    expect(red.state.shots).toBe(0);
    // Grounded: his slot of the wave is free.
    expect(a.aboard.size).toBe(0);
  });

  it('keeps a dead attacker down until the next wave sets out, then boards him', () => {
    const { room, rc, red, a, step } = setup();
    ticks(room, GROUNDED + 10);
    room.harm(red, 100);
    expect(red.state.down).toBeGreaterThan(0);
    while (a.t < 2 * WAVE_TICKS - 1) {
      step(rc);
      expect(red.state.down).toBe(DOWN_TICKS);
    }
    step(rc);
    expect(a.t).toBe(2 * WAVE_TICKS);
    expect(red.state.down).toBe(0);
    expect(a.aboard.get(red.info.id)).toEqual([1, 0]);
    const spot = bargeSpot(LANDING.barges[1], 0, 0);
    expect(feet(red)).toEqual({ x: spot.x, y: spot.y, z: spot.z });
  });

  it('brings the dead back by barge once a bunker fell too, so that every wave crosses the beach', () => {
    const { room, rc, red, a, step } = setup();
    ticks(room, GROUNDED + 10);
    a.fallen[1] = true;
    room.harm(red, 100);
    while (a.t < 2 * WAVE_TICKS) {
      step(rc);
    }
    expect(red.state.down).toBe(0);
    expect(a.aboard.get(red.info.id)).toEqual([1, 0]);
  });

  it('fills the barges four a barge, lane by lane, in join order', () => {
    const room = new Room({ mode: 'assault', bots: 0, maxPlayers: 16 }, BEACHHEAD);
    for (let k = 0; k < 12; k++) {
      join(room, `p${k}`);
    }
    room.tick();
    const a = room.ctf.assault!;
    const reds = room
      .players()
      .filter(p => p.info.team === 0)
      .sort((p, q) => p.info.id - q.info.id);
    expect(reds.map(p => a.aboard.get(p.info.id))).toEqual([
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 0],
      [1, 1],
    ]);
  });

  it('brings a defender back at the rear after DEFEND_DOWN seconds', () => {
    const { room, bc, blue, step } = setup();
    away(blue);
    room.harm(blue, 100);
    for (let k = 1; k < DEFEND_DOWN * TICK_HZ; k++) {
      step(bc);
      expect(blue.state.down).toBeGreaterThan(0);
    }
    for (let k = 0; k < 3 && blue.state.down; k++) {
      step(bc);
    }
    expect(blue.state.down).toBe(0);
    expect(REAR).toContainEqual(feet(blue));
  });

  it('keeps a defender down DEFEND_LATE seconds once the summit is unlocked', () => {
    const { room, bc, blue, a, step } = setup();
    a.fallen[0] = true;
    away(blue);
    room.harm(blue, 100);
    for (let k = 1; k < DEFEND_LATE * TICK_HZ; k++) {
      step(bc);
      expect(blue.state.down).toBeGreaterThan(0);
    }
    for (let k = 0; k < 3 && blue.state.down; k++) {
      step(bc);
    }
    expect(blue.state.down).toBe(0);
  });
});

describe('the landing: the bunkers and the summit', () => {
  it('takes a bunker held alone TAKE s in all: paused while contested, kept when left, never lost', () => {
    const { room, red, blue, a } = setup();
    ticks(room, RUN_TICKS);
    const zone = LANDING.bunkers[0].zone;
    into(red, zone);
    ticks(room, 5 * TICK_HZ);
    expect(a.held[0]).toBe(5 * TICK_HZ);
    into(blue, zone);
    ticks(room, 2 * TICK_HZ);
    expect(a.held[0]).toBe(5 * TICK_HZ);
    away(blue);
    away(red);
    ticks(room, 2 * TICK_HZ);
    expect(a.held[0]).toBe(5 * TICK_HZ);
    into(red, zone);
    ticks(room, (TAKE - 5) * TICK_HZ - 1);
    expect(a.fallen[0]).toBe(false);
    ticks(room, 1);
    expect(a.fallen).toEqual([true, false]);
    into(blue, zone);
    away(red);
    ticks(room, TICK_HZ);
    expect(a.fallen[0]).toBe(true);
  });

  it('locks the summit while every bunker holds, then gives the round to its hold', () => {
    const { room, rc, red, blue, a } = setup();
    ticks(room, RUN_TICKS);
    away(blue);
    into(red, LANDING.summit);
    ticks(room, 30 * TICK_HZ);
    expect(a.summit).toBe(0);
    // On the wire: the round, the team landing, the summit locked, the bunkers untouched.
    expect(snap(rc).assault).toMatchObject({
      round: 1,
      attack: 0,
      locked: true,
      summit: 0,
      bunkers: [
        { held: 0, fallen: false },
        { held: 0, fallen: false },
      ],
    });
    into(red, LANDING.bunkers[1].zone);
    ticks(room, TAKE * TICK_HZ);
    expect(a.locked()).toBe(false);
    into(red, LANDING.summit);
    ticks(room, HOLD * TICK_HZ - 1);
    expect(a.round).toBe(1);
    const t = a.t + 1;
    ticks(room, 1);
    // Round 2 at once: blue lands, red holds the rear.
    expect([a.round, a.attack, a.t, a.took[0], a.fell[0]]).toEqual([2, 1, 0, t, 1]);
    expect(a.aboard.get(blue.info.id)).toEqual([0, 0]);
    expect(REAR).toContainEqual(feet(red));
    expect(room.ctf.score).toEqual([2, 0]);
  });
});

describe('the landing of one round (Rules.landOnce)', () => {
  it.each([0, 1])(
    'is won by the attackers, team %i, with the summit, else by the defenders',
    first => {
      const def = setup().a.def;
      const a = new Assault(def, 0, first, true);
      const [x, y, z] = def.summit.at;
      const up = [{ team: first, state: { x, y, z } }];
      a.tick([]);
      a.fallen[0] = true;
      a.summit = HOLD * TICK_HZ - 1;
      expect(a.tick(up)).toBe('done');
      expect(a.winner()).toBe(first);
      a.reset();
      a.tick([]);
      // Both bunkers taken, not the summit: lost all the same.
      a.fallen.fill(true);
      for (let k = 1; k < roundTicks(true); k++) {
        expect(a.tick([])).toBeUndefined();
      }
      expect(a.tick([])).toBe('done');
      expect(a.winner()).toBe(1 - first);
    },
  );

  it('ends the room at 5 minutes, its clock told from there', () => {
    const { a, room, rc } = setup({ landOnce: true });
    expect(room.ctf.wire()).toMatchObject({ clock: ONLY_ROUND, assault: { round: 1, only: true } });
    a.t = roundTicks(true) - 2;
    ticks(room, 1);
    expect(room.ctf.over).toBe(false);
    ticks(room, 1);
    expect(room.ctf.over).toBe(true);
    expect(rc.texts.find(m => m.t === 'end')).toMatchObject({ win: 1 });
  });
});

describe('the landing: the rounds and the winner', () => {
  it('ends each round at ROUND s, the sides swapped, and the match after the second: a draw', () => {
    const { room, rc, a } = setup();
    ticks(room, roundTicks() - 1);
    expect(a.round).toBe(1);
    ticks(room, 1);
    expect([a.round, a.attack, a.took[0]]).toEqual([2, 1, NONE]);
    expect(room.ctf.wire().clock).toBe(ROUND);
    ticks(room, roundTicks());
    expect(room.ctf.over).toBe(true);
    const end = rc.texts.find(m => m.t === 'end');
    expect(end).toMatchObject({ win: -1 });
  });

  it('stands its clock while the first barges run in from further out', () => {
    const { room, a } = setup();
    for (const t of [0, 1, LEAD_TICKS - 1, LEAD_TICKS, LEAD_TICKS + TICK_HZ - 1]) {
      ticks(room, t - a.t);
      expect([a.t, room.ctf.wire().clock]).toEqual([t, ROUND]);
    }
    ticks(room, 1);
    expect(room.ctf.wire().clock).toBe(ROUND - 1);
  });

  it('gives the match to the faster summit, else to the only one, else to more bunkers', () => {
    const { a } = setup();
    const win = (took: number[], fell: number[]) => {
      [a.took, a.fell] = [took, fell];
      return a.winner();
    };
    expect(win([900, 1200], [1, 2])).toBe(0);
    expect(win([1500, 1200], [2, 1])).toBe(1);
    expect(win([1200, 1200], [1, 1])).toBe(-1);
    expect(win([NONE, 3000], [2, 1])).toBe(1);
    expect(win([3000, NONE], [1, 2])).toBe(0);
    expect(win([NONE, NONE], [1, 2])).toBe(1);
    expect(win([NONE, NONE], [2, 0])).toBe(0);
    expect(win([NONE, NONE], [1, 1])).toBe(-1);
  });
});

describe("the match's first barges", () => {
  /** A room under its timer, which the test ticks. */
  const hosted = () => {
    const room = new Room({ mode: 'assault', bots: 0 }, BEACHHEAD);
    room.start(() => () => {});
    const c = join(room, 'red');
    const a = room.ctf.assault!;
    return { room, c, a, me: room['peers'].get(c)! };
  };

  it('wait at sea, their riders aboard, until a first person plays (the user, 2026-12-31)', () => {
    const { room, c, a, me } = hosted();
    ticks(room, 600);
    expect(a.t).toBe(0);
    expect(a.aboard.has(me.info.id)).toBe(true);
    room.receive(c, encodeInput({ seq: 0, keys: 0, yaw: 0, pitch: 0 }));
    ticks(room, 60);
    expect(a.t).toBeGreaterThanOrEqual(59);
    expect(a.aboard.has(me.info.id)).toBe(true);
    room.stop();
  });

  it('wait for nobody longer than FIRST_WAIT', () => {
    const { room, a } = hosted();
    ticks(room, FIRST_WAIT * TICK_HZ + 1);
    expect(a.t).toBe(0);
    ticks(room, 10);
    expect(a.t).toBe(10);
    room.stop();
  });
});
