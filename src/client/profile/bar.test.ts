// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createXpBar } from './bar';
import { createRun } from './run';
import { createProfile } from './store';

const store = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
};

describe('the XP bar loading in a chunk', () => {
  it('counts and saves a deed that comes before the bar exists, then draws it', async () => {
    const storage = store();
    const profile = createProfile(storage as unknown as Storage);
    const screen = document.createElement('div');
    const bar = createXpBar(screen, profile);
    const run = createRun(profile, g => bar.gain(g));
    run.deed('frag');
    // Counted and saved before the chunk has resolved.
    expect(profile.xp()).toBeGreaterThan(0);
    expect(storage.getItem('tiny-fps-profile')).toContain(`${profile.xp()}`);
    expect(screen.children.length).toBe(0);
    // The chunk's import() takes as long as the machine needs: wait for the bar, not a fixed delay.
    await vi.waitFor(() => expect(screen.firstElementChild).not.toBeNull(), { timeout: 5000 });
    const root = screen.firstElementChild!.shadowRoot!;
    expect(root.querySelector('.fl')?.textContent).toMatch(/^\+/);
    bar.destroy();
    expect(screen.children.length).toBe(0);
  });
});
