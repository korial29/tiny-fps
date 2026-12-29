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
  it('is Fine by default (2026-12-29), keeps a chosen Standard and tells its watchers', async () => {
    let m = await load();
    expect(m.shadows()).toBe('fine');
    expect(localStorage.getItem('tiny-fps:shadows')).toBeNull();
    const seen: string[] = [];
    const stop = m.onShadows(l => seen.push(l));
    m.setShadows('standard');
    stop();
    expect(localStorage.getItem('tiny-fps:shadows')).toBe('standard');
    m = await load();
    expect(m.shadows()).toBe('standard');
    m.setShadows('fine');
    expect(seen).toEqual(['standard']);
  });

  it('ignores a name it does not offer, and takes ?shadows= for the visit without keeping it', async () => {
    localStorage.setItem('tiny-fps:shadows', 'ultra');
    let m = await load();
    expect(m.shadows()).toBe('fine');
    m.setShadows('ultra' as never);
    expect(m.shadows()).toBe('fine');
    vi.stubGlobal('location', { search: '?shadows=standard' });
    m = await load();
    expect(m.shadows()).toBe('standard');
    expect(localStorage.getItem('tiny-fps:shadows')).toBe('ultra');
  });
});
