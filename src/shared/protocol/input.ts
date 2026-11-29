import type { Input } from '../types';
import { INPUT_BYTES, MSG_INPUT } from './constants';
import { fromPitch, fromTurn, toPitch, toTurn, toView } from './wire';

/**
 * The input as the host will read it after encodeInput and decodeInput: yaw, pitch and view
 * rounded to the wire (an absent view stays absent here, and reads 0 on the host). The client
 * predicts with this, so both sides move with the same values.
 */
export const onWire = (i: Input): Input => ({
  ...i,
  yaw: fromTurn(toTurn(i.yaw)),
  pitch: fromPitch(toPitch(i.pitch)),
  ...(i.view !== undefined && { view: toView(i.view) / 256 }),
});

export const encodeInput = (i: Input): ArrayBuffer => {
  const v = new DataView(new ArrayBuffer(INPUT_BYTES));
  v.setUint8(0, MSG_INPUT);
  v.setUint16(1, i.seq & 0xffff);
  v.setUint16(3, i.keys);
  v.setUint16(5, toTurn(i.yaw));
  v.setInt16(7, toPitch(i.pitch));
  const view = toView(i.view);
  v.setUint16(9, view >> 8);
  v.setUint8(11, view & 0xff);
  return v.buffer;
};

/** Null on anything that is not a well-formed input frame. */
export const decodeInput = (buf: ArrayBuffer): Input | null => {
  if (buf.byteLength !== INPUT_BYTES) {
    return null;
  }
  const v = new DataView(buf);
  if (v.getUint8(0) !== MSG_INPUT) {
    return null;
  }
  return {
    seq: v.getUint16(1),
    keys: v.getUint16(3),
    yaw: fromTurn(v.getUint16(5)),
    pitch: fromPitch(v.getInt16(7)),
    view: (v.getUint16(9) * 256 + v.getUint8(11)) / 256,
  };
};
