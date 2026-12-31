// The caves' scenes on the page (docs/CAVES.md "Scenes"): during a cinematic (caves/state.ts frozen()) his
// look stays where it was and any key or button skips it; the scene's own clock, its actors (cast/) and what it
// does to the view.
import { SCENE_TICKS } from '../../shared/caves/data';
import type { CavesState, CavesWire } from '../../shared/caves/state';
import { frozen } from '../../shared/caves/state';
import type { SceneDef } from '../../shared/caves/types';
import { TICK_HZ } from '../../shared/constants/core';
import { floorAt } from '../../shared/physics/collision';
import { KEY, MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import { tellDuel } from '../guards/specials/clock';
import { specialLights } from '../guards/specials/lights';
import type { Light } from '../render/lights';
import type { Frame } from '../play/state';
import { bars } from './cast/bars';
import { createGrit } from './grit';
import { castOf } from './cast';
import { createRest } from './cast/threat';
import { tellRock } from './rockfall/clock';
import { setParts } from '../guards/stage';
import type { Act, Show } from './cast/types';

/** What a scene changes of the frame before it is drawn. */
export type Eye = Pick<
  Frame,
  'dt' | 'me' | 'pov' | 'view' | 'pitch' | 'lens' | 'k' | 'third' | 'spy'
> &
  Partial<Pick<Frame, 'visible'>>;

export interface Stage {
  /** The keys the next step sends: `keys`, or in a cinematic nothing but a press of any key, as USE's. The look is held meanwhile. */
  keys(keys: number, look: { yaw: number; pitch: number }): number;
  /** Moves the scene the last snapshot plays on to this frame and puts the view where it has it; whether it is a cinematic's. */
  look(fr: Eye, now: CavesWire | undefined, world: World): boolean;
  /** The scene that plays, seconds from its start as look() left it: for its sounds (sfx/caves/). */
  now(): { kind: SceneDef['kind']; t: number } | undefined;
  /** The lights the scene brings, as look() left it. */
  lights(): readonly Light[];
  /** The scene's actors, as look() left it. */
  draw(show: Omit<Show, 't'>): void;
  destroy(): void;
}

/** The snapshots' clock is followed so fast (share of the gap a second), and taken at once when further off than this (s). */
const [FOLLOW, OFF] = [4, 0.3];
/** The frame draws the others a little behind the last snapshot: whom a scene had gone stays so for so long after it, seconds. */
const AFTER = 1;
/** How fast the lens goes to where the scene has it, a second. */
const LENS = 3;

/**
 * Him in a cinematic, which stops him in the middle of a stride, a leap or a dash: standing on the floor under him, his
 * weapon in hand (the user, 2026-12-30: no running on the spot while the guards threaten him).
 */
const stilled = (me: PlayerState, world: World): PlayerState => ({
  ...me,
  ...{ vx: 0, vy: 0, vz: 0, mode: MODE.GROUND, t: 0, dash: 0, tuck: 0, stun: 0, ground: true },
  y: me.ground ? me.y : floorAt(world, me.x, me.z, me.y),
});

/** Leaves out of the frame whom the scene has gone at `t`. */
const hide = (fr: Eye, { hides }: Act, t: number): void => {
  if (hides && fr.visible) {
    fr.visible = fr.visible.filter(p => !hides(t, p));
  }
};

export const createStage = (caves: CavesState): Stage => {
  const ac = new AbortController();
  const black = bars();
  const grit = createGrit();
  const rest = createRest(caves.def.scenes.find(s => s.kind === 'threat'));
  let pressed = false;
  let held: [yaw: number, pitch: number] | undefined;
  let on: { scene: number; act: Act; t: number } | undefined;
  /** The scene just over, and since when. */
  let past: { act: Act; t: number } | undefined;
  /** What a scene does to the lens of his own eyes, degrees: it goes on after it, till it is let go. */
  let gaze = 0;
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
      tellDuel(now?.chief, fr.dt);
      const scene = now && caves.def.scenes[now.scene];
      // Skipped or over, it lies there at once (the user, 2026-12-31).
      tellRock(now?.fell ? Infinity : undefined);
      rest(now, scene?.kind === 'threat', fr.visible ?? []);
      if (!scene) {
        if (on) {
          past = { act: on.act, t: 0 };
          on = undefined;
          black.show(false);
        }
        if (past) {
          hide(fr, past.act, Infinity);
          past = (past.t += fr.dt) < AFTER ? past : undefined;
        }
        gaze *= Math.exp(-LENS * fr.dt);
        if (Math.abs(gaze) > 0.05) {
          fr.lens = { ...fr.lens, fov: fr.lens.fov + gaze };
        }
        return false;
      }
      const at = now.t / TICK_HZ;
      if (on?.scene !== now.scene) {
        on = { scene: now.scene, act: castOf(scene, world), t: at };
      } else {
        on.t += fr.dt;
        const gap = at - on.t;
        // Over, it goes on by itself under the end screen: a ship does not stop in the air. Skipped, it is at its end at once.
        const over = now.t >= SCENE_TICKS[scene.kind];
        on.t +=
          Math.abs(gap) > OFF
            ? over
              ? Math.max(0, gap)
              : gap
            : over
              ? 0
              : gap * Math.min(1, fr.dt * FOLLOW);
      }
      const { act, t } = on;
      if (scene.seals) {
        tellRock(t);
      }
      const me = act.view && fr.me && stilled(fr.me, world);
      const view = act.view?.(t, me, fr.visible ?? []);
      act.direct?.(t, fr.visible ?? [], me);
      hide(fr, act, t);
      // Shut again at its end: `leave` stays on what it left behind, under the end screen.
      black.show(!!view && now.t < SCENE_TICKS[scene.kind]);
      if (view) {
        // Seen from outside, but his own body, which stands under them, still, is not drawn (k) unless the scene plays him.
        const his = me && act.self?.(t, me);
        Object.assign(fr, {
          pov: view.at,
          view: view.yaw,
          pitch: view.pitch,
          third: true,
          k: +!!his,
        });
        fr.me = his || me;
        fr.spy = undefined;
        gaze = 0;
        fr.lens = { ...fr.lens, roll: view.roll, fov: view.fov };
        return true;
      }
      if (act.lens && !fr.third && fr.me && !fr.me.down) {
        const { pov, view: yaw, pitch } = fr;
        const to = act.lens(t, { at: pov, yaw, pitch }, Math.hypot(fr.me.vx, fr.me.vz));
        gaze += (to - gaze) * (1 - Math.exp(-LENS * fr.dt));
        fr.lens = { ...fr.lens, fov: fr.lens.fov + gaze };
      }
      return false;
    },
    now: () => on && { kind: caves.def.scenes[on.scene].kind, t: on.t },
    lights() {
      const light = on?.act.light?.(on.t);
      return light ? [light] : specialLights();
    },
    draw(show) {
      on?.act.draw({ ...show, t: on.t });
      grit.draw(show);
    },
    destroy() {
      ac.abort();
      black.remove();
      setParts();
      tellDuel(undefined, 0);
      tellRock(undefined);
    },
  };
};
