import { describe, expect, it, vi } from 'vitest';
import { arms, loadWeapons, weaponsReady, withWeapons } from './kit';

describe('weapons kit', () => {
  it('fills arms with the weapons code', async () => {
    await loadWeapons();
    expect(weaponsReady()).toBe(true);
    expect(arms.createMelee).toBeDefined();
    expect(arms.createWrecks).toBeDefined();
    expect(arms.createBody).toBeDefined();
  });

  it('loads once: every call gets the same promise', () => {
    expect(loadWeapons()).toBe(loadWeapons());
  });

  it('runs the callback at once when the weapons are loaded', async () => {
    await loadWeapons();
    const then = vi.fn();
    withWeapons(then);
    expect(then).toHaveBeenCalledTimes(1);
  });
});
