// The faction's mentor's portrait, cut from his picture (data.ts): beside a briefing's words, and on the radio of
// the caves' match.
import { decode } from '../../art';
import { COMM } from '../../../src/client/hud/format';
import { loadStory } from '../story/load';
import { ADVISORS, PORTRAIT } from './data';

/** Paints the portrait of `role`'s mentor on `canvas` (PORTRAIT square) once its picture is in; whether it could. */
export const paintPortrait = async (canvas: HTMLCanvasElement, role: number): Promise<boolean> => {
  const { art, at } = ADVISORS[role];
  const {
    pick,
    STORY_KEYS,
    size: [w, h],
  } = await loadStory(art);
  const g = canvas.getContext('2d');
  if (!g || !pick) {
    return false;
  }
  const img = g.createImageData(w, h);
  img.data.set(decode(pick, STORY_KEYS));
  g.putImageData(img, -at[0], -at[1]);
  return true;
};

/** His face as the game's radio shows one (COMM square); nothing when his picture does not come. */
export const radioFace = async (role: number): Promise<HTMLCanvasElement | undefined> => {
  const [from, to] = [PORTRAIT, COMM].map(size => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    return c;
  });
  if (!(await paintPortrait(from, role))) {
    return undefined;
  }
  to.getContext('2d')?.drawImage(from, 0, 0, COMM, COMM);
  return to;
};
