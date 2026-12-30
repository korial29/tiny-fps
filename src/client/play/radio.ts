import { ROLE, roleOf } from '../../shared/kit';
import type { PlayerInfo, PlayerState } from '../../shared/types';
import type { build } from '../../shared/world';
import { ART_SIZE, paintTile } from '../hud/cast/tile';
import { pixelsOf } from '../hud/comm';
import { COMM } from '../hud/format';
import type { createHud } from '../hud/create';
import { faceShot } from '../render';
import { fenceNext, settled } from '../render/portrait';
import type { Renderer } from '../render';
import type { createTaunts } from './taunt';
import type { RadioCall } from './types';

/** The frames a face drawn at load waits for the GPU before its pixels are read all the same. */
const WAIT_MAX = 30;

/** What the radio needs: the match's parts it reads and drives. */
export interface RadioDeps {
  world: ReturnType<typeof build>;
  hud: ReturnType<typeof createHud>;
  taunts: ReturnType<typeof createTaunts>;
  /** One who speaks on the radio and is not in the match (RadioCall.look): his face is drawn at load with the others'. */
  guest?: RadioCall['look'];
}
/** The guest's id: no player's. */
const GUEST = -1;
/**
 * The number a guest's face is drawn from (its traits, eyes and hair colour: skin/head.ts, face/features.ts): the character screen's
 * of his class (hud/lobby.ts idOf()), so the pilot is the woman marine the player knows (the user, 2026-12-29).
 */
const known = (look: NonNullable<RadioCall['look']>) => 10 + (look.role ?? ROLE.MARINE);

/**
 * The radio: an ally's taunt, and the one of the enemy who fragged the own player, with the
 * speaker's face on the HUD's screen.
 *
 * A face is a portrait: two scene draws, then its pixels read back, which waits on the GPU. Drawn in
 * the match, it made frames of 29 ms. So the 3D engine draws none once the match runs (the user,
 * 2026-12-23): the roster's faces are drawn at load (warm()), and whoever comes or changes later
 * shows his class's tile, the character screen's pixel art.
 */
export const createRadio = ({ world, hud, taunts, guest }: RadioDeps) => {
  /** Each face drawn at load, for his look and colour. */
  const faces = new Map<string, HTMLCanvasElement>();
  /** Each class's tile, by ROLE, once its chunk is in (fetched as the match loads). */
  const tiles: (HTMLCanvasElement | undefined)[] = [];
  const ready = import('../hud/cast-art').then(
    ({ ART, ART_KEYS }) =>
      ART.forEach((picture, role) => {
        const tile = document.createElement('canvas');
        tile.width = tile.height = ART_SIZE;
        // In memory, as pixelsOf()'s: nothing to read back from the GPU.
        const g = tile.getContext('2d', { willReadFrequently: true });
        if (g) {
          paintTile(g, picture, ART_KEYS);
          pixelsOf(tile);
          tiles[role] = tile;
        }
      }),
    // Those who come later speak over an empty screen.
    () => {},
  );

  const lookOf = (info: PlayerInfo) => ({
    tone: info.tone,
    hair: info.hair,
    role: roleOf(info.role, world.def),
  });
  /** His rank is left out: promoted in the match, he keeps the face drawn at load. */
  const keyOf = (info: PlayerInfo, color: string) =>
    `${info.id}${color}${info.body}${JSON.stringify(lookOf(info))}`;

  /** The faces still to draw at load (step()), taken from the roster on its first call. */
  let queue: (() => [HTMLCanvasElement, string] | undefined)[] | undefined;
  let guestFace: HTMLCanvasElement | undefined;
  /** The face drawn last, its pixels read once the GPU is done with it, and the frames waited. */
  let pending: { face: HTMLCanvasElement; key: string; waited: number } | undefined;
  /** The faces of `roster` to draw, each a portrait into its own canvas when called. */
  const facesOf = (
    me: PlayerState,
    others: PlayerState[],
    roster: PlayerInfo[],
    colors: Map<number, string>,
    rd: Renderer,
  ) =>
    (guest
      ? [...roster, { ...guest, id: GUEST, name: '', team: 0, color: colors.get(me.id) ?? '' }]
      : roster
    ).flatMap(info => {
      const color = info.id === GUEST ? info.color : colors.get(info.id);
      if (info.id == me.id || !color) {
        return [];
      }
      const p =
        info.id === GUEST
          ? { ...me, id: known(info) }
          : (others.find(o => o.id == info.id) ?? { ...me, id: info.id });
      // Armoured, helmet or not, as the match draws him (play/net.ts).
      const look = { ...lookOf(info), ...(world.ranked && { rank: info.rank ?? 1 }) };
      return [
        () => {
          const face = document.createElement('canvas');
          face.width = face.height = COMM;
          // A fence after it (render/portrait.ts settled()): its pixels read once it is drawn.
          fenceNext(face);
          return rd.portrait(face, p, info.body ?? 0, color, look, faceShot(look.role, info.body))
            ? ([face, keyOf(info, color)] as [HTMLCanvasElement, string])
            : undefined;
        },
      ];
    });

  /**
   * One step of the faces drawn at load: the pixels of the last face read once the GPU has drawn
   * it (or WAIT_MAX frames on), else the next face drawn. True once all are in. Drawn all in one
   * frame, each face's pixels read back at once, the Highline tactics match's load froze 1.25 s in
   * that frame (Chromium, seed 457, 2026-12-23): the read waited on the GPU each time.
   */
  const step = (
    me: PlayerState,
    others: PlayerState[],
    roster: PlayerInfo[],
    colors: Map<number, string>,
    rd: Renderer,
    wait = true,
  ) => {
    queue ??= facesOf(me, others, roster, colors, rd);
    // As many faces a frame as the GPU keeps up with: a fence never reads signalled in the frame
    // it was set, so a browser draws one a frame; where it does (the frozen perf page,
    // demo/perf-freeze.ts), all of them in this one, as before.
    for (;;) {
      if (pending) {
        if (wait && !settled(pending.face) && ++pending.waited < WAIT_MAX) {
          return false;
        }
        // Its pixels for the screen read now, not in the frame its first line begins.
        pixelsOf(pending.face);
        faces.set(pending.key, pending.face);
        if (pending.key.startsWith(`${GUEST}`)) {
          guestFace = pending.face;
        }
        pending = undefined;
      }
      const next = queue.shift();
      if (!next) {
        return true;
      }
      const drawn = next();
      if (drawn) {
        pending = { face: drawn[0], key: drawn[1], waited: 0 };
      }
    }
  };

  return {
    /** The tiles are in, or never will be. */
    ready,
    /** The guest's face, once drawn. */
    guest: () => guestFace,
    /**
     * At load, before the match's first frame: the face of everyone in the roster but the own
     * player `me`, those not in `others` yet too (a portrait stands him elsewhere anyway). step()
     * draws one a frame, warm() all at once.
     */
    step,
    warm(
      me: PlayerState,
      others: PlayerState[],
      roster: PlayerInfo[],
      colors: Map<number, string>,
      rd: Renderer,
    ) {
      queue = undefined;
      while (!step(me, others, roster, colors, rd, false)) {
        // Each face drawn, then its pixels read at once.
      }
    },
    /** Says the lines that begin, each with its speaker's face. */
    frame(
      now: number,
      others: PlayerState[],
      roster: PlayerInfo[],
      colors: Map<number, string>,
      names: Map<number, string>,
    ) {
      for (const { by, s } of taunts.frame(now / 1000, id => {
        const p = others.find(o => o.id == id);
        return p && [p.x, p.y, p.z];
      })) {
        const info = roster.find(p => p.id == by);
        const color = colors.get(by);
        const face =
          info && ((color && faces.get(keyOf(info, color))) || tiles[roleOf(info.role, world.def)]);
        hud.comm(names.get(by) ?? '', info?.team ?? 0, s, face);
      }
    },
  };
};
