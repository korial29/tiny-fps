/** Sets `el`'s text only when it changes, so an unchanged frame touches no DOM. */
export const set = (el: HTMLElement, text: string) =>
  el.textContent != text && (el.textContent = text);

/** An element's size in pixels, kept up to date: reading clientWidth each frame could force a layout. */
export const sizeOf = (el: HTMLElement): { w: number; h: number } => {
  const size = { w: 0, h: 0 };
  const read = () => {
    [size.w, size.h] = [el.clientWidth, el.clientHeight];
  };
  read();
  new ResizeObserver(read).observe(el);
  return size;
};

/** Pins `el` to the top left corner, the place glide() counts from. */
export const pinned = <T extends HTMLElement>(el: T): T => {
  [el.style.left, el.style.top] = ['0', '0'];
  return el;
};

/**
 * Moves the pinned() `el` to (`x`, `y`) pixels from the corner, before its own `transform`. Never by
 * `left` and `top` for what moves each frame: each write there costs a layout. The HUD went from 117
 * layouts a second to 11 (2026-12-27, docs/PERFORMANCE.md).
 */
export const glide = (el: HTMLElement, x: number, y: number) => {
  // Tenths as the browser writes them back (12px, not 12.0px), so a still one is left alone.
  const at = `${Math.round(x * 10) / 10}px ${Math.round(y * 10) / 10}px`;
  if (el.style.translate !== at) {
    el.style.translate = at;
  }
};

/** Sets `el`'s custom property `name` only when it changes: each write has the browser work its style out again. */
export const vary = (el: HTMLElement, name: string, value: string) =>
  el.style.getPropertyValue(name) !== value && el.style.setProperty(name, value);
