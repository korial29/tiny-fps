import { describe, expect, it, vi } from 'vitest';
import { generated } from '.';
import { generator } from './registry';
import { loadGenerators } from './load';

describe("the generators' registry", () => {
  it("holds the chunk's generator once loaded (the tests' setup loads it)", async () => {
    await loadGenerators();
    expect(generator()).toBe(generated);
  });

  it('plays the hand-made map, with a warning, when a seed comes before the chunk', async () => {
    vi.resetModules();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { mapOf } = await import('../maps');
    const { HIGHLINE } = await import('../map');
    const reg = await import('./registry');
    expect(reg.generator()).toBeUndefined();
    expect(mapOf('highline', 'ctf', 5)).toBe(HIGHLINE);
    expect(warn).toHaveBeenCalledTimes(1);
    await (await import('./load')).loadGenerators();
    expect(mapOf('highline', 'ctf', 5)).not.toBe(HIGHLINE);
    warn.mockRestore();
  });
});
