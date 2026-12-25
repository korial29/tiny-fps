// A volley of the storm, or the shell's stones and balls, made few voices (Few, data.ts): the nearest
// alone, and a cap on those of a kind that sound together.
import type { Vec3 } from '../../../mesh';
import type { Audio } from '../../audio';
import { RATE } from '../../synth';
import { VOLLEY } from './data';
import type { Few } from './data';
import { bossSamples } from './render';

/** One playing: until when (s), how far, and what fades it out. */
interface Heard {
  end: number;
  far: number;
  cut(): void;
}

/** Plays the sound `next` gives for what happens `at` places at one moment `now` (s), the ear at `eye`. */
export const createVolley = (
  audio: Pick<Audio, 'play'>,
  next: () => number,
  random = Math.random,
  few: Few = VOLLEY,
) => {
  let heard: Heard[] = [];
  return (at: readonly Vec3[], eye: Vec3, now: number): void => {
    heard = heard.filter(h => h.end > now);
    const near = at
      .map(p => ({ p, far: Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]) }))
      .sort((a, b) => a.far - b.far)
      .slice(0, few.near);
    for (const { p, far } of near) {
      if (heard.length >= few.most) {
        const last = heard.reduce((a, h) => (h.far > a.far ? h : a));
        if (last.far <= far) {
          return;
        }
        last.cut();
        heard = heard.filter(h => h !== last);
      }
      const id = next();
      const rate = 1 + few.drift * (2 * random() - 1);
      const cut = audio.play(id, p, 0, rate);
      if (cut) {
        heard.push({ end: now + bossSamples(id).length / RATE / rate, far, cut });
      }
    }
  };
};
