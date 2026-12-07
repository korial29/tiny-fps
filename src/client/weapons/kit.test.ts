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
    expect(arms.aimed).toBeDefined();
    expect(arms.ahead).toBeDefined();
    expect(arms.charge).toBeDefined();
    expect(arms.CUES).toBeDefined();
    expect(arms.cues).toBeDefined();
    expect(arms.drawDrops).toBeDefined();
    expect(arms.fall).toBeDefined();
    expect(arms.firsts).toBeDefined();
    expect(arms.FLAK_CUES).toBeDefined();
    expect(arms.FLAK_MUZZLES).toBeDefined();
    expect(arms.flakShut).toBeDefined();
    expect(arms.focus).toBeDefined();
    expect(arms.gun).toBeDefined();
    expect(arms.handOf).toBeDefined();
    expect(arms.hunterGun).toBeDefined();
    expect(arms.kindOf).toBeDefined();
    expect(arms.launcherWhole).toBeDefined();
    expect(arms.LOAD_STEPS).toBeDefined();
    expect(arms.NADE_MUZZLE).toBeDefined();
    expect(arms.pressAt).toBeDefined();
    expect(arms.railgun).toBeDefined();
    expect(arms.rifle).toBeDefined();
    expect(arms.RIFLE_MUZZLE).toBeDefined();
    expect(arms.sizeOf).toBeDefined();
    expect(arms.swapOf).toBeDefined();
    expect(arms.sword).toBeDefined();
    expect(arms.tip).toBeDefined();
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
