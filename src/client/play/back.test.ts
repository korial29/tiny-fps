// The count shown to a player down in the landing (back.ts), against the tick the room itself brings
// him back: it falls by a tick a tick to 0, for an attacker with lanes free, held, short of slots
// and at the round's end, and for a defender's both rests (the user, 2026-12-22: "stuck at 2 s").
import { describe, expect, it } from 'vitest';
import { LEAD_TICKS, RUN_TICKS, WAVE_TICKS, roundTicks } from '../../shared/assault';
import { DEFEND_DOWN, DEFEND_LATE } from '../../shared/assault/data';
import { TICK_HZ } from '../../shared/constants/core';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { BEACHHEAD } from '../../../test/assault';
import { join } from '../../../test/room';
import { player, setup as fight } from '../combat/testing';
import { createBack } from './back';

/** The round's tick the first barges ground at: LEAD further out than a wave's run. */
const GROUNDED = LEAD_TICKS + RUN_TICKS;

/** `n` players, red (attacking) and blue in turn, after the round's first tick, no shell falling. */
const setup = (n = 2) => {
  const room = new Room({ mode: 'assault', bots: 0, maxPlayers: 32 }, BEACHHEAD);
  const conns = Array.from({ length: n }, (_, k) => join(room, `p${k}`));
  const all = conns.map(c => room['peers'].get(c)!);
  room.tick();
  const a = room.ctf.assault!;
  const team = (id: number) => all.find(p => p.info.id === id)?.info.team;
  let seq = 0;
  /** A host tick, every player's input with it. */
  const tick = () => {
    [a.shots, a.last] = [1, Infinity];
    conns.forEach(c => room.receive(c, encodeInput({ seq, keys: 0, yaw: 0, pitch: 0 })));
    seq++;
    room.tick();
  };
  const go = (k: number) => {
    for (let i = 0; i < k; i++) {
      tick();
    }
  };
  const reds = all.filter(p => p.info.team === a.attack);
  const blues = all.filter(p => p.info.team !== a.attack);
  /** Off his barge, on the ground far from every lane and zone. */
  const ashore = (ps = reds) => ps.forEach(p => Object.assign(p.state, { x: 0, y: 1, z: 0 }));
  /** One more player, a tick later. */
  const add = () => {
    conns.push(join(room, 'late'));
    all.push(room['peers'].get(conns.at(-1)!)!);
    tick();
    return all.at(-1)!;
  };
  const backs = new Map(all.map(p => [p, createBack(BEACHHEAD.assault)]));
  /** What `p`'s client counts at the last snapshot he got, in seconds, and that snapshot's tick. */
  const shown = (p: (typeof all)[number]) => {
    const s = decodeSnapshot(conns[all.indexOf(p)].bins.at(-1)!)!;
    const me = s.players.find(q => q.id === p.info.id)!;
    if (!backs.has(p)) {
      backs.set(p, createBack(BEACHHEAD.assault));
    }
    return { s: backs.get(p)!.left(s, p.info.id, !!me.down, team), t: s.assault!.t };
  };
  /** The counts shown to `p` from here to his return, and the round's tick he is back at. */
  const watch = (p: (typeof all)[number]) => {
    const seen: { s: number; t: number }[] = [];
    for (let k = 0; k < 3000 && p.state.down; k++) {
      tick();
      const v = shown(p);
      if (v.s !== undefined) {
        seen.push({ s: v.s, t: v.t });
      }
    }
    expect(p.state.down).toBe(0);
    return { seen, at: a.t };
  };
  return { room, a, reds, blues, tick, go, ashore, add, shown, watch };
};

/** Every count shown is the time truly left, to `off` ticks. */
const right = (seen: { s: number; t: number }[], at: number, off = 0) => {
  expect(seen.length).toBeGreaterThan(20);
  const worst = Math.max(...seen.map(({ s, t }) => Math.abs(s * TICK_HZ - (at - t))));
  expect(worst).toBeLessThanOrEqual(off + 1e-6);
};

describe('the count of an attacker down', () => {
  it('runs from his fall to the next wave, which he boards', () => {
    const { room, reds, go, ashore, watch } = setup();
    go(GROUNDED + 10);
    ashore();
    go(20);
    room.harm(reds[0], 100);
    const { seen, at } = watch(reds[0]);
    expect(at).toBe(2 * WAVE_TICKS);
    right(seen, at);
    // Not the 2 s the host holds his own count at.
    expect(seen[0].s).toBeGreaterThan(3);
  });

  it.each([
    ['at sea before the run', 100, WAVE_TICKS],
    ['just before the run', LEAD_TICKS - 30, WAVE_TICKS],
    ['on the run, a wave gone by', WAVE_TICKS + 30, 2 * WAVE_TICKS],
  ])('is right for one shot on his barge %s, the two others never sent', (_, t, back) => {
    const { a, room, reds, go, watch } = setup();
    go(t);
    expect(a.t).toBeLessThan(GROUNDED);
    room.harm(reds[0], 100);
    const { seen, at } = watch(reds[0]);
    expect(at).toBe(back);
    right(seen, at);
  });

  it('is not known while every barge is held, then runs to the tick the first is freed', () => {
    const { a, room, reds, go, ashore, tick, watch, shown } = setup(26);
    const [me] = reds;
    go(GROUNDED + 30);
    // One rider stays in each barge; the others are off.
    const stay = a.lanes.map((_, k) => reds.find(p => a.crews[k].has(p.info.id) && p !== me)!);
    ashore(reds.filter(p => !stay.includes(p)));
    room.harm(me, 100);
    tick();
    while (a.t < 2 * WAVE_TICKS + 60) {
      tick();
      expect(shown(me).s).toBeNaN();
    }
    ashore([stay[1]]);
    go(2);
    const { seen, at } = watch(me);
    expect(at).toBeGreaterThan(2 * WAVE_TICKS + 60);
    expect(at).toBeLessThan(3 * WAVE_TICKS);
    right(seen, at);
  });

  it('counts the slots: the sixth of six dead has none in the one lane free', () => {
    const { a, room, reds, go, ashore, tick, watch, shown } = setup(24);
    go(GROUNDED + 30);
    const stay = [0, 1].map(k => reds.find(p => a.crews[k].has(p.info.id))!);
    const off = reds.filter(p => !stay.includes(p));
    ashore(off);
    go(5);
    const dead = off.slice(-6);
    dead.forEach(p => room.harm(p, 100));
    go(2);
    expect(shown(dead[5]).s).toBeNaN();
    const { seen, at } = watch(dead[0]);
    expect(at).toBe(2 * WAVE_TICKS);
    right(seen, at);
    tick();
    expect(dead[5].state.down).toBeGreaterThan(0);
  });

  it('ends with the round, the next one putting him on his feet', () => {
    const { a, room, reds, go, ashore, watch, shown } = setup();
    go(GROUNDED + 10);
    ashore();
    go(200);
    const end = roundTicks();
    a.t = end - 100;
    a.lanes.forEach(l => Object.assign(l, { start: end - 600, off: end - 36, was: 0 }));
    room.harm(reds[0], 100);
    const { seen } = watch(reds[0]);
    expect([a.round, a.t]).toEqual([2, 0]);
    right(seen, end);
    go(2);
    expect(shown(reds[0]).s).toBeUndefined();
  });

  it('is right for one fallen into the void, and for one who comes in once the barges are aground', () => {
    const { a, reds, go, ashore, add, watch } = setup();
    go(GROUNDED + 10);
    ashore();
    const late = add();
    expect([late.info.team, late.state.down > 0]).toEqual([a.attack, true]);
    Object.assign(reds[0].state, { y: -100 });
    go(2);
    expect(reds[0].state.down).toBeGreaterThan(0);
    const { seen, at } = watch(late);
    expect(at).toBe(2 * WAVE_TICKS);
    right(seen, at);
    expect(reds[0].state.down).toBe(0);
  });
});

describe('the count of a defender down', () => {
  it.each([
    ['DEFEND_DOWN with the summit locked', false, DEFEND_DOWN],
    ['DEFEND_LATE once it is not', true, DEFEND_LATE],
  ])('is %s', (_, fallen, secs) => {
    const { a, room, blues, go, watch } = setup();
    go(20);
    a.fallen[0] = fallen;
    const { t } = a;
    room.harm(blues[0], 100);
    const { seen, at } = watch(blues[0]);
    expect(Math.abs(at - t - secs * TICK_HZ)).toBeLessThanOrEqual(1);
    right(seen, at, 2);
  });

  it('stays the rest he fell with when the summit unlocks as he lies', () => {
    const { a, room, blues, tick, watch, shown } = setup();
    tick();
    room.harm(blues[0], 100);
    tick();
    tick();
    shown(blues[0]);
    a.fallen[0] = true;
    const { seen, at } = watch(blues[0]);
    expect(at).toBeLessThan((DEFEND_DOWN + 1) * TICK_HZ);
    right(seen, at, 2);
  });

  it('says that the match ends first, in the last round', () => {
    const { a, room, blues, go, shown } = setup();
    go(20);
    a.round = 2;
    a.t = roundTicks() - 100;
    room.harm(blues[0], 100);
    go(2);
    expect(shown(blues[0]).s).toBe(Infinity);
  });
});

describe('the veil', () => {
  it('shows the landing’s count, not the 2 s the host holds, or why there is none', () => {
    const { combat, hud } = fight();
    const down = player({ down: 120, hp: 0 });
    const last = (back?: number) => {
      combat.frame(undefined, down, [], 0, 1 / 60, 1000, back);
      return hud.down.mock.lastCall!.slice(1);
    };
    expect(last(7.5)).toEqual([7.5]);
    expect(last(NaN)).toEqual([NaN, 'DOWN\nWaiting for a barge']);
    expect(last(Infinity)).toEqual([Infinity, 'DOWN\nOut to the end']);
    // No landing: his own count.
    expect(last()).toEqual([2]);
  });
});
