// The caves' scenes on the page (docs/CAVES.md "Scenes"): during a cinematic (caves/state.ts frozen()) his
// look stays where it was and any key or button skips it; and where a scene's actors are drawn.
import type { CavesState, CavesWire } from '../../shared/caves/state';
import { frozen } from '../../shared/caves/state';
import type { SceneDef } from '../../shared/caves/types';
import { TICK_HZ } from '../../shared/constants/core';
import { KEY } from '../../shared/types';
import type { Out } from '../verts';

/** The actors of `scene`, `t` seconds in, into the frame's vertices: none yet (docs/CAVES.md, lot 4). */
export const drawActors = (_v: Out, _scene: SceneDef, _t: number): void => {};

export interface Stage {
  /** The keys the next step sends: `keys`, or in a cinematic nothing but a press of any key, as USE's. The look is held meanwhile. */
  keys(keys: number, look: { yaw: number; pitch: number }): number;
  /** The scene the last snapshot plays, if any, drawn. */
  draw(v: Out, now: CavesWire | undefined): void;
  destroy(): void;
}

export const createStage = (caves: CavesState): Stage => {
  const ac = new AbortController();
  let pressed = false;
  let held: [yaw: number, pitch: number] | undefined;
  const press = (e: Event) => {
    pressed ||= !!held && !(e as KeyboardEvent).repeat;
  };
  for (const type of ['keydown', 'mousedown']) {
    document.addEventListener(type, press, { signal: ac.signal, capture: true });
  }
  return {
    keys(keys, look) {
      if (!frozen(caves)) {
        if (held) {
          [look.yaw, look.pitch] = held;
          held = undefined;
        }
        return keys;
      }
      held ??= [look.yaw, look.pitch];
      [look.yaw, look.pitch] = held;
      const out = pressed ? KEY.USE : 0;
      pressed = false;
      return out;
    },
    draw(v, now) {
      const scene = now && caves.def.scenes[now.scene];
      if (scene) {
        drawActors(v, scene, now.t / TICK_HZ);
      }
    },
    destroy: () => ac.abort(),
  };
};
