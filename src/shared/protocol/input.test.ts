import { describe, expect, it } from 'vitest';
import { INPUT_BYTES, MSG_INPUT, MSG_SNAPSHOT } from './constants';
import { decodeInput, encodeInput, onWire } from './input';
import { KEY } from '../types';

const bytes = (buf: ArrayBuffer): number[] => [...new Uint8Array(buf)];

describe('input frame', () => {
  it('is 12 bytes: type, seq, keys in 11 bits, yaw in turns, pitch in 1/10000 rad, view in 1/256 tick', () => {
    const buf = encodeInput({
      seq: 0x0102,
      keys: 0b111_0011_0101,
      yaw: Math.PI,
      pitch: -0.5,
      view: 0x1234 + 0.5,
    });
    expect(buf.byteLength).toBe(INPUT_BYTES);
    // Half a turn is 0x8000; -0.5 rad is -5000 = 0xec78; the view is 0x1234, then 128/256.
    expect(bytes(buf)).toEqual([
      ...[MSG_INPUT, 0x01, 0x02, 0x07, 0b00110101, 0x80, 0x00, 0xec, 0x78],
      ...[0x12, 0x34, 0x80],
    ]);
  });

  it('encodes an absent view as 0, and round-trips the view to 1/256 tick', () => {
    const none = decodeInput(encodeInput({ seq: 1, keys: 0, yaw: 0, pitch: 0 }))!;
    expect(none.view).toBe(0);
    expect(bytes(encodeInput({ seq: 1, keys: 0, yaw: 0, pitch: 0 })).slice(9)).toEqual([0, 0, 0]);
    for (const view of [0, 1, 255.25, 1000.3333, 65535.5, 65535.99]) {
      const back = decodeInput(encodeInput({ seq: 1, keys: 0, yaw: 0, pitch: 0, view }))!.view!;
      expect(Math.abs(back - view)).toBeLessThanOrEqual(1 / 512 + 1e-9);
      expect(back).toBeGreaterThanOrEqual(0);
      expect(back).toBeLessThan(65536);
    }
    // Rounding up to 65536 wraps to 0: the tick circle.
    expect(
      decodeInput(encodeInput({ seq: 1, keys: 0, yaw: 0, pitch: 0, view: 65535.999 }))!.view,
    ).toBe(0);
  });

  it('round-trips within the fixed point', () => {
    for (const yaw of [0, 0.001, 1, Math.PI, 5, 6.28]) {
      const back = decodeInput(encodeInput({ seq: 65535, keys: 0x7ff, yaw, pitch: 1.55 }))!;
      expect(back.seq).toBe(65535);
      expect(back.keys).toBe(0x7ff);
      expect(Math.abs(back.yaw - yaw)).toBeLessThanOrEqual(Math.PI / 65536 + 1e-12);
      expect(back.pitch).toBeCloseTo(1.55, 4);
    }
  });

  it('carries USE and FISTS in bits 14 and 15', () => {
    const back = decodeInput(encodeInput({ seq: 1, keys: 0xffff, yaw: 0, pitch: 0 }))!;
    expect(back.keys).toBe(0xffff);
    expect(back.keys & (KEY.USE | KEY.FISTS)).toBe(KEY.USE | KEY.FISTS);
  });

  it('folds yaw into [0, 2π), negative ones included', () => {
    for (const yaw of [-0.5, -7, 2 * Math.PI, 9, -1e-9]) {
      const back = decodeInput(encodeInput({ seq: 0, keys: 0, yaw, pitch: 0 }))!;
      expect(back.yaw).toBeGreaterThanOrEqual(0);
      expect(back.yaw).toBeLessThan(2 * Math.PI);
      const turns = (back.yaw - yaw) / (2 * Math.PI);
      expect(Math.abs(turns - Math.round(turns))).toBeLessThan(1e-4);
    }
  });

  it('wraps seq at 65536 and clamps pitch to the Int16', () => {
    expect(decodeInput(encodeInput({ seq: 65536 + 5, keys: 0, yaw: 0, pitch: 0 }))!.seq).toBe(5);
    expect(decodeInput(encodeInput({ seq: 0, keys: 0, yaw: 0, pitch: 99 }))!.pitch).toBeCloseTo(
      3.2767,
    );
    expect(decodeInput(encodeInput({ seq: 0, keys: 0, yaw: 0, pitch: -99 }))!.pitch).toBeCloseTo(
      -3.2768,
    );
  });

  it('onWire gives exactly what the host reads back from the frame', () => {
    let s = 7;
    const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let k = 0; k < 2000; k++) {
      const i = {
        seq: k,
        keys: k & 0x3ff,
        yaw: (rnd() - 0.3) * 20,
        pitch: (rnd() - 0.5) * 8,
        view: rnd() * 65535,
      };
      expect(onWire(i)).toEqual(decodeInput(encodeInput(i)));
    }
    // Idempotent: a value already on the wire stays put.
    const w = onWire({ seq: 1, keys: 2, yaw: 1.234567, pitch: 0.7654321, view: 77.77777 });
    expect(onWire(w)).toEqual(w);
    // An absent view stays absent (the host reads 0).
    expect(onWire({ seq: 1, keys: 2, yaw: 1, pitch: 0 }).view).toBeUndefined();
  });

  it('rejects a wrong length or type', () => {
    const ok = encodeInput({ seq: 1, keys: 1, yaw: 1, pitch: 1 });
    expect(decodeInput(ok)).not.toBeNull();
    expect(decodeInput(new ArrayBuffer(0))).toBeNull();
    expect(decodeInput(ok.slice(0, INPUT_BYTES - 1))).toBeNull();
    expect(decodeInput(new ArrayBuffer(INPUT_BYTES + 1))).toBeNull();
    const bad = new Uint8Array(ok.slice(0));
    bad[0] = MSG_SNAPSHOT;
    expect(decodeInput(bad.buffer)).toBeNull();
    bad[0] = 0;
    expect(decodeInput(bad.buffer)).toBeNull();
  });
});
