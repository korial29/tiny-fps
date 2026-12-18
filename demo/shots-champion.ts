// A `zap` scene's foe as a conquest capital's champion (cfg.zap.champion, the user, 2026-12-18):
// drawn in gold (Renderer.gild()), his name and health bar over him as a match's tags draw them
// (play/tags.ts), in the match's own styles (play/shell.ts), laid over the canvas. The picture is
// then the page's, not the canvas's: the harness takes it from the screen (run.mjs, DOM_SHOT).
import type { Renderer } from '../src/client/render';
import { createTags } from '../src/client/play/tags';
import { SHELL } from '../src/client/play/shell';
import { ROLE, kitOf } from '../src/shared/kit';
import type { PlayerState } from '../src/shared/types';
import type { build } from '../src/shared/world';

/** What render() returns for a picture the harness takes from the screen. */
export const DOM_SHOT = 'dom';

export const createChampion = (
  canvas: HTMLCanvasElement,
  rd: Renderer,
  world: ReturnType<typeof build>,
  id: number,
  rank: number,
  color: string,
) => {
  const host = document.createElement('div');
  host.style.cssText = `position:absolute;left:0;top:0;width:${canvas.style.width};height:${canvas.style.height};pointer-events:none`;
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = SHELL;
  // The match's layer alone, see-through: no canvas, crosshair nor counter of its own.
  const layer = root.querySelector('div')!;
  layer.replaceChildren();
  layer.style.background = 'none';
  document.body.append(host);
  (rd as Partial<Renderer>).gild?.(new Set([id]));
  const max = kitOf(ROLE.MARINE, world.def, rank).hp;
  const tags = createTags(
    layer,
    () => new Map([[id, 'Kenji (bot)']]),
    () => new Map([[id, color]]),
    () => new Map([[id, rank]]),
    () => new Map([[id, max]]),
  );
  return {
    /** His health at most, for the scene's share of it. */
    max,
    /** His tag over him, seen from `eye` by `me`: after the frame, whose view project() reads. */
    frame: (me: PlayerState | undefined, foe: PlayerState, eye: [number, number, number]) =>
      tags.frame(me, [foe], eye, rd, world, () => false),
  };
};
