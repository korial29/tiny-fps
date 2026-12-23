// The word over the page when a tactics match cannot start (the user, 2026-12-23: a clear error,
// never another map in its place): the lobby's and the conquest's, out of the tactics' chunk, which
// may be what did not load.

/** Seconds the word shows before the page goes back. */
export const LOST_SHOWN = 6;

/** What a failure tells the player: its own words when it is one of ours, never a browser's. */
export const wordOf = (e: unknown, ours: readonly string[], or: string): string =>
  e instanceof Error && ours.includes(e.message) ? e.message : or;

/** Shows `why` over `host`; returns what takes it away. */
export const tellLost = (host: HTMLElement, why: string): (() => void) => {
  const el = document.createElement('div');
  el.setAttribute('role', 'alert');
  el.style.cssText =
    'position:fixed;inset:0;z-index:9;display:grid;place-content:center;padding:24px;' +
    'background:#0b0d12;color:#fff;font:18px/1.5 system-ui;text-align:center';
  const title = document.createElement('strong');
  title.textContent = 'NO MATCH';
  title.style.fontSize = '32px';
  const text = document.createElement('span');
  text.textContent = `${why}.`;
  el.append(title, text);
  host.append(el);
  return () => el.remove();
};
