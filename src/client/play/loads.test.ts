import { describe, expect, it } from 'vitest';
import { LOADS_MAX, createLoads } from './loads';

describe('what the loading bar waits for', () => {
  it('is busy until every load is in, a failed one too', async () => {
    const loads = createLoads();
    expect(loads.busy(0)).toBe(false);
    let land = () => {};
    let fail = () => {};
    loads.wait(new Promise<void>(r => (land = r)));
    loads.wait(new Promise<void>((_, r) => (fail = () => r(new Error('offline')))));
    loads.wait(undefined);
    expect(loads.busy(1)).toBe(true);
    land();
    await Promise.resolve();
    expect(loads.busy(2)).toBe(true);
    fail();
    await new Promise(r => setTimeout(r));
    expect(loads.busy(3)).toBe(false);
  });

  it('gives up on a stalled one', () => {
    const loads = createLoads();
    loads.wait(new Promise(() => {}));
    expect(loads.busy(1000)).toBe(true);
    expect(loads.busy(999 + LOADS_MAX)).toBe(true);
    expect(loads.busy(1000 + LOADS_MAX)).toBe(false);
  });
});
