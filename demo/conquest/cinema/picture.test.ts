import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StoryArt } from './picture';
import { showPicture } from './picture';

/** Just enough of a page: a canvas that counts what is put on it. */
const page = (still: boolean) => {
  const put = vi.fn();
  const canvas = {
    style: { setProperty: () => {} },
    classList: { toggle: () => {}, add: () => {} },
    setAttribute: () => {},
    getContext: () => ({
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: put,
    }),
  };
  vi.stubGlobal('document', { createElement: () => canvas });
  vi.stubGlobal('matchMedia', () => ({ matches: still }));
  const raf = vi.fn(() => 1);
  vi.stubGlobal('requestAnimationFrame', raf);
  vi.stubGlobal('cancelAnimationFrame', () => {});
  return { put, raf };
};

const art = (actors: StoryArt['actors']): StoryArt => ({
  STORY_KEYS: '#$',
  pick: ['000000ffffff', '#$'],
  size: [2, 1],
  actors,
});

describe('a story picture on show', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('stays the still one under reduced motion, its poses not even loaded', async () => {
    const { put, raf } = page(true);
    const actors = vi.fn();
    showPicture(
      { append: () => {} } as never,
      '',
      () => Promise.resolve(art(actors)),
      'briefing-assault',
    );
    await new Promise(r => setTimeout(r));
    expect(put).toHaveBeenCalledTimes(1);
    expect(actors).not.toHaveBeenCalled();
    expect(raf).not.toHaveBeenCalled();
  });

  it('still moves its lights when its poses fail to load', async () => {
    const { raf } = page(false);
    const actors = vi.fn(() => Promise.reject(new Error('offline')));
    showPicture(
      { append: () => {} } as never,
      '',
      () => Promise.resolve(art(actors)),
      'briefing-assault',
    );
    await new Promise(r => setTimeout(r));
    expect(actors).toHaveBeenCalledTimes(1);
    expect(raf).toHaveBeenCalled();
  });
});
