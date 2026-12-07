import { describe, expect, it, vi } from 'vitest';
import { arms, loadWeapons, weaponsReady, withWeapons } from './kit';

describe('weapons kit', () => {
  it('fills arms with the weapons code', async () => {
    await loadWeapons();
    expect(weaponsReady()).toBe(true);
    expect(arms.createMelee).toBeDefined();
    expect(arms.createWrecks).toBeDefined();
    expect(arms.createBody).toBeDefined();
    expect(arms.animate).toBeDefined();
    expect(arms.createRunner).toBeDefined();
    expect(arms.soldier).toBeDefined();
    expect(arms.warmHunter).toBeDefined();
    expect(arms.hunterSteps).toBeDefined();
    expect(arms.rehearse).toBeDefined();
    expect(arms.PACK).toBeDefined();
    expect(arms.PARRY_IN).toBeDefined();
    expect(arms.stance).toBeDefined();
    expect(arms.gloves).toBeDefined();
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
