// The landing barges under the riders' feet, on Landfall's shore (assault/barge.ts; the user,
// 2026-12-22: "you cannot move in the barge, and you fall through its floor when it opens"): walking
// and jumping on the deck between its sides, over the side into the sea, down the lowered ramp to
// the sand, and nobody dropped nor taken back to sea as it backs off.
import { describe, expect, it } from 'vitest';
import { join, peer, ticks } from '../../../test/room';
import { BEACHHEAD } from '../beachhead/level';
import { encodeInput } from '../protocol/input';
import { floorAt } from '../physics/collision';
import { Room } from '../room';
import { KEY, MODE } from '../types';
import { build } from '../world';
import { LEAD_TICKS, RUN_TICKS, WAVE_TICKS, bargeOff } from '.';
import { IDLE } from './lanes';
import { LINGER, STAY } from './data';
import { DECK } from './hull';
import { OFF_TICKS, runOf } from './lanes';

const lane = BEACHHEAD.assault!.barges[0];
const world = build(BEACHHEAD);
/** The looks up the beach, out to sea and along the shore, to the left and the right of the way in. */
const [ASHORE, SEAWARD, LEFT, RIGHT] = [-Math.PI / 2, Math.PI / 2, 0, Math.PI];
const { FORWARD, SPRINT, JUMP, DASH, CROUCH } = KEY;

/** The round's tick the first barges ground at: LEAD further out than a wave's run. */
const GROUNDED = LEAD_TICKS + RUN_TICKS;

const aboard = (role = 0) => {
  const room = new Room({ mode: 'assault', bots: 0 }, BEACHHEAD);
  const c = peer();
  room.connect(c);
  room.receive(c, JSON.stringify({ t: 'join', name: 'red', role }));
  room.tick();
  const p = room['peers'].get(c)!.state;
  const a = room.ctf.assault!;
  let seq = 0;
  const step = (keys = 0, yaw = ASHORE) => {
    room.receive(c, encodeInput({ seq: seq++, keys, yaw, pitch: 0 }));
    room.tick();
  };
  /** Where he is on the barge: aft of its bow, to its right, over its deck. */
  const on = () => ({
    back: lane.to[0] + bargeOff(lane, a.t - LEAD_TICKS)[0] - p.x,
    across: p.z - lane.to[2],
    up: p.y - lane.to[1],
  });
  const until = (t: number, keys = 0, yaw = ASHORE, each = () => {}) => {
    while (a.t < t) {
      step(keys, yaw);
      each();
    }
  };
  return { room, p, a, step, on, until };
};

describe('a barge running in', () => {
  it.each([0, 1, 2, 3])('is walked between its sides, its ramp and its stern (role %i)', role => {
    const { on, until, a, p } = aboard(role);
    for (const [yaw, side] of [
      [ASHORE, () => on().back],
      [LEFT, () => on().across + DECK.inner[1]],
      [SEAWARD, () => DECK.well - on().back],
      [RIGHT, () => DECK.inner[1] - on().across],
    ] as const) {
      until(a.t + 75, FORWARD | SPRINT, yaw, () => {
        expect(Math.abs(on().across)).toBeLessThan(DECK.inner[1]);
        expect(on().back).toBeGreaterThan(0);
        expect(on().up).toBeGreaterThanOrEqual(0);
        expect(p.mode).not.toBe(MODE.SWIM);
      });
      // Up against it, a body's radius short.
      expect(side()).toBeLessThan(yaw === ASHORE ? 0.8 : 0.45);
    }
  });

  it('is jumped and crouched on: he lands where he stood', () => {
    const { p, on, step, until, a } = aboard();
    until(20);
    const was = on();
    let top = 0;
    step(JUMP);
    until(a.t + 60, 0, ASHORE, () => (top = Math.max(top, on().up)));
    expect(top).toBeGreaterThan(1);
    expect(on().back).toBeCloseTo(was.back, 3);
    expect(on().across).toBeCloseTo(was.across, 3);
    expect(on().up).toBeCloseTo(0, 5);
    until(a.t + 10, CROUCH);
    expect(p.mode).toBe(MODE.CROUCH);
  });

  it('lets him over the side into the sea, and goes on without him', () => {
    const { p, a, step, until, on, room } = aboard();
    until(60, FORWARD, LEFT);
    step(FORWARD | JUMP, LEFT);
    until(a.t + 14, FORWARD, LEFT);
    step(FORWARD | JUMP | DASH, LEFT);
    until(GROUNDED - 60, FORWARD, LEFT);
    expect(p.mode).toBe(MODE.SWIM);
    expect(on().back).toBeGreaterThan(DECK.stern);
    expect(room.ctf.assault!.aboard.size).toBe(0);
  });
});

describe('a barge aground', () => {
  it('holds who stands on it: no fall through the deck', () => {
    const { until, on, p } = aboard();
    until(GROUNDED + 115, 0, ASHORE, () => {
      expect(on().up).toBeCloseTo(0, 5);
      expect(p.mode).toBe(MODE.GROUND);
    });
  });

  it('is walked off by its ramp, with no drop, onto the sand', () => {
    const { until, p, a } = aboard();
    until(GROUNDED);
    let y = p.y;
    let drop = 0;
    until(a.t + 100, FORWARD, ASHORE, () => {
      drop = Math.max(drop, y - p.y);
      y = p.y;
      expect(p.mode).toBe(MODE.GROUND);
    });
    expect(p.x).toBeGreaterThan(lane.to[0] + 2);
    expect(p.y).toBeCloseTo(floorAt(world, p.x, p.z, p.y + 0.1), 2);
    // Down the ramp's slope, then off its lip, 20 cm over the sand as drawn: under half a step's height.
    expect(drop).toBeLessThan(0.25);
  });

  it('waits for him, its ramp down, and goes a moment after he has got off', () => {
    const { until, p, a, on } = aboard();
    let left = 0;
    until(GROUNDED + 600);
    expect(a.lanes[0]).toEqual({ start: LEAD_TICKS, off: 0, was: 0 });
    expect(on().up).toBeCloseTo(0, 5);
    // The other lanes sent none: nobody waits for one.
    expect(a.lanes.slice(1).map(l => l.start)).toEqual([IDLE, IDLE]);
    until(a.t + 400, FORWARD | SPRINT, ASHORE, () => (a.lanes[0].off ? (left ||= a.t) : 0));
    expect(p.x).toBeGreaterThan(lane.to[0] + 2);
    // LINGER after he left, the next wave's barge not on this lane before.
    expect(a.lanes[0].was || a.lanes[0].off).toBeGreaterThanOrEqual(left + LINGER * 60);
    expect(a.lanes[0].was || a.lanes[0].off).toBeLessThan(left + LINGER * 60 + 6);
  });

  it('sets down on the sand who has not got off in STAY seconds, and never takes him to sea', () => {
    for (const back of [0, GROUNDED]) {
      const { until, p, a } = aboard();
      until(back, FORWARD, SEAWARD);
      until(GROUNDED + STAY * 60 - 1);
      expect(p.y).toBeCloseTo(lane.to[1], 5);
      until(a.t + 40);
      expect(p.x).toBeGreaterThan(lane.to[0] + 1);
      expect(p.mode).toBe(MODE.GROUND);
      expect(p.y).toBeCloseTo(floorAt(world, p.x, p.z, p.y + 0.1), 2);
      until(GROUNDED + (STAY + LINGER) * 60 + 10);
      expect(runOf(a.lanes[0], a.t)).toBeUndefined();
    }
  });

  it('sets down who climbed back in as it goes', () => {
    const { until, p, a, room } = aboard();
    until(GROUNDED + 100, FORWARD | SPRINT);
    const off = a.lanes[0].off;
    expect(off).toBeGreaterThan(a.t);
    Object.assign(p, { x: lane.to[0] - 4, y: lane.to[1], z: lane.to[2], vx: 0, vz: 0 });
    until(off - 1);
    expect(p.y).toBeCloseTo(lane.to[1], 5);
    ticks(room, 1);
    expect(p.x).toBeGreaterThan(lane.to[0] + 1);
  });

  it('boards the dead on the lanes that are free, or on the first freed when none is', () => {
    const room = new Room({ mode: 'assault', bots: 0 }, BEACHHEAD);
    const cs = Array.from({ length: 6 }, (_, k) => join(room, `p${k}`));
    room.tick();
    const a = room.ctf.assault!;
    const all = cs.map(c => room['peers'].get(c)!);
    const reds = all.filter(p => p.info.team === 0);
    // One of three stays on each barge he is put on.
    a.lanes = [0, 1, 2].map(() => ({ start: LEAD_TICKS, off: 0, was: 0 }));
    reds.forEach((p, k) => {
      a.aboard.set(p.info.id, [k, 0]);
      p.state.z = BEACHHEAD.assault!.barges[k].to[2] - 0.8;
    });
    ticks(room, GROUNDED + 10 - a.t);
    room.harm(reds[2], 100);
    ticks(room, 2 * WAVE_TICKS - a.t);
    // Lanes 0 and 1 are held: he comes on lane 2.
    expect(a.lanes.map(l => l.start)).toEqual([LEAD_TICKS, LEAD_TICKS, 2 * WAVE_TICKS]);
    expect(a.aboard.get(reds[2].info.id)?.[0]).toBe(2);
    ticks(room, RUN_TICKS + 10);
    // All three held as a wave is due.
    room.harm(reds[0], 100);
    a.crews[0].add(reds[1].info.id);
    reds[1].state.z = BEACHHEAD.assault!.barges[0].to[2] - 0.8;
    a.crews[1].clear();
    ticks(room, 1);
    expect(a.lanes[1].off).toBeGreaterThan(0);
    a.crews[1].add(reds[1].info.id);
    ticks(room, 3 * WAVE_TICKS - a.t);
    expect(reds[0].state.down).toBe(0);
    expect(a.aboard.get(reds[0].info.id)?.[0]).toBe(1);
  });

  it('comes only for someone to bring ashore, as many as they fill, each lane in turn', () => {
    const room = new Room({ mode: 'assault', bots: 0 }, BEACHHEAD);
    const red = join(room, 'red');
    room.tick();
    const a = room.ctf.assault!;
    // One attacker at the round's start: one barge.
    expect(a.lanes.map(l => l.start)).toEqual([LEAD_TICKS, IDLE, IDLE]);
    ticks(room, GROUNDED + 1 - a.t);
    a.aboard.clear();
    const p = room['peers'].get(red)!;
    p.state.x = lane.to[0] + 20;
    ticks(room, 3 * WAVE_TICKS + 5 - a.t);
    // Three waves with nobody down: none sets out, and the first has gone.
    expect(a.lanes.map(l => l.start)).toEqual([LEAD_TICKS, IDLE, IDLE]);
    expect(a.lanes[0].off).toBeGreaterThan(0);
    room.harm(p, 100);
    ticks(room, 4 * WAVE_TICKS - a.t);
    expect(a.lanes.map(l => l.start)).toEqual([LEAD_TICKS, 4 * WAVE_TICKS, IDLE]);
    expect(p.state.down).toBe(0);
  });

  it('owes a wave no lane could send to the first one freed', () => {
    const room = new Room({ mode: 'assault', bots: 0 }, BEACHHEAD);
    const red = join(room, 'red');
    room.tick();
    const a = room.ctf.assault!;
    a.lanes = [
      { start: 0, off: WAVE_TICKS + 60, was: 0 },
      { start: 0, off: WAVE_TICKS + 120, was: 0 },
      { start: 0, off: WAVE_TICKS + 120, was: 0 },
    ];
    room.harm(room['peers'].get(red)!, 100);
    ticks(room, WAVE_TICKS + 200 - a.t);
    expect(a.lanes.map(l => l.start)).toEqual([WAVE_TICKS + 60, 0, 0]);
  });
});

describe("the landing's bots", () => {
  it('are all ashore in 3.4 s, wave after wave, past a player who stays on his slot', () => {
    const room = new Room({ mode: 'assault', bots: 18 }, BEACHHEAD);
    join(room, 'me');
    room.tick();
    const a = room.ctf.assault!;
    // The round's first barges, then two waves of the attackers' bots downed to come back by barge.
    for (const start of [LEAD_TICKS, 2 * WAVE_TICKS, 3 * WAVE_TICKS]) {
      if (start !== LEAD_TICKS) {
        ticks(room, start - 1 - a.t);
        const reds = room.players().filter(p => p.bot && p.info.team === a.attack);
        reds.forEach(p => room.harm(p, 100));
      }
      ticks(room, start + RUN_TICKS - 1 - a.t);
      const riders = new Set(a.aboard.keys());
      expect(riders.size).toBeGreaterThan(4);
      ticks(room, OFF_TICKS);
      const left = room
        .players()
        .filter(p => p.bot && riders.has(p.info.id) && !p.state.down && p.state.x < lane.to[0]);
      expect(left.map(p => [p.info.id, p.state.x, p.state.y, p.state.z])).toEqual([]);
    }
  });
});
