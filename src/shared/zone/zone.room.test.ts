// King of the hill through the room (zone/): its default limits, the mode in the roster, the holder
// and the seconds in the snapshot, the downed left out, and the end of the match. ROOFTOPS, passed
// explicitly.
import { describe, expect, it } from 'vitest';
import { SNAP_EVERY, TICK_HZ } from '../constants/core';
import { ROOFTOPS } from '../map';
import { STILL } from '../physics';
import { Room } from '../room';
import type { PlayerState, Rules } from '../types';
import { ARENA, join, roster, snap, ticks } from '../../../test/room';
import type { Peer } from '../../../test/room';
import { HOLD, ZONE_SCORE, ZONE_TIME } from './data';
import { zoneOf } from './place';

const setup = (def = ROOFTOPS) => {
  const room = new Room({ mode: 'zone' }, def);
  const [red, blue] = [join(room, 'r'), join(room, 'b')];
  const state = (c: Peer): PlayerState => room['peers'].get(c)!.state;
  const [x, y, z] = zoneOf(room.world);
  /** Puts the peer's player in the zone, or `dx` metres east of its middle. */
  const put = (c: Peer, dx = 0) =>
    Object.assign(state(c), STILL, { x: x + dx, y, z, vy: 0, ground: true });
  // Both start far from the zone: on their spawns.
  return { room, red, blue, state, put };
};

describe('Room: king of the hill', () => {
  it('plays to 90 seconds held in 5 minutes, and says its mode in the roster', () => {
    const { room, red } = setup();
    expect(room.rules).toMatchObject({ scoreLimit: ZONE_SCORE, timeLimit: ZONE_TIME });
    expect(roster(red).mode).toBe('zone');
    expect(new Room({ mode: 'zone', scoreLimit: 30 }, ROOFTOPS).rules.scoreLimit).toBe(30);
  });

  it('sends the holder and each team’s seconds held in the snapshot', () => {
    const { room, red, blue, put } = setup();
    ticks(room, SNAP_EVERY);
    expect(snap(red)).toMatchObject({ zone: HOLD.EMPTY, score: [0, 0] });
    put(red);
    ticks(room, 2 * TICK_HZ);
    expect(snap(blue)).toMatchObject({ zone: HOLD.RED, score: [2, 0] });
    put(blue, 2);
    ticks(room, TICK_HZ);
    expect(snap(blue)).toMatchObject({ zone: HOLD.CONTESTED, score: [2, 0] });
  });

  it('leaves a downed player out of the zone', () => {
    const { room, red, blue, state, put } = setup();
    put(red);
    put(blue, 2);
    state(blue).down = 1;
    ticks(room, SNAP_EVERY);
    expect(snap(red).zone).toBe(HOLD.RED);
  });

  it('ends the match once a team has held it 90 seconds', () => {
    const { room, red, put } = setup();
    for (let k = 0; k < ZONE_SCORE; k++) {
      put(red);
      ticks(room, TICK_HZ);
    }
    const end = red.texts.find(m => m.t === 'end');
    expect(end).toMatchObject({ t: 'end', score: [ZONE_SCORE, 0] });
    expect(snap(red).over).toBe(true);
  });

  it('tells the score limit in the roster: the mode default, or the rules (a conquest)', () => {
    const limits = (rules: Partial<Rules>) => {
      const c = join(new Room(rules, ROOFTOPS));
      return roster(c).scoreLimit;
    };
    expect(limits({ mode: 'zone' })).toBe(ZONE_SCORE);
    expect(limits({ mode: 'zone', scoreLimit: 60 })).toBe(60);
    expect(limits({ scoreLimit: 2 })).toBe(2);
  });

  it('tells the foot of the zone in the roster, to the centimetre, on a hand-made and a generated map', () => {
    const cm = (v: number) => Math.round(v * 100) / 100;
    const generated = [
      new Room({ mode: 'zone', map: 'highline' }),
      new Room({ mode: 'zone', map: 'seraphfall', seed: 39595 }),
    ];
    for (const room of [new Room({ mode: 'zone' }, ROOFTOPS), ...generated]) {
      expect(roster(join(room)).zone).toEqual(zoneOf(room.world).map(cm));
    }
    expect(roster(join(new Room({}, ARENA)))).not.toHaveProperty('zone');
  });

  it('has no zone outside its mode', () => {
    const room = new Room({}, ARENA);
    const c = join(room);
    ticks(room, SNAP_EVERY);
    expect(snap(c)).not.toHaveProperty('zone');
    expect(roster(c)).not.toHaveProperty('mode');
  });
});
