import { describe, expect, it } from 'vitest';
import { END_SCREEN, TICK_HZ } from '../constants/core';
import { ROLE } from '../kit';
import { HIGHLINE, ROOFTOPS } from '../map';
import type { ServerText } from '../protocol/text';
import { Room } from '../room';
import type { Conn } from '../types';
import {
  HUMANS,
  LAIR_CLEAR,
  SURVIVAL_DOWN,
  WAVE_BREAK,
  WAVE_TIME,
  XENOS,
  waveBite,
  wavePace,
  waveSize,
  waveSkill,
} from '.';
import { lairsOf } from './lairs';
import { KIND } from './crawler/data';

const peer = () => {
  const texts: ServerText[] = [];
  const conn: Conn & { texts: ServerText[] } = {
    texts,
    send: data => typeof data === 'string' && texts.push(JSON.parse(data)),
  };
  return conn;
};

/** A survival room on ROOFTOPS with `n` humans in it and no allied bot (`bots: 0`). */
const survival = (n = 1, botSkill = 2, def = ROOFTOPS, waves?: number) => {
  const r = new Room({ mode: 'survival', bots: 0, botSkill, ...(waves ? { waves } : {}) }, def);
  const peers = Array.from({ length: n }, (_, k) => {
    const c = peer();
    r.connect(c);
    r.receive(c, JSON.stringify({ t: 'join', name: `p${k}` }));
    return c;
  });
  return { r, peers };
};

const xenos = (r: Room) => r.players().filter(p => p.info.team === XENOS);
const humans = (r: Room) => r.players().filter(p => p.info.team === HUMANS);
/** `ticks` of the room; with `spare`, no human ever stays down. */
const run = (r: Room, ticks: number, spare = false) => {
  for (let k = 0; k < ticks; k++) {
    if (spare) {
      humans(r).forEach(p => Object.assign(p.state, { down: 0, hp: 8 }));
    }
    r.tick();
  }
};
/** Puts every xenomorph down, as a kill would. */
const slay = (r: Room) => xenos(r).forEach(p => r.harm(p, Infinity));

describe('survival: the wave numbers', () => {
  it('grows each wave by one xenomorph a human, within the room', () => {
    expect([1, 2, 3].map(n => waveSize(n, 1, 16))).toEqual([2, 3, 4]);
    expect([1, 2, 3].map(n => waveSize(n, 4, 16))).toEqual([8, 12, 12]);
    expect(waveSize(1, 16, 16)).toBe(0);
  });

  it('sharpens, speeds up and hardens the xenomorphs each wave', () => {
    expect([1, 2, 9].map(n => waveSkill(n, 2))).toEqual([2, 3, 7]);
    expect(wavePace(1)).toBe(1);
    expect(wavePace(3)).toBeCloseTo(1.1);
    expect([1, 2, 3, 5].map(n => waveBite(n, 2))).toEqual([2, 2, 3, 4]);
    expect(waveBite(4, Infinity)).toBe(Infinity);
  });
});

describe('survival: the waves', () => {
  it('starts with no xenomorph, then brings the first wave after the break', () => {
    const { r, peers } = survival();
    expect(xenos(r)).toHaveLength(0);
    run(r, WAVE_BREAK * TICK_HZ);
    expect(r.wave).toBe(1);
    expect(xenos(r)).toHaveLength(2);
    expect(xenos(r).every(p => p.bot && p.info.role === ROLE.XENO)).toBe(true);
    const last = peers[0].texts.filter(m => m.t === 'roster').pop();
    expect(last).toMatchObject({ mode: 'survival', wave: 1 });
  });

  it('brings the xenomorphs in at a lair far from the humans, not at the blue base', () => {
    const { r } = survival(1, 2, HIGHLINE);
    expect(lairsOf(r.world).length).toBeGreaterThan(100);
    run(r, WAVE_BREAK * TICK_HZ);
    const [me] = humans(r);
    const [bx, , bz] = HIGHLINE.teams[XENOS].base;
    expect(xenos(r)).toHaveLength(2);
    for (const p of xenos(r)) {
      expect(Math.hypot(p.state.x - bx, p.state.z - bz)).toBeGreaterThanOrEqual(20);
      expect(Math.hypot(p.state.x - me.state.x, p.state.z - me.state.z)).toBeGreaterThanOrEqual(
        LAIR_CLEAR,
      );
    }
  });

  it('keeps a fallen xenomorph down until the next wave, which is larger and sharper', () => {
    const { r } = survival();
    run(r, WAVE_BREAK * TICK_HZ);
    const [first] = xenos(r);
    r.harm(first, Infinity);
    run(r, 4 * TICK_HZ);
    expect(first.state.down).toBeGreaterThan(0);
    slay(r);
    run(r, WAVE_BREAK * TICK_HZ + 1);
    expect(r.wave).toBe(2);
    expect(xenos(r)).toHaveLength(3);
    expect(xenos(r).every(p => !p.state.down)).toBe(true);
    // Faster, and harder hitting; one of the three is a crawler (crawler/), of its own speed.
    const plain = xenos(r).find(p => p.info.kind !== KIND.CRAWLER)!;
    expect(r.kit(plain).run).toBeCloseTo(r.kit(humans(r)[0]).run * 1.25 * wavePace(2));
  });

  it('brings the next wave after WAVE_TIME even with xenomorphs left', () => {
    const { r } = survival();
    run(r, WAVE_BREAK * TICK_HZ);
    run(r, (WAVE_TIME + WAVE_BREAK) * TICK_HZ, true);
    expect(r.wave).toBeGreaterThanOrEqual(2);
  });

  it('holds a human down SURVIVAL_DOWN seconds', () => {
    const { r } = survival(2);
    const [a] = humans(r);
    r.harm(a, Infinity);
    let ticks = 0;
    while (a.state.down && ticks < 20 * TICK_HZ) {
      r.tick();
      // His own count runs on his inputs: one a tick.
      a.state.down = Math.max(0, a.state.down - 1);
      ticks++;
    }
    expect(Math.abs(ticks - SURVIVAL_DOWN * TICK_HZ)).toBeLessThanOrEqual(2);
  });

  it('ends the match, lost, when every human is down at once', () => {
    const { r, peers } = survival(2);
    run(r, WAVE_BREAK * TICK_HZ);
    humans(r).forEach(p => r.harm(p, Infinity));
    run(r, 2);
    expect(r.ctf.over).toBe(true);
    const end = peers[0].texts.find(m => m.t === 'end');
    expect(end).toMatchObject({ t: 'end', wave: 1, lost: true });
  });

  it('wins when the clock runs out', () => {
    const { r, peers } = survival();
    run(r, r.rules.timeLimit * TICK_HZ + 1, true);
    const end = peers[0].texts.find(m => m.t === 'end');
    expect(end).toMatchObject({ t: 'end', lost: false });
  });

  it('ends the match, won, once Rules.waves waves are over (the campaign)', () => {
    const { r, peers } = survival(1, 2, ROOFTOPS, 2);
    run(r, WAVE_BREAK * TICK_HZ);
    expect(r.wave).toBe(1);
    slay(r);
    run(r, 2, true);
    expect(r.ctf.over).toBe(false);
    run(r, WAVE_BREAK * TICK_HZ, true);
    expect(r.wave).toBe(2);
    slay(r);
    run(r, 2, true);
    expect(r.ctf.over).toBe(true);
    expect(peers[0].texts.find(m => m.t === 'end')).toMatchObject({
      t: 'end',
      wave: 2,
      lost: false,
    });
    // The next match starts from the first wave, not over at once.
    run(r, END_SCREEN * TICK_HZ + 1, true);
    expect(r.ctf.over).toBe(false);
    expect(r.ctf.survived).toBe(false);
  });
});
