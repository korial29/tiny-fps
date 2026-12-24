import { ALL } from '../tactics/data';
import { BODIES } from '../tactics/vehicles/data';
import { describe, expect, it } from 'vitest';
import { MSG_INPUT, MSG_SNAPSHOT, MSG_TACTICS } from './constants';
import {
  decodeTactics,
  encodeTactics,
  parseTacticsText,
  TACTICS_HEAD,
  TACTICS_MAX_BYTES,
} from './tactics';
import type { TacticsFrame } from './tactics';

const frame: TacticsFrame = {
  points: [
    { owner: 0, bar: 1 },
    { owner: -1, bar: 0 },
    { owner: 1, bar: -1 },
  ],
  squads: [
    {
      n: 0,
      wave: 0,
      order: 'move',
      aggressive: true,
      formation: 2,
      high: true,
      type: 0,
      ids: [0, 1, 2],
      at: [-12.5, 3, 40.0625],
    },
    {
      n: 1,
      wave: 63,
      order: 'attack',
      aggressive: false,
      formation: 3,
      high: false,
      type: 2,
      ids: [3, 4, 5, 6],
      at: [100, 0, -100],
    },
    {
      n: 3,
      wave: 2,
      order: 'hold',
      aggressive: false,
      formation: 0,
      high: false,
      type: 1,
      ids: [7, 8, 9],
    },
  ],
  drops: [{ team: 1, n: 3, left: 12.5, due: 4321, at: [8, 2.5, -30] }],
  bank: 123.6,
  seen: [16, 21, 31],
  seenTypes: [2, -1, 0],
  held: [12.3, 240],
  bought: [2, 0],
  up: [11, 9],
  of: [14, 13],
};

describe('the tactics frame', () => {
  it('has an id of its own', () => {
    expect(new Set([MSG_INPUT, MSG_SNAPSHOT, MSG_TACTICS]).size).toBe(3);
  });

  it('carries the squads being loaded, held or not', () => {
    const trainings = [
      { kind: 2, share: 1, paused: true },
      { kind: 0, share: 0, paused: false },
    ];
    const buf = encodeTactics({ ...frame, trainings });
    expect(decodeTactics(buf)!.trainings).toEqual(trainings);
    expect(decodeTactics(buf.slice(0, -1))).toBeNull();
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

  it('takes 83 bytes for 3 points and 4 squads, 11 a drop, one an enemy seen, and never more than the bound', () => {
    const four = { ...frame, squads: Array(4).fill(frame.squads[0]) };
    expect(encodeTactics({ ...four, drops: [], seen: [] }).byteLength).toBe(83);
    expect(encodeTactics({ ...four, seen: [] }).byteLength).toBe(94);
    expect(encodeTactics(four).byteLength).toBe(97);
    expect(TACTICS_MAX_BYTES).toBe(21 + 16 + 56 + 88 + 8 + 16 + 83);
    const big = {
      ...frame,
      points: Array(20).fill(frame.points[0]),
      seen: Array.from({ length: ALL / 2 }, (_, k) => k),
      drops: Array(20).fill(frame.drops[0]),
    };
    expect(encodeTactics(big).byteLength).toBeLessThanOrEqual(TACTICS_MAX_BYTES);
  });

  it('clamps the bank and drops ids that are not a player', () => {
    const f = decodeTactics(encodeTactics({ ...frame, bank: 1e9, seen: [-1, ALL, 3] }))!;
    expect([f.bank, f.seen]).toEqual([65535, [3]]);
  });

  it('keeps each squad’s number past a lost one, and each enemy’s type by his id', () => {
    const f = decodeTactics(encodeTactics({ ...frame, seen: [21, 16], seenTypes: [1, 2] }))!;
    expect(f.squads.map(q => [q.n, q.wave])).toEqual([
      [0, 0],
      [1, 63],
      [3, 2],
    ]);
    expect([f.seen, f.seenTypes]).toEqual([
      [16, 21],
      [2, 1],
    ]);
  });

  it('rejects a frame of another type, a wrong length or an unknown order', () => {
    const buf = encodeTactics(frame);
    expect(decodeTactics(buf.slice(0, TACTICS_HEAD))).toBeNull();
    expect(decodeTactics(new ArrayBuffer(3))).toBeNull();
    const other = buf.slice(0);
    new DataView(other).setUint8(0, MSG_SNAPSHOT);
    expect(decodeTactics(other)).toBeNull();
    const bad = buf.slice(0);
    new DataView(bad).setUint8(TACTICS_HEAD + 6, 99);
    expect(decodeTactics(bad)).toBeNull();
  });
});

describe('ids up to ALL', () => {
  it('fits the seen mask and a foe', () => {
    expect(ALL).toBeLessThanOrEqual(32);
    const f = decodeTactics(encodeTactics({ ...frame, seen: [0, ALL - 1] }))!;
    expect(f.seen).toEqual([0, ALL - 1]);
    const m = { t: 'order', squads: [0], kind: 'attack', foe: BODIES - 1 };
    expect(parseTacticsText(JSON.stringify(m))).toEqual(m);
    expect(parseTacticsText(JSON.stringify({ ...m, foe: BODIES }))).toBeNull();
  });
});

describe('the tactics text messages', () => {
  const p = (m: unknown) => parseTacticsText(JSON.stringify(m));

  it('round-trips each message', () => {
    const msgs = [
      { t: 'order', squads: [0, 2], kind: 'move', to: [1, 2, 3], arg: 1.5 },
      { t: 'order', squads: [1], kind: 'attack', foe: 7 },
      { t: 'order', squads: [3], kind: 'formation' },
      { t: 'recruit', kind: 2, pad: true },
      { t: 'recruit', kind: 1 },
      { t: 'recruit', kind: 1, cancel: true },
      { t: 'drop', at: [10, 0, -20] },
      { t: 'ready', force: [0, 1, 1] },
      { t: 'possess', on: true },
    ];
    for (const m of msgs) {
      expect(p(m)).toEqual(m);
    }
  });

  it('accepts every order kind', () => {
    for (const kind of ['hold', 'stop', 'cover', 'formation', 'stance']) {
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
      { t: 'order', squads: [0], kind: 'attack', foe: BODIES },
      { t: 'order', squads: [0], kind: 'hold', arg: 'x'.repeat(17) },
      { t: 'order', squads: [0], kind: 'hold', arg: {} },
      { t: 'buy', kind: 0 },
      { t: 'order', squads: [0], kind: 'buy' },
      { t: 'recruit', kind: -1 },
      { t: 'recruit', kind: 1, cancel: 1 },
      { t: 'recruit', kind: 2, pad: 1 },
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
