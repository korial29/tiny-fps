import { plainly } from '../../../test/plain';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { STRIDE } from '../mesh';
import { animate } from './animate';
import type { Runner } from './types';

export const DT = 1 / 60;
export const man = (o: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 5,
  y: 1,
  z: -3,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  ...o,
});

/** Vertices of a model, as [x, y, z, layer, r, g, b] after the position and normal. */
export const rows = (v: number[]) =>
  Array.from({ length: v.length / STRIDE }, (_, i) => {
    const k = i * STRIDE;
    return [v[k], v[k + 1], v[k + 2], v[k + 8], v[k + 6], v[k + 7], v[k + 9]];
  });

/** A runner that has held the state `o` for `n` frames, run along -z when it has a speed, ending at z = -3. */
export const hold = (o: Partial<PlayerState>, n = 90, plain = false) => {
  const book = new Map<number, Runner>();
  let p = man({ ...o, z: -3 - (o.vz ?? 0) * DT * (n - 1) });
  if (plain) {
    plainly(book, [p]);
  }
  for (let i = 0; i < n; i++) {
    animate(book, [p], DT);
    p = man({ ...o, z: p.z + (o.vz ?? 0) * DT });
  }
  return book.get(1)!;
};
