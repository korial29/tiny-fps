// Test and harness helper (docs/REFACTOR.md, Parity): a geometry's fingerprint, to show that a
// refactor left its floats as they were.
import { createHash } from 'node:crypto';

/**
 * The fingerprint of the floats `v`: their count, then the first 16 hex digits of the SHA-1 of
 * their Float32 bytes, as the GPU gets them. Each value is rounded to Float32 first and -0 counts
 * as 0, so two builds that differ only in a zero's sign or below Float32 match.
 */
export const fingerprint = (v: ArrayLike<number>): string => {
  const f = new Float32Array(v.length);
  for (let i = 0; i < v.length; i++) {
    f[i] = v[i];
    // The sign of a zero is not geometry, nor that of a value Float32 rounds to zero.
    if (f[i] === 0) {
      f[i] = 0;
    }
  }
  const sha = createHash('sha1').update(new Uint8Array(f.buffer, f.byteOffset, f.byteLength));
  return `${v.length} ${sha.digest('hex').slice(0, 16)}`;
};
