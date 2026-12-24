// The mute choice kept between visits, and the Audio of a browser without Web Audio.
import type { Audio } from './audio';

const STORE = 'tiny-fps:muted';

/** A silent Audio when the browser has no Web Audio. */
export const silent = (): Audio => {
  let muted = false;
  return {
    unlock: () => {},
    ahead: () => [],
    bank: () => {},
    listen: () => {},
    play: () => {},
    loop: () => ({ set: () => {} }),
    say: () => {},
    speak: () => false,
    radio: () => {},
    load: () => {},
    loaded: Promise.resolve(),
    line: () => false,
    hush: () => {},
    menu: () => {},
    stage: () => {},
    hold: () => {},
    mute: on => {
      muted = on;
    },
    get muted() {
      return muted;
    },
    destroy: () => {},
  };
};

/** The mute choice of the last visit. Storage throws when blocked: no memory then. */
export const savedMute = (): boolean => {
  try {
    return localStorage.getItem(STORE) == '1';
  } catch {
    return false;
  }
};

/** Flips mute, remembers it, and returns the new state. */
export const toggleMute = (a: Audio): boolean => {
  a.mute(!a.muted);
  try {
    localStorage.setItem(STORE, a.muted ? '1' : '0');
  } catch {
    // Not remembered.
  }
  return a.muted;
};
