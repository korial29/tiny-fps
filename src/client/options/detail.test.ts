// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DETAILS, DETAIL_OF } from '../details/data';

const load = () => {
  vi.resetModules();
  return import('./detail');
};

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('the Details choice (the user, 2026-12-28)', () => {
  it('is High by default, keeps its choice and tells its watchers', async () => {
    let m = await load();
    expect(m.detail()).toBe('high');
    const seen: string[] = [];
    const stop = m.onDetail(d => seen.push(d));
    m.setDetail('low');
    stop();
    m.setDetail('medium');
    expect(seen).toEqual(['low']);
    expect(localStorage.getItem('tiny-fps:detail')).toBe('medium');
    m = await load();
    expect(m.detail()).toBe('medium');
  });

  it('ignores a name it does not offer, and takes ?detail= for the visit without keeping it', async () => {
    localStorage.setItem('tiny-fps:detail', 'ultra');
    let m = await load();
    expect(m.detail()).toBe('high');
    m.setDetail('ultra' as never);
    expect(m.detail()).toBe('high');
    vi.stubGlobal('location', { search: '?detail=low' });
    m = await load();
    expect(m.detail()).toBe('low');
    expect(localStorage.getItem('tiny-fps:detail')).toBe('ultra');
  });

  it('draws nothing new at Low, and more for longer at each level above', () => {
    expect(DETAIL_OF.low.marks).toBeUndefined();
    const [a, b] = DETAILS.slice(1).map(d => DETAIL_OF[d].marks!);
    for (const k of ['shots', 'booms', 'shotLife', 'boomLife'] as const) {
      expect(b[k]).toBeGreaterThan(a[k]);
    }
  });
});
