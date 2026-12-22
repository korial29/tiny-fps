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
import { RUN_TICKS, WAVE_TICKS, bargeOff } from '.';
import { OFF_TICKS } from './barge';
import { DECK } from './hull';

const lane = BEACHHEAD.assault!.barges[0];
const world = build(BEACHHEAD);
/** The looks up the beach, out to sea and along the shore, to the left and the right of the way in. */
const [ASHORE, SEAWARD, LEFT, RIGHT] = [-Math.PI / 2, Math.PI / 2, 0, Math.PI];
const { FORWARD, SPRINT, JUMP, DASH, CROUCH } = KEY;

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
    back: lane.to[0] + bargeOff(lane, a.t)[0] - p.x,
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
    until(RUN_TICKS - 60, FORWARD, LEFT);
    expect(p.mode).toBe(MODE.SWIM);
    expect(on().back).toBeGreaterThan(DECK.stern);
    expect(room.ctf.assault!.aboard.size).toBe(0);
  });
});

describe('a barge aground', () => {
  it('holds who stands on it until it empties itself: no fall through the deck', () => {
    const { until, on, p } = aboard();
    until(RUN_TICKS + 115, 0, ASHORE, () => {
      expect(on().up).toBeCloseTo(0, 5);
      expect(p.mode).toBe(MODE.GROUND);
    });
  });

  it('is walked off by its ramp, with no drop, onto the sand', () => {
    const { until, p, a } = aboard();
    until(RUN_TICKS);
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

  it.each([
    ['on his slot', 0, 0],
    ['at the back of the well', RUN_TICKS, SEAWARD],
  ])('puts ashore who stays aboard before it backs off, %s', (_, back, yaw) => {
    const { until, p } = aboard();
    until(back, FORWARD, yaw);
    until(RUN_TICKS + OFF_TICKS + 30);
    expect(p.x).toBeGreaterThan(lane.to[0] + 1);
    expect(p.mode).toBe(MODE.GROUND);
    expect(p.y).toBeCloseTo(floorAt(world, p.x, p.z, p.y + 0.1), 2);
    expect(Math.hypot(p.vx, p.vz)).toBeLessThan(0.1);
  });

  it('sets down on the sand one caught behind the helm, and never takes him to sea', () => {
    const { until, p } = aboard();
    until(RUN_TICKS);
    Object.assign(p, { x: lane.to[0] - 11, y: lane.to[1] + DECK.raised, z: lane.to[2] - 0.25 });
    until(RUN_TICKS + OFF_TICKS + 5);
    expect(p.x).toBeGreaterThan(lane.to[0] + 1);
    expect(p.y).toBeCloseTo(floorAt(world, p.x, p.z, p.y + 0.1), 2);
  });
});

describe("the landing's bots", () => {
  it('are all ashore before the barges back off, wave after wave', () => {
    const room = new Room({ mode: 'assault', bots: 18 }, BEACHHEAD);
    join(room, 'me');
    room.tick();
    const a = room.ctf.assault!;
    for (let wave = 0; wave < 3; wave++) {
      ticks(room, wave * WAVE_TICKS + RUN_TICKS - 1 - a.t);
      const riders = new Set(a.aboard.keys());
      ticks(room, OFF_TICKS);
      const left = room
        .players()
        .filter(p => p.bot && riders.has(p.info.id) && !p.state.down && p.state.x < lane.to[0]);
      expect(left.map(p => [p.info.id, p.state.x, p.state.y, p.state.z])).toEqual([]);
    }
  });
});
