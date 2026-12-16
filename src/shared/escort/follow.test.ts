// The escort keeps up with its owner (bot/follow.ts): an officer run across Tranquility's survival
// variant, in a conquest (ranked) match, by a bot's pilot, stopping now and then as a player who fights, and his escort within reach
// of him most of the way.
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { Bot } from '../bot';
import { encodeInput } from '../protocol/input';
import { ESCORT_RANK } from '../rank/data';
import { Room } from '../room';
import { XENOS } from '../survival';
import { peer } from '../../../test/room';
import { LEASH, SETTLE } from './data';

/** Seconds of the run, in rounds of RUN seconds on the way and STOP seconds standing. */
const SECONDS = 40;
const RUN = 5;
const STOP = 3;
/**
 * The share of the ticks the escort spends within REACH of him (0.80 measured, 2026-12-16): it
 * trails by 5 to 7 m at a run and falls back where a leap's run-up takes it back (bot/follow.ts).
 */
const SHARE = 0.75;
const REACH = 10;

describe('the escort on the way', () => {
  it('keeps within 10 m of an officer who runs across the map most of the time, and catches up while he stands', () => {
    const room = new Room({
      mode: 'survival',
      map: 'tranquility',
      bots: 0,
      botSkill: 4,
      ranked: true,
    });
    const c = peer();
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name: 'major', rank: ESCORT_RANK }));
    const owner = room['peers'].get(c)!;
    const escort = room.players().find(p => p.escort === owner.info.id)!;
    // The owner runs as a bot would, to the far base: the escort's way is any bot's.
    const pilot = new Bot(owner.info.id, 7, 0);
    const round = (RUN + STOP) * TICK_HZ;
    const gap = () => Math.hypot(owner.state.x - escort.state.x, owner.state.z - escort.state.z);
    let [near, far, run, seq] = [0, 0, 0, 0];
    const caught: number[] = [];
    let [lx, lz] = [owner.state.x, owner.state.z];
    for (let t = 0; t < SECONDS * TICK_HZ; t++) {
      // No wave gets in the way: the xenomorphs are put down as they come.
      room
        .players()
        .filter(p => p.info.team === XENOS && !p.state.down)
        .forEach(p => room.harm(p, Infinity));
      const others = room
        .players()
        .filter(p => p !== owner)
        .map(p => ({ id: p.info.id, team: p.info.team, state: p.state }));
      const i = pilot.think({
        me: { id: owner.info.id, team: owner.info.team, state: owner.state },
        others,
        flags: room.ctf.flags,
        world: room.world,
        kit: room.kit(owner),
      });
      const stop = t % round >= RUN * TICK_HZ;
      room.receive(c, encodeInput({ ...i, keys: stop ? 0 : i.keys, seq: seq++ & 0xffff }));
      room.tick();
      run += Math.hypot(owner.state.x - lx, owner.state.z - lz);
      [lx, lz] = [owner.state.x, owner.state.z];
      near += gap() <= REACH ? 1 : 0;
      far += gap() > LEASH ? 1 : 0;
      if ((t + 1) % round === 0) {
        caught.push(gap());
      }
    }
    const ticks = SECONDS * TICK_HZ;
    expect(room.players()).toContain(escort);
    // The owner did run, a fair way across the map.
    expect(run).toBeGreaterThan(150);
    expect(near / ticks).toBeGreaterThan(SHARE);
    expect(far / ticks).toBeLessThan(0.15);
    // At the end of each stop, it stands beside him.
    expect(Math.max(...caught)).toBeLessThan(SETTLE + 3);
  });
});
