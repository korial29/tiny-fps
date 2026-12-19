// The anti-aliasing choice (the user, 2026-12-19): the Options tab's Display part, kept for the next
// visit; FXAA by default (render/aa/data.ts). `?aa=fxaa|msaa2|msaa4|smaa` forces one for the visit,
// not kept. `?aa=base` leaves the renderer as it was before the option (MSAA 4x in the classic
// render, none in the pixel mode): the perf harness passes it so its numbers hold.
import { AA_DEFAULT, AA_MODES } from '../render/aa/data';
import type { Aa } from '../render/aa/data';

const STORE = 'tiny-fps:aa';
/** The URL's word for the renderer's own default (no mode set). */
export const AA_BASE = 'base';

const isAa = (v: string | null): v is Aa => (AA_MODES as readonly (string | null)[]).includes(v);

/** Storage throws when blocked, or is absent: none then. */
const stored = () => {
  try {
    return localStorage.getItem(STORE);
  } catch {
    return null;
  }
};

/** The visit's forced mode (?aa=, `base` for none), then the kept one, else FXAA. */
const first = (): Aa | undefined => {
  const v = new URLSearchParams(globalThis.location?.search).get('aa');
  if (v === AA_BASE) {
    return undefined;
  }
  const kept = stored();
  return isAa(v) ? v : isAa(kept) ? kept : AA_DEFAULT;
};

let current = first();
const watchers = new Set<(aa: Aa) => void>();

/** The mode drawn: undefined for the renderer's own default (`?aa=base`). */
export const aa = () => current;

/** Sets the mode, keeps the choice and tells the watchers; a name not in AA_MODES is ignored. */
export const setAa = (next: Aa) => {
  if (!isAa(next)) {
    return;
  }
  current = next;
  try {
    localStorage.setItem(STORE, next);
  } catch {
    // Not kept.
  }
  watchers.forEach(w => w(next));
};

/** Calls `watch` on every change; returns the way to stop. */
export const onAa = (watch: (aa: Aa) => void) => {
  watchers.add(watch);
  return () => void watchers.delete(watch);
};
