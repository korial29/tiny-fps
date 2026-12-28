// Which sounds are heard when there are too many, and how far the ones that must be noticed carry
// (data.ts). No Web Audio: audio.ts asks before it starts a source.
import { PRESENCE } from './data';
import type { Presence } from './data';

/** A sound playing: which (an index into the layers; none for a voice), and how loud it is heard. */
export interface Playing {
  id?: number;
  vol: number;
  src: { stop(): void };
}

/** Sounds playing at once: past it the quietest goes. */
const VOICES = 24;

/**
 * The dB to add to a sound placed `d` metres off so that it is heard along `heard` (Presence.heard),
 * through a panner that takes the inverse law off it past `near` metres; -Infinity past its last.
 */
export const fadeOf = (heard: Presence['heard'], d: number, near: number): number => {
  const k = heard.findIndex(([m]) => m > d);
  if (k < 0) {
    return -Infinity;
  }
  const [b, a] = [heard[k], heard[k - 1] ?? [0, heard[k][1]]];
  const level = a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0]);
  return level + 20 * Math.log10(Math.max(d, near) / near);
};

/**
 * The dB to add to the sound `id` placed `d` metres off so that it is heard as its own fade says,
 * through a panner that takes the inverse law off it past `near` metres. 0 without a fade.
 */
export const carry = (id: number, d: number, near: number): number => {
  const heard = PRESENCE[id]?.heard;
  return heard ? fadeOf(heard, d, near) : 0;
};

/**
 * Makes room among `voices` for a sound `id` heard at `vol`: past its own cap the quietest of its
 * kind is stopped, else past VOICES the quietest of all. False when that one is the new one.
 */
export const admit = (voices: Set<Playing>, vol: number, id?: number): boolean => {
  const kin = [...voices].filter(v => v.id === id);
  const cap = id === undefined ? Infinity : (PRESENCE[id]?.voices ?? Infinity);
  const among = kin.length >= cap ? kin : voices.size >= VOICES ? [...voices] : [];
  if (among.length) {
    const q = among.reduce((a, v) => (v.vol < a.vol ? v : a));
    if (q.vol >= vol) {
      return false;
    }
    q.src.stop();
    voices.delete(q);
  }
  return true;
};
