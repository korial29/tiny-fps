// The caves' scenes on the page (docs/CAVES.md "Scenes"): during a cinematic (caves/state.ts frozen()) his
// look stays where it was and any key or button skips it; the scene's own clock, its actors (cast/) and what it
// does to the view.
import type { CavesState, CavesWire } from '../../shared/caves/state';
import { frozen } from '../../shared/caves/state';
import type { SceneDef } from '../../shared/caves/types';
import { TICK_HZ } from '../../shared/constants/core';
import { KEY } from '../../shared/types';
import type { World } from '../../shared/world';
import type { Frame } from '../play/state';
import { bars } from './cast/bars';
import { castOf } from './cast';
import type { Act, Show } from './cast/types';

/** What a scene changes of the frame before it is drawn. */
export type Eye = Pick<
  Frame,
  'dt' | 'me' | 'pov' | 'view' | 'pitch' | 'lens' | 'k' | 'third' | 'spy'
>;

export interface Stage {
  /** The keys the next step sends: `keys`, or in a cinematic nothing but a press of any key, as USE's. The look is held meanwhile. */
  keys(keys: number, look: { yaw: number; pitch: number }): number;
  /** Moves the scene the last snapshot plays on to this frame and puts the view where it has it; whether it is a cinematic's. */
  look(fr: Eye, now: CavesWire | undefined, world: World): boolean;
  /** The scene that plays, seconds from its start as look() left it: for its sounds (sfx/caves/). */
  now(): { kind: SceneDef['kind']; t: number } | undefined;
  /** The scene's actors, as look() left it. */
  draw(show: Omit<Show, 't'>): void;
  destroy(): void;
}

/** The snapshots' clock is followed so fast (share of the gap a second), and taken at once when further off than this (s). */
const [FOLLOW, OFF] = [4, 0.3];
/** How fast the lens goes to where the scene has it, a second. */
const LENS = 3;

export const createStage = (caves: CavesState): Stage => {
  const ac = new AbortController();
  const black = bars();
  let pressed = false;
  let held: [yaw: number, pitch: number] | undefined;
  let on: { scene: number; act: Act; t: number; fov: number } | undefined;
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
    look(fr, now, world) {
      const scene = now && caves.def.scenes[now.scene];
      if (!scene) {
        if (on) {
          on = undefined;
          black.show(false);
        }
        return false;
      }
      const at = now.t / TICK_HZ;
      if (on?.scene !== now.scene) {
        on = { scene: now.scene, act: castOf(scene, world), t: at, fov: 0 };
      } else {
        on.t += fr.dt;
        const gap = at - on.t;
        on.t += Math.abs(gap) > OFF ? gap : gap * Math.min(1, fr.dt * FOLLOW);
      }
      const { act, t } = on;
      const view = act.view?.(t);
      black.show(!!view);
      if (view) {
        // Seen from outside, but his own body is not drawn (k): it stands under them, still.
        Object.assign(fr, { pov: view.at, view: view.yaw, pitch: view.pitch, third: true, k: 0 });
        fr.spy = undefined;
        fr.lens = { ...fr.lens, roll: view.roll, fov: view.fov };
        return true;
      }
      if (act.lens && !fr.third && fr.me && !fr.me.down) {
        const { pov, view: yaw, pitch } = fr;
        const to = act.lens(t, { at: pov, yaw, pitch }, Math.hypot(fr.me.vx, fr.me.vz));
        on.fov += (to - on.fov) * (1 - Math.exp(-LENS * fr.dt));
        fr.lens = { ...fr.lens, fov: fr.lens.fov + on.fov };
      }
      return false;
    },
    now: () => on && { kind: caves.def.scenes[on.scene].kind, t: on.t },
    draw(show) {
      on?.act.draw({ ...show, t: on.t });
    },
    destroy() {
      ac.abort();
      black.remove();
    },
  };
};
