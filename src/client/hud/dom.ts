/** Sets `el`'s text only when it changes, so an unchanged frame touches no DOM. */
export const set = (el: HTMLElement, text: string) =>
  el.textContent != text && (el.textContent = text);
