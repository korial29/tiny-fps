// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { onResize } from './resize';

afterEach(() => vi.unstubAllGlobals());

it('sizes at once, then a frame after a change, never in the observer’s own call, and not once stopped', () => {
  let told = () => {};
  const disconnect = vi.fn();
  const frames = new Map<number, () => void>();
  let id = 0;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      disconnect = disconnect;
      constructor(cb: () => void) {
        told = cb;
      }
      observe() {}
    },
  );
  vi.stubGlobal('requestAnimationFrame', (f: () => void) => (frames.set(++id, f), id));
  vi.stubGlobal('cancelAnimationFrame', (k: number) => frames.delete(k));
  const size = vi.fn();
  const stop = onResize(document.createElement('div'), size);
  expect(size).toHaveBeenCalledTimes(1);
  told();
  told();
  expect(size).toHaveBeenCalledTimes(1);
  expect(frames.size).toBe(1);
  frames.forEach(f => f());
  expect(size).toHaveBeenCalledTimes(2);
  told();
  stop();
  expect(disconnect).toHaveBeenCalled();
  expect(frames.has(id)).toBe(false);
});
