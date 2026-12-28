// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

const load = () => {
  vi.resetModules();
  return import('./shadows');
};

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('the Shadows choice (2026-12-28)', () => {
  it('is Standard by default, keeps its choice and tells its watchers', async () => {
    let m = await load();
    expect(m.shadows()).toBe('standard');
    const seen: string[] = [];
    const stop = m.onShadows(l => seen.push(l));
    m.setShadows('fine');
    stop();
    expect(localStorage.getItem('tiny-fps:shadows')).toBe('fine');
    m = await load();
    expect(m.shadows()).toBe('fine');
    m.setShadows('standard');
    expect(seen).toEqual(['fine']);
  });

  it('ignores a name it does not offer, and takes ?shadows= for the visit without keeping it', async () => {
    localStorage.setItem('tiny-fps:shadows', 'ultra');
    let m = await load();
    expect(m.shadows()).toBe('standard');
    m.setShadows('ultra' as never);
    expect(m.shadows()).toBe('standard');
    vi.stubGlobal('location', { search: '?shadows=fine' });
    m = await load();
    expect(m.shadows()).toBe('fine');
    expect(localStorage.getItem('tiny-fps:shadows')).toBe('ultra');
  });
});
