// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

const load = () => {
  vi.resetModules();
  return import('./aa');
};

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('the anti-aliasing choice (the user, 2026-12-19)', () => {
  it('is FXAA by default, keeps its choice and tells its watchers', async () => {
    let m = await load();
    expect(m.aa()).toBe('fxaa');
    const seen: string[] = [];
    const stop = m.onAa(a => seen.push(a));
    m.setAa('smaa');
    expect(seen).toEqual(['smaa']);
    expect(localStorage.getItem('tiny-fps:aa')).toBe('smaa');
    stop();
    m.setAa('msaa2');
    expect(seen).toEqual(['smaa']);
    m = await load();
    expect(m.aa()).toBe('msaa2');
  });

  it('ignores a name it does not offer, kept or set', async () => {
    localStorage.setItem('tiny-fps:aa', 'taa');
    const m = await load();
    expect(m.aa()).toBe('fxaa');
    m.setAa('taa' as never);
    expect(m.aa()).toBe('fxaa');
  });

  it('takes ?aa= for the visit without keeping it, and ?aa=base for the renderer’s own', async () => {
    localStorage.setItem('tiny-fps:aa', 'msaa2');
    vi.stubGlobal('location', { search: '?aa=msaa4' });
    let m = await load();
    expect(m.aa()).toBe('msaa4');
    expect(localStorage.getItem('tiny-fps:aa')).toBe('msaa2');
    vi.stubGlobal('location', { search: '?aa=base' });
    m = await load();
    expect(m.aa()).toBeUndefined();
    vi.stubGlobal('location', { search: '?aa=nope' });
    m = await load();
    expect(m.aa()).toBe('msaa2');
  });

  it('draws without storage', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const m = await load();
    expect(m.aa()).toBe('fxaa');
    m.setAa('smaa');
    expect(m.aa()).toBe('smaa');
    vi.restoreAllMocks();
  });
});
