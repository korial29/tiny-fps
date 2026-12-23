// The radio's faces as the HUD's screen shows them, through the radio itself (play/radio.ts): the
// line of a speaker is played and the face handed to the HUD is the picture.
import { createRadio } from '../../src/client/play/radio';
import type { RadioDeps } from '../../src/client/play/radio';
import type { Cam, Fly } from '../shots-types';
import { color, h, w } from './config';
import { rd, world } from './scene';
import { st } from './state';

let face: CanvasImageSource | undefined;
const lines: { by: number; s: number }[] = [];
const make = () =>
  createRadio({
    world,
    hud: { comm: (_: string, __: number, ___: number, f?: CanvasImageSource) => (face = f) },
    taunts: { frame: () => lines.splice(0) },
  } as unknown as RadioDeps);
/** A radio that drew no one at load, its classes' tiles in: what a latecomer is shown on. */
const late = make();
await import('../../src/client/hud/cast-art');

/** The speaker's face, on the screen's own background, blown up to the picture's height. */
export const radioFace = (cam: Extract<Cam, { radio: true }> & Fly) => {
  const me = st.me!;
  world.ranked = st.rank !== undefined;
  const info = {
    id: me.id,
    name: '',
    team: 0,
    color,
    body: st.body,
    role: st.role,
    tone: cam.tone ?? 1,
    hair: cam.hair ?? 0,
    ...(st.rank !== undefined && { rank: st.rank }),
  };
  const colors = new Map([[me.id, color]]);
  const radio = cam.late ? late : make();
  if (!cam.late) {
    radio.warm({ ...me, id: -1 }, [me], [info], colors, rd);
  }
  face = undefined;
  lines.push({ by: me.id, s: 1 });
  // A tree from before 2026-12-23 takes the renderer and the own id too.
  (radio.frame as (...a: unknown[]) => void)(st.now, [me], [info], colors, new Map(), rd, -1);
  const into = document.createElement('canvas');
  [into.width, into.height] = [w, h];
  const g = into.getContext('2d')!;
  g.fillStyle = '#0c1218';
  g.fillRect(0, 0, w, h);
  g.imageSmoothingEnabled = false;
  if (face) {
    g.drawImage(face, (w - h) / 2, 0, h, h);
  }
  return into.toDataURL('image/png');
};
