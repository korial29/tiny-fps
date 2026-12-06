import { describe, expect, it } from 'vitest';
import { fingerprint } from '../../../test/fingerprint';

describe('fingerprint', () => {
  it('counts the floats and hashes them as Float32', () => {
    expect(fingerprint([1, 2, 3])).toMatch(/^3 [0-9a-f]{16}$/);
    expect(fingerprint([1, 2, 3])).toBe(fingerprint(new Float32Array([1, 2, 3])));
    expect(fingerprint([1, 2, 3])).not.toBe(fingerprint([1, 2, 4]));
    expect(fingerprint([1, 2])).not.toBe(fingerprint([1, 2, 0]));
  });

  it('takes -0 as 0 and ignores what Float32 rounds away', () => {
    expect(fingerprint([0, -0, 1, -1e-50])).toBe(fingerprint([0, 0, 1, 0]));
    expect(fingerprint([0.1])).toBe(fingerprint([0.1 + 1e-12]));
    expect(fingerprint([0.1])).not.toBe(fingerprint([0.1001]));
  });
});
