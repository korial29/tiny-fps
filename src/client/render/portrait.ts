import { FOV_DEG } from './constants';
import { MODE } from '../../shared/types';
import { ROLE } from '../../shared/kit';
import type { PlayerState } from '../../shared/types';
import type { Effects } from '../play/effects';
import type { Vec3 } from '../mesh';
import { HUNTER_GEAR } from '../soldier/data/hunter';
import type { Look, Runner } from '../soldier/types';
import type { Offscreen } from './targets';
import type { Session } from './state';
import { HEAD, HUNTER_FRAME, PICTURE_MIN, PORTRAIT } from './shots';
import type { Shot } from './shots';
import type { Renderer } from './types';
import { arms } from '../weapons/kit';

/** What portrait() takes from createRenderer: the canvas and its size, the session, the targets and the frame. */
export interface PortraitEnv {
  canvas: HTMLCanvasElement;
  size: () => [number, number];
  S: Session;
  T: Offscreen;
  sunDir: Vec3;
  frame: Renderer['frame'];
  /** Whether a look can be drawn without a long build (late/wardrobe.ts), which it then queues. */
  posable: (id: number, build: number, color: string, look?: Look, face?: boolean) => boolean;
}

/** The pictures to fence (fenceNext()), and each fenced picture's test of its fence. */
const toFence = new WeakSet<HTMLCanvasElement>();
const fences = new WeakMap<HTMLCanvasElement, () => boolean>();

/**
 * The next picture into `into` gets a fence after its draws: settled() tells, without waiting,
 * when the GPU has drawn it, so that its pixels are read back with no stall (play/radio.ts).
 */
export const fenceNext = (into: HTMLCanvasElement) => toFence.add(into);

/** Whether the GPU has drawn the last fenced picture into `into` (true with no fence). */
export const settled = (into: HTMLCanvasElement) => {
  const done = fences.get(into)?.() ?? true;
  if (done) {
    fences.delete(into);
  }
  return done;
};

/** A fence on what `gl` was given so far: a test, true once the GPU is through it (or the context is lost). */
const fenceOf = (gl: WebGL2RenderingContext | null) => {
  const sync = gl?.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!gl || !sync) {
    return () => true;
  }
  gl.flush();
  let done = false;
  return () => {
    if (
      !done &&
      (gl.isContextLost() || gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.SIGNALED)
    ) {
      done = true;
      gl.deleteSync(sync);
    }
    return done;
  };
};

export const createPortrait = ({
  canvas,
  size,
  S,
  T,
  sunDir,
  frame: draw,
  posable,
}: PortraitEnv) => {
  /**
   * The runner each picture last showed, its look (`key`), where he stands and when it was drawn
   * (performance.now(), s): drawn again with the same look, the same runner moves on by the time
   * since, so the menu's character breathes and blinks on as in a match.
   */
  const posed = new WeakMap<
    HTMLCanvasElement,
    { key: string; r: Runner; model: PlayerState; at: number }
  >();
  return (
    into: HTMLCanvasElement,
    p: PlayerState,
    build: number,
    color: string,
    look?: Look,
    inputShot: Shot = PORTRAIT,
  ) => {
    const card = into.getContext('2d');
    if (S.lost || !card || !size()[1]) {
      return false;
    }
    // In a match its pieces come first, a slice a frame: the caller asks again.
    if (!posable(p.id, build, color, look, inputShot === HEAD)) {
      return false;
    }
    if (look?.role === ROLE.HUNTER) {
      arms.warmHunterPicture(look);
    }
    const shot =
      look?.role === ROLE.HUNTER && !inputShot.framed
        ? { ...inputShot, ...HUNTER_FRAME }
        : inputShot;
    // A runner of his own, with the player's id (his face and hair), standing still far above the map.
    const [crowd, worn, styled] = [S.runners, S.builds, S.looks];
    [S.runners, S.builds, S.looks] = [
      new Map(),
      new Map([[p.id, build]]),
      new Map([[p.id, look ?? {}]]),
    ];
    // The sun on one side of him and the camera on the same one, nearer his front: no glare off the chest.
    const face = Math.atan2(-sunDir[0], -sunDir[2]) + shot.sun;
    const key = `${p.id} ${build} ${color} ${JSON.stringify(look ?? {})} ${JSON.stringify(shot)}`;
    const at = performance.now() / 1000;
    const kept = posed.get(into);
    const again = kept?.key === key;
    // He stands where he was first drawn: the player moving under the menu does not walk him.
    const model: PlayerState = again
      ? kept.model
      : {
          ...p,
          ...{ y: shot.y, vx: 0, vy: 0, vz: 0, yaw: face + (shot.spin ?? 0), pitch: 0 },
          ...{ mode: MODE.GROUND, t: 0 },
          ...{ down: 0, stun: 0, swing: 0, ev: 0, fall: 0, held: 0 },
          // Empty handed.
          ...{
            ammo: -1,
            blade: false,
            wield: false,
            rail: -1,
            rifle: -1,
            railed: false,
            rifled: false,
            flak: -1,
            flaked: false,
          },
          // The Hunter's picture shows all he can find, carried, the hands free (the fists:
          // nothing in hand): his weapons are on him only once found (soldier.ts).
          ...(look?.role === ROLE.HUNTER && HUNTER_GEAR),
          ...shot.hold,
        };
    // Ready to fight, as he stands in a match (the user, 2026-12-21); a head alone is at ease, the
    // arms down, the xeno's threatening (menace()).
    const r = again ? kept.r : arms.createRunner(model, undefined, build, look ?? {}, !!shot.calm);
    posed.set(into, { key, r, model, at });
    if (!again) {
      r.noCigar = shot.noCigar;
      r.menace = !!shot.calm && look?.role === ROLE.XENO;
    }
    S.runners.set(p.id, r);
    const [a, d] = [face + shot.turn, shot.away];
    const eye: Vec3 = [
      model.x - Math.sin(a) * d + Math.cos(a) * shot.side,
      shot.y + shot.eye,
      model.z - Math.cos(a) * d - Math.sin(a) * shot.side,
    ];
    if (look?.bare) {
      // His face to the viewer (the user, 2026-12-23), already turned on the first picture.
      r.viewer = eye;
      r.dt = again ? r.dt : 0.6;
    }
    const lens = { fov: shot.fov - FOV_DEG, roll: 0, lines: 0 } as Effects;
    // A picture, not the view: never through the xeno's eyes.
    const shoot = () => {
      const saw = S.seeing;
      S.seeing = false;
      draw(eye, a + Math.PI, 0, [model], new Map([[p.id, color]]), lens, []);
      S.seeing = saw;
    };
    // Drawn at the card's size (a small one, as a haircut's, at PICTURE_MIN pixels high), within
    // the screen: its targets and the screen's bottom left corner, which the next frame paints over.
    // The loading screen draws pictures before any frame has sized the canvas.
    const [sw, sh] = size();
    if (canvas.width != sw || canvas.height != sh) {
      canvas.width = sw;
      canvas.height = sh;
    }
    // The pixel mode draws him at his card's art size (an art pixel to ART CSS pixels, as the match's),
    // blown up into the card's size (or what of it the screen holds) in square blocks.
    const art = T.picture?.(
      into.clientWidth || into.width / devicePixelRatio,
      into.clientHeight || into.height / devicePixelRatio,
      into.width,
    );
    const fit = art
      ? Math.min(1, canvas.width / into.width, canvas.height / into.height)
      : Math.min(
          Math.max(1, PICTURE_MIN / into.height),
          canvas.width / into.width,
          canvas.height / into.height,
        );
    const [pw, ph] = [Math.floor(into.width * fit), Math.floor(into.height * fit)];
    const sized = art ? `${art.size.join('x')} in ${pw}x${ph}` : `${pw}x${ph}`;
    const frame = T.swap(T.asides.get(sized));
    if (art) {
      [T.low, T.art, T.at] = [art.low, art.art, [0, 0, pw, ph]];
    }
    S.poseAt = art?.size ?? [pw, ph];
    // A new runner twice: the first frame makes him, the second draws him settled. One drawn again
    // once, moved on by the time since (a tenth of a second at most). High as he is, no orbit.
    S.posing = true;
    S.poseDt = again ? Math.min(0.1, Math.max(0, at - kept.at)) : 0;
    shoot();
    if (!again) {
      shoot();
    }
    S.posing = false;
    S.poseDt = 0;
    S.poseAt = undefined;
    T.asides.set(sized, T.swap(frame));
    [S.runners, S.builds, S.looks] = [crowd, worn, styled];
    // GL counts rows from the bottom, the 2D canvas from the top.
    // Its blocks kept square: no smoothing where the screen held less than the card.
    card.imageSmoothingEnabled = !art;
    card.drawImage(canvas, 0, canvas.height - ph, pw, ph, 0, 0, into.width, into.height);
    if (toFence.delete(into)) {
      fences.set(into, fenceOf(canvas.getContext('webgl2')));
    }
    return true;
  };
};
