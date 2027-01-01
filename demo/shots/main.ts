// The page scripts/shots/ drives (never shipped): one renderer, one fixed-size canvas, and
// `window.shots` to place a camera and read the picture back. Built from the game's own renderer.
//
// Parameters:
//   cfg={...}   JSON: { map, role, body, color, set, w, h, move, kind }. `kind` (crawler, zombie)
//               draws the runner as survival draws that kind (src/client/survival/crawler/);
//               `latch` puts a crawler on his face from the reset, its lock running down; `feast`
//               a xeno on him, a metre on his right: the first-person cameras then look as
//               the victim's eyes do in a match (play/victim/). `role` puts one runner high over the map
//               (as turntable.html); without it the map is drawn empty. `set` is PlayerState fields.
//               `move` plays a pose-report move (src/client/pose/report/moves.ts) with the real
//               physics in its yard, which is then the map drawn: a vault, a slide, a climb.
//               `keys` plays a key script on the spot with the real weapon step (src/shared/gun.ts):
//               [[KEY name, from s, to s], ...] from the reset, held over that span, as a weapon's
//               cycle (["FIRE", 1, 2.5] draws a bow, holds it and looses at 2.5 s).
//               `zap` { foe }: a foe (another team's marine) that many metres ahead of the runner, and
//               while the runner's `zapping` is set his Tesla gun's bolt on him as a match draws it
//               `hits` instead fires the pistol (the laser rifle with `rifle`) at the foe: [second, metres to the right of his
//               middle as seen] each, with the flash, the splash, his jolt and the own kick
//               (the tracer, its lights, the hold growing over LINK_RAMP ticks, a branch's strike).
//               `pin` names a fixed pose laid over the runner (shots-pins.ts): a body posed for a
//               picture traced by scripts/art/.
//               `pixel` draws in the pixel-art mode (Renderer.pixel(), src/client/render/pixel/).
//
// window.shots:
//   reset(set?, speed?)       the runner back at his place; `speed` m/s makes him run on (0: on the spot)
//   fps(n)                    the fake clock's step, 1/n s (60 by default)
//   render(cam, steps)        `steps` frames of the clock's step on the fake clock, then the picture as a PNG data URL
//   cam is { orbit: { away, fov, deg, eye, at, zoom, level, aside } } round the runner (as the
//   turntable's views; `level` keeps the height of a played move's start; `aside` moves it and its
//   aim that many metres to his right),
//   or { eye: [x, y, z], at: [x, y, z], fov, turn } anywhere in the map; fov in degrees; `turn` plays
//   the first person's mouse script (TURNS) on that look;
//   or { fp: { pitch, fov, turn, sway, aim } }: his own eyes, his own body drawn as in a match (pitch in
//   radians). `turn` plays a fixed mouse script from the reset (TURNS: a flick left, one right, one
//   up, one down, each followed by a stop); `sway: false` draws the hands with no inertia on it;
//   `aim: [yaw, pitch]` (degrees, yaw positive to the left) turns the eye alone, his body posed on
//   the look still: a close-up on his hands as his own eyes see them.
//   `bare` leaves his own body out: the world alone, as a mask of the hands (scripts/shots/pops.mjs).
//   Any camera may add `fly: [right, up, ahead]`: a bomb tumbling in flight there, metres from the
//   runner's feet in his frame (as a ninja's in the air, beams/tracer.ts solids()), and
//   `then: [seconds, set]`: PlayerState fields set that long after the reset (a weapon switched),
//   `see` a vision on its frames and `fx` smoke bombs and explosions in a `zap` scene (shots-types.ts Fly).
// A fake clock (performance.now, Date.now) is advanced 1/60 s a frame by hand: every picture is the
// same from run to run, gaits never reset, and headless Chrome is not rushed by requestAnimationFrame.
import { HOLD, POSE } from '../../src/client/face/expression';
import { CH } from '../../src/client/face/features';
import { warmHunter } from '../../src/client/soldier/hunter';
import { ROLE } from '../../src/shared/kit';
import { DOM_SHOT } from '../shots-champion';
import type { Cam, Fly } from '../shots-types';
import { lay } from '../shots-marks';
import { SQUAD } from '../shots-squad';
import { ledAt } from '../shots-wave';
import { KIND, setKin } from '../shots-survival';
import { cfg, ROLES, color, w, h } from './config';
import { st, id, RISER, LEECH } from './state';
import { canvas, rd, champion, marks, world } from './scene';
import { reset, dress } from './reset';
import { step } from './step';
import { MENU_SHOT, MENU_ARMS } from './menu';
import { radioFace } from './radio';

reset(cfg.set);
setKin?.([
  ...(cfg.rise ? [{ id: RISER, kind: KIND?.ZOMBIE, of: id }] : []),
  ...(cfg.kind ? [{ id, kind: cfg.kind === 'zombie' ? KIND?.ZOMBIE : KIND?.CRAWLER }] : []),
  ...(cfg.latch ? [{ id: LEECH, kind: KIND?.CRAWLER }] : []),
  // As a room's roster tells him: whatever the last call does not name is no guard (survival/crawler/kin.ts).
  ...(cfg.guard ? [{ id, kind: KIND?.GUARD }] : []),
  ...(cfg.wave ? (cfg.squad ?? []).map((_, i) => ({ id: SQUAD + i, kind: KIND?.GUARD })) : []),
  ...(cfg.lead ? [{ id: SQUAD + ledAt(cfg), kind: KIND?.GUARD, chief: true }] : []),
] as never);

/** The character screen's picture last drawn (`portrait` cameras), kept from frame to frame. */
let picture: HTMLCanvasElement | undefined;

/** The faces a camera holds (Fly.says): the leader's on a syllable he leans on (assault/leader/speech.ts), and at rest. */
const SAYS = {
  open: [
    ...[CH.JAW, CH.GRIT, CH.SNEER, CH.TENSE].map((ch, i) => [ch, [1, 0.4, 0.3, 0.4][i]]),
    [CH.BROW_DOWN, 0.9],
  ],
  shut: POSE.NEUTRAL,
};

const shots = {
  reset,
  fps: (n: number) => {
    st.dt = 1 / n;
  },
  render: (cam: Cam & Fly, steps = 30) => {
    if (steps > 1) {
      if (cam.clock !== undefined) {
        st.now = 1000 * (cam.clock - steps * st.dt);
      }
      st.shipFrom = st.now;
    }
    st.shipRole = cam.fleet;
    HOLD.pose = cam.says && SAYS[cam.says];
    // Another character for this camera (Fly.as): the page's own when absent.
    const [as, his] = [
      cam.as?.role === undefined
        ? cfg.role === undefined
          ? undefined
          : (ROLES[cfg.role] ?? ROLE.MARINE)
        : ROLES[cam.as.role],
      cam.as?.body ?? cfg.body ?? 0,
    ];
    const cut = st.hair !== cam.hair || st.tone !== cam.tone;
    [st.hair, st.tone] = [cam.hair, cam.tone];
    if (as !== st.role || his !== st.body) {
      [st.role, st.body, st.rank, st.bare] = [as, his, cam.rank, cam.bare];
      if (st.role === ROLE.HUNTER) {
        warmHunter();
      }
      reset(...st.last);
    } else if (cam.rank !== st.rank || cam.bare !== st.bare || cut) {
      [st.rank, st.bare] = [cam.rank, cam.bare];
      dress();
    }
    if ('radio' in cam) {
      return radioFace(cam);
    }
    if ('portrait' in cam) {
      // The character screen's picture (hud/lobby.ts), drawn as it draws it: its frame and weapon.
      // A frame on (motion) is drawn into the same picture, whose runner lives on as in the menu.
      const on = steps === 1 && picture;
      const into = on || document.createElement('canvas');
      if (!on) {
        [into.width, into.height] = [w, h];
        picture = into;
      }
      const look = {
        role: st.role,
        body: st.body,
        ...(st.rank !== undefined && { rank: st.rank }),
        ...(st.hair !== undefined && { hair: st.hair }),
        ...(st.bare && { bare: true }),
      };
      for (let i = 0; i < steps * 4 && st.me; i++) {
        st.now += 1000 * st.dt;
        if (
          i >= (on ? 0 : steps) &&
          rd.portrait(into, st.me, st.body, color, look, { ...MENU_SHOT, ...MENU_ARMS[st.role!] })
        ) {
          break;
        }
      }
      return into.toDataURL('image/png');
    }
    if (steps > 1) {
      lay(marks, world, cam, w / h);
    }
    for (let i = 0; i < steps; i++) {
      step(cam);
    }
    return champion ? DOM_SHOT : canvas.toDataURL('image/png');
  },
};
(window as unknown as { shots: typeof shots }).shots = shots;
// The page is ready (the harness waits for this title) once the renderer is built and warm.
document.title = 'READY';
