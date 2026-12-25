/**
 * Calls `size` now, then a frame after each change of `box`'s size; returns the stop. `size` changes
 * `box` itself (the map's height follows its width): done in the observer's own call, the browser had a
 * change left to tell and raised "ResizeObserver loop completed with undelivered notifications"
 * (on the way back from a won match, 2026-12-25).
 */
export const onResize = (box: HTMLElement, size: () => void): (() => void) => {
  let raf = 0;
  const seen = new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(size);
  });
  size();
  seen.observe(box);
  return () => {
    cancelAnimationFrame(raf);
    seen.disconnect();
  };
};
