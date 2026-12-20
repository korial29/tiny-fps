import { ROLE, roleOf } from '../../shared/kit';
import type { PlayerInfo, PlayerState } from '../../shared/types';
import type { build } from '../../shared/world';
import { GLOW, LOOK, PALETTE, SIZES } from '../face/constants';
import { sprite } from '../face/sprite';
import { pixelsOf } from '../hud/comm';
import { COMM } from '../hud/format';
import type { createHud } from '../hud/create';
import { FACE } from '../render';
import type { Renderer } from '../render';
import type { createTaunts } from './taunt';

/** What the radio needs: the match's parts it reads and drives. */
export interface RadioDeps {
  world: ReturnType<typeof build>;
  hud: ReturnType<typeof createHud>;
  taunts: ReturnType<typeof createTaunts>;
}

/**
 * The radio: an ally's taunt, and the one of the enemy who fragged the own player, with the
 * speaker's face on the HUD's screen.
 *
 * A face is a portrait (two scene draws), and the first portrait builds the picture's targets (10
 * textures and 10 framebuffers): drawn in the frame of a line, one death made a 29 ms frame. So
 * the faces are drawn ahead: the roster's at load (warm()), then whoever comes later one a frame,
 * never in a frame where a line begins. A line whose face is not drawn yet waits a frame for it.
 */
export const createRadio = ({ world, hud, taunts }: RadioDeps) => {
  /** Each face on the radio, drawn once for his look and colour. */
  const faces = new Map<string, HTMLCanvasElement>();
  /** A portrait was drawn: the picture's targets are made. */
  let made = false;
  /** The roster and colours the list of faces to draw was made from. */
  let listed: PlayerInfo[] | undefined;
  let hued: Map<number, string> | undefined;
  /** The ids whose face is still to draw, in the roster's order. */
  let todo: number[] = [];
  /** The lines waiting for their speaker's face: who, and how long he speaks (s). */
  const waiting: { by: number; s: number }[] = [];

  const lookOf = (info: PlayerInfo) => ({
    tone: info.tone,
    hair: info.hair,
    role: roleOf(info.role, world.def),
  });
  const keyOf = (info: PlayerInfo, color: string) =>
    `${info.id}${color}${info.body}${JSON.stringify(lookOf(info))}`;

  /** The Hunter's face: his mask's sprite, no portrait (a 2D canvas, cheap in any frame). */
  const mask = (key: string) => {
    const face = document.createElement('canvas');
    const [w, h] = SIZES[LOOK.HUNTER];
    [face.width, face.height] = [w, h];
    const g = face.getContext('2d');
    if (g) {
      const image = g.createImageData(w, h);
      const pixels = new Uint32Array(image.data.buffer);
      sprite(GLOW, LOOK.HUNTER).forEach((c, i) => (pixels[i] = PALETTE[c]));
      g.putImageData(image, 0, 0);
      faces.set(key, face);
      pixelsOf(face);
    }
    return face;
  };

  /** The ids of the roster with a face to draw: everyone but the own player `me`. */
  const list = (roster: PlayerInfo[], colors: Map<number, string>, me: number) => {
    if (roster === listed && colors === hued) {
      return;
    }
    [listed, hued] = [roster, colors];
    todo = roster
      .filter(info => {
        const color = colors.get(info.id);
        return info.id != me && color && !faces.has(keyOf(info, color));
      })
      .map(info => info.id);
  };

  /** Draws the face of the first one listed who stands in `others`. */
  const next = (
    others: PlayerState[],
    roster: PlayerInfo[],
    colors: Map<number, string>,
    rd: Renderer,
  ) => {
    for (let i = 0; i < todo.length; i++) {
      const by = todo[i];
      const info = roster.find(q => q.id == by);
      const color = colors.get(by);
      if (!info || !color) {
        todo.splice(i--, 1);
        continue;
      }
      const p = others.find(o => o.id == by);
      if (!p) {
        continue;
      }
      todo.splice(i, 1);
      const key = keyOf(info, color);
      const look = lookOf(info);
      if (faces.has(key)) {
        continue;
      }
      if (look.role == ROLE.HUNTER) {
        mask(key);
        continue;
      }
      const face = document.createElement('canvas');
      face.width = face.height = COMM;
      if (rd.portrait(face, p, info.body ?? 0, color, look, FACE)) {
        faces.set(key, face);
        // Its pixels for the screen read now, not in the frame its first line begins.
        pixelsOf(face);
        made = true;
      }
      return;
    }
  };

  return {
    /**
     * At load, before the match's first frame: the face of everyone in the roster who stands in
     * `others`, and the picture's targets with them (a picture of the own player `me` when no
     * face made them), so no frame of the match builds them.
     */
    warm(
      me: PlayerState,
      others: PlayerState[],
      roster: PlayerInfo[],
      colors: Map<number, string>,
      rd: Renderer,
    ) {
      list(roster, colors, me.id);
      while (todo.some(id => others.some(o => o.id == id))) {
        next(others, roster, colors, rd);
      }
      const own = roster.find(q => q.id == me.id);
      const color = colors.get(me.id);
      if (!made && own && color) {
        const scratch = document.createElement('canvas');
        scratch.width = scratch.height = COMM;
        made = rd.portrait(scratch, me, own.body ?? 0, color, lookOf(own), FACE);
      }
    },
    /** Drawn before the frame, which then takes the canvas back. `me` is the own player's id. */
    frame(
      now: number,
      others: PlayerState[],
      roster: PlayerInfo[],
      colors: Map<number, string>,
      names: Map<number, string>,
      rd: Renderer | undefined,
      me: number,
    ) {
      let spoke = false;
      for (const { by, s } of taunts.frame(now / 1000, id => {
        const p = others.find(o => o.id == id);
        return p && [p.x, p.y, p.z];
      })) {
        spoke = true;
        const info = roster.find(p => p.id == by);
        const p = others.find(o => o.id == by);
        const color = colors.get(by);
        let face: HTMLCanvasElement | undefined;
        if (info && p && color && rd) {
          const key = keyOf(info, color);
          face = faces.get(key);
          if (!face && lookOf(info).role == ROLE.HUNTER) {
            face = mask(key);
          } else if (!face) {
            // Not drawn yet: first in the list, drawn in the next frame, and said then.
            list(roster, colors, me);
            todo = [by, ...todo.filter(id => id != by)];
            waiting.push({ by, s });
            continue;
          }
        }
        hud.comm(names.get(by) ?? '', info?.team ?? 0, s, face);
      }
      if (!rd) {
        return;
      }
      list(roster, colors, me);
      // One face a frame at most, and none in a frame that begins a line.
      if (!spoke && todo.length) {
        next(others, roster, colors, rd);
      }
      for (let i = 0; i < waiting.length; i++) {
        const { by, s } = waiting[i];
        const info = roster.find(q => q.id == by);
        const color = colors.get(by);
        const face = info && color ? faces.get(keyOf(info, color)) : undefined;
        // Said once his face is drawn, or with none once it cannot be (gone, or its draw failed).
        if (face || !todo.includes(by) || !others.some(o => o.id == by)) {
          waiting.splice(i--, 1);
          hud.comm(names.get(by) ?? '', info?.team ?? 0, s, face);
        }
      }
    },
  };
};
