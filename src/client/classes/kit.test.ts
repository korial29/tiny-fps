import { describe, expect, it, vi } from 'vitest';
import { classesReady, kit, loadClasses, withClasses } from './kit';

describe('classes kit', () => {
  it('fills kit with the three class models', async () => {
    await loadClasses();
    expect(classesReady()).toBe(true);
    expect(kit.ninja).toBeDefined();
    expect(kit.xeno).toBeDefined();
    expect(kit.hunter).toBeDefined();
  });

  it('loads once: every call gets the same promise', () => {
    expect(loadClasses()).toBe(loadClasses());
  });

  it('runs the callback at once when the classes are loaded', async () => {
    await loadClasses();
    const then = vi.fn();
    withClasses(then);
    expect(then).toHaveBeenCalledTimes(1);
  });
});
