import { describe, expect, it } from 'vitest';
import { BODIES, LAST } from '../tactics/vehicles/data';
import { decodeTactics, encodeTactics, parseTacticsText } from './tactics';
import type { TacticsFrame } from './tactics';
import { VEHICLE_BYTES } from './vehicles';
import type { TacticsVehicle } from './vehicles';

const frame: TacticsFrame = {
  points: [{ owner: -1, bar: 0 }],
  squads: [],
  drops: [],
  bank: 5,
  seen: [],
  seenTypes: [],
  held: [0, 0],
  bought: [0, 0],
  up: [4, 4],
  of: [4, 4],
};
const jeep: TacticsVehicle = {
  team: 1,
  slot: 1,
  kind: 0,
  state: 'up',
  hp: 7,
  order: 'attack',
  left: 0,
  rover: 3,
  driver: 39,
  foe: 0,
  at: [100.5, 12, 40.25],
};
const plane: TacticsVehicle = {
  team: 0,
  slot: LAST,
  kind: 1,
  state: 'due',
  hp: 0,
  left: 12.5,
  rover: 4,
  driver: 32,
  at: [1, 12, 2],
};
const text = (m: object) => parseTacticsText(JSON.stringify(m));

describe('the vehicles in a tactics frame', () => {
  it('come back as sent, after everything else', () => {
    const buf = encodeTactics({ ...frame, vehicles: [jeep, plane] });
    expect(buf.byteLength).toBe(encodeTactics(frame).byteLength + 1 + 2 * VEHICLE_BYTES);
    expect(decodeTactics(buf)!.vehicles).toEqual([jeep, plane]);
  });

  it('leave a frame without any byte for byte as it was', () => {
    expect(encodeTactics({ ...frame, vehicles: [] })).toEqual(encodeTactics(frame));
    expect(decodeTactics(encodeTactics(frame))).not.toHaveProperty('vehicles');
  });

  it('are refused cut short, with a byte more, an unknown order or a count too high', () => {
    const buf = encodeTactics({ ...frame, vehicles: [jeep] });
    const base = encodeTactics(frame).byteLength;
    const bad = (at: number, v: number) => {
      const b = new Uint8Array(buf.slice(0));
      b[at] = v;
      return decodeTactics(b.buffer);
    };
    expect(decodeTactics(buf.slice(0, -1))).toBeNull();
    expect(decodeTactics(new Uint8Array([...new Uint8Array(buf), 0]).buffer)).toBeNull();
    expect(bad(base, 0)).toBeNull();
    expect(bad(base, 7)).toBeNull();
    // A loading told without its bytes, and a bit unknown.
    expect(bad(base, 1 | 32)).toBeNull();
    expect(bad(base, 1 | 64)).toBeNull();
    expect(bad(base + 3, 6)).toBeNull();
  });

  it('tell whose last chance has come and with what squad, with a vehicle in sight or none', () => {
    const [red, blue] = [{ team: 0, squad: { n: 3, type: 2 } }, { team: 1 }];
    for (const chances of [[red], [blue], [red, blue]]) {
      const alone = encodeTactics({ ...frame, chances });
      expect(alone.byteLength).toBe(encodeTactics(frame).byteLength + 1 + chances.length);
      expect(decodeTactics(alone)).toEqual({ ...decodeTactics(encodeTactics(frame)), chances });
      expect(decodeTactics(alone)).not.toHaveProperty('vehicles');
      const both = decodeTactics(encodeTactics({ ...frame, vehicles: [jeep], chances }));
      expect(both).toMatchObject({ vehicles: [jeep], chances });
    }
  });
});

describe('the jeep being loaded, in a tactics frame', () => {
  it('comes back alone, or with vehicles and last chances', () => {
    for (const paused of [false, true]) {
      const loading = { kind: 0, share: 64 / 127, paused };
      const alone = encodeTactics({ ...frame, loading });
      expect(alone.byteLength).toBe(encodeTactics(frame).byteLength + 3);
      expect(decodeTactics(alone)).toEqual({ ...decodeTactics(encodeTactics(frame)), loading });
      expect(decodeTactics(alone.slice(0, -1))).toBeNull();
      const more = { vehicles: [jeep, plane], chances: [{ team: 1 }], loading };
      expect(decodeTactics(encodeTactics({ ...frame, ...more }))).toMatchObject(more);
    }
  });
});

describe('a commander’s vehicle messages', () => {
  it('are read with what each order needs', () => {
    const to = [1, 2, 3];
    for (const m of [
      { t: 'vehicle', slots: [0], kind: 'move', to },
      { t: 'vehicle', slots: [LAST, 0], kind: 'patrol', to },
      { t: 'vehicle', slots: [0], kind: 'attack', foe: BODIES - 1 },
      { t: 'vehicle', slots: [0], kind: 'retreat' },
      { t: 'garage', kind: 1 },
      { t: 'garage', kind: 0, cancel: true },
      { t: 'ready', force: [0], vehicles: [0, 1] },
    ]) {
      expect(text(m)).toEqual(m);
    }
  });

  it.each([
    { t: 'vehicle', slots: [], kind: 'hold' },
    { t: 'vehicle', slots: [0, 0], kind: 'hold' },
    { t: 'vehicle', slots: [LAST + 1], kind: 'hold' },
    { t: 'vehicle', slots: 0, kind: 'hold' },
    { t: 'vehicle', slots: [0], kind: 'fly' },
    { t: 'vehicle', slots: [0], kind: 'move' },
    { t: 'vehicle', slots: [0], kind: 'patrol', to: [1, 2] },
    { t: 'vehicle', slots: [0], kind: 'move', to: [1e9, 0, 0] },
    { t: 'vehicle', slots: [0], kind: 'attack' },
    { t: 'vehicle', slots: [0], kind: 'attack', foe: BODIES },
    { t: 'vehicle', slots: [0], kind: 'hold', foe: 1 },
    { t: 'garage', kind: -1 },
    { t: 'garage' },
    { t: 'garage', kind: 0, cancel: 1 },
    { t: 'ready', force: [0], vehicles: [0, 0, 0] },
    { t: 'ready', force: [0], vehicles: 1 },
  ])('refuses %j', m => {
    expect(text(m)).toBeNull();
  });
});
