import { describe, expect, it } from 'vitest';
import { MSG_INPUT, MSG_SNAPSHOT, MSG_TACTICS } from './constants';
import { ALL } from '../tactics/match';
import { decodeTactics, encodeTactics, parseTacticsText, TACTICS_MAX_BYTES } from './tactics';
import type { TacticsFrame } from './tactics';

const frame: TacticsFrame = {
  points: [
    { owner: 0, bar: 1 },
    { owner: -1, bar: 0 },
    { owner: 1, bar: -1 },
  ],
  squads: [
    { order: 'move', aggressive: true, formation: 2, at: [-12.5, 3, 40.0625] },
    { order: 'attack', aggressive: false, formation: 3, at: [100, 0, -100] },
    { order: 'hold', aggressive: false, formation: 0 },
    { order: 'follow', aggressive: true, formation: 1 },
  ],
  bank: 123.6,
  seen: [0, 5, 15],
};

describe('the tactics frame', () => {
  it('has an id of its own', () => {
    expect(new Set([MSG_INPUT, MSG_SNAPSHOT, MSG_TACTICS]).size).toBe(3);
  });

  it('round-trips every field, to the wire quantum', () => {
    const buf = encodeTactics(frame);
    expect(new DataView(buf).getUint8(0)).toBe(MSG_TACTICS);
    expect(decodeTactics(buf)).toEqual({ ...frame, bank: 124 });
  });

  it('keeps the bar to a 254th and the ends exact', () => {
    const f = decodeTactics(encodeTactics({ ...frame, points: [{ owner: 0, bar: 0.3333 }] }))!;
    expect(Math.abs(f.points[0].bar - 0.3333)).toBeLessThan(1 / 254);
  });

  it('takes 47 bytes for 3 points and 4 squads, and never more than the bound', () => {
    expect(encodeTactics(frame).byteLength).toBe(47);
    expect(TACTICS_MAX_BYTES).toBe(9 + 16 + 32);
    expect(TACTICS_MAX_BYTES).toBeLessThanOrEqual(64);
    const big = { ...frame, points: Array(20).fill(frame.points[0]) };
    expect(encodeTactics(big).byteLength).toBeLessThanOrEqual(TACTICS_MAX_BYTES);
  });

  it('clamps the bank and drops ids that are not a player', () => {
    const f = decodeTactics(encodeTactics({ ...frame, bank: 1e9, seen: [-1, ALL, 3] }))!;
    expect([f.bank, f.seen]).toEqual([65535, [3]]);
  });

  it('rejects a frame of another type, a wrong length or an unknown order', () => {
    const buf = encodeTactics(frame);
    expect(decodeTactics(buf.slice(0, 20))).toBeNull();
    expect(decodeTactics(new ArrayBuffer(3))).toBeNull();
    const other = buf.slice(0);
    new DataView(other).setUint8(0, MSG_SNAPSHOT);
    expect(decodeTactics(other)).toBeNull();
    const bad = buf.slice(0);
    new DataView(bad).setUint8(9 + 6, 99);
    expect(decodeTactics(bad)).toBeNull();
  });
});

describe('ids up to ALL', () => {
  it('fits the seen mask and a foe', () => {
    expect(ALL).toBeLessThanOrEqual(32);
    const f = decodeTactics(encodeTactics({ ...frame, seen: [0, ALL - 1] }))!;
    expect(f.seen).toEqual([0, ALL - 1]);
    const m = { t: 'order', squads: [0], kind: 'attack', foe: ALL - 1 };
    expect(parseTacticsText(JSON.stringify(m))).toEqual(m);
    expect(parseTacticsText(JSON.stringify({ ...m, foe: ALL }))).toBeNull();
  });
});

describe('the tactics text messages', () => {
  const p = (m: unknown) => parseTacticsText(JSON.stringify(m));

  it('round-trips each message', () => {
    const msgs = [
      { t: 'order', squads: [0, 2], kind: 'move', to: [1, 2, 3], arg: 1.5 },
      { t: 'order', squads: [1], kind: 'attack', foe: 7 },
      { t: 'order', squads: [3], kind: 'formation' },
      { t: 'buy', kind: 2, pad: true },
      { t: 'buy', kind: 0 },
      { t: 'drop', at: [10, 0, -20] },
      { t: 'ready', force: [0, 1, 1] },
      { t: 'possess', on: true },
    ];
    for (const m of msgs) {
      expect(p(m)).toEqual(m);
    }
  });

  it('accepts every order kind', () => {
    for (const kind of ['hold', 'stop', 'cover', 'formation', 'stance', 'buy']) {
      expect(p({ t: 'order', squads: [0], kind })).not.toBeNull();
    }
  });

  it('rejects the malformed and the out of range', () => {
    const bad: unknown[] = [
      null,
      3,
      { t: 'nope' },
      { t: 'order', squads: [], kind: 'hold' },
      { t: 'order', squads: [4], kind: 'hold' },
      { t: 'order', squads: [0, 0], kind: 'hold' },
      { t: 'order', squads: [0, 1, 2, 3, 0], kind: 'hold' },
      { t: 'order', squads: [0.5], kind: 'hold' },
      { t: 'order', squads: [0], kind: 'dance' },
      { t: 'order', squads: [0], kind: 'move' },
      { t: 'order', squads: [0], kind: 'move', to: [1, 2] },
      { t: 'order', squads: [0], kind: 'move', to: [1, 2, 1e9] },
      { t: 'order', squads: [0], kind: 'move', to: [1, null, 3] },
      { t: 'order', squads: [0], kind: 'attack' },
      { t: 'order', squads: [0], kind: 'attack', foe: ALL },
      { t: 'order', squads: [0], kind: 'hold', arg: 'x'.repeat(17) },
      { t: 'order', squads: [0], kind: 'hold', arg: {} },
      { t: 'buy', kind: -1 },
      { t: 'buy', kind: 2, pad: 1 },
      { t: 'drop', at: [0, 0] },
      { t: 'drop', at: 'here' },
      { t: 'ready', force: [] },
      { t: 'ready', force: [0, 0, 0, 0, 0] },
      { t: 'ready', force: [99] },
      { t: 'possess', on: 1 },
    ];
    for (const m of bad) {
      expect(p(m), JSON.stringify(m)).toBeNull();
    }
    expect(parseTacticsText('not json')).toBeNull();
  });
});
