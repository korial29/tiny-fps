import { ROLE, roleOf } from '../../shared/kit';
import type { PlayerInfo, PlayerState } from '../../shared/types';
import type { build } from '../../shared/world';
import { FH, FW, GLOW, LOOK, PALETTE } from '../face/constants';
import { sprite } from '../face/sprite';
import { COMM } from '../hud/format';
import type { createHud } from '../hud/create';
import { FACE } from '../render';
import type { Renderer } from '../render';
import type { createTaunts } from '../taunt';

/** What the radio needs: the match's parts it reads and drives. */
export interface RadioDeps {
  world: ReturnType<typeof build>;
  hud: ReturnType<typeof createHud>;
  taunts: ReturnType<typeof createTaunts>;
}

/**
 * The radio: an ally's taunt, and the one of the enemy who fragged the own player, with the
 * speaker's face on the HUD's screen.
 */
export const createRadio = ({ world, hud, taunts }: RadioDeps) => {
  /** Each face on the radio, drawn once for his look and colour (a portrait costs two frames). */
  const faces = new Map<string, HTMLCanvasElement>();
  return {
    /** Drawn before the frame, which then takes the canvas back. */
    frame(
      now: number,
      others: PlayerState[],
      roster: PlayerInfo[],
      colors: Map<number, string>,
      names: Map<number, string>,
      rd: Renderer | undefined,
    ) {
      for (const { by, s } of taunts.frame(now / 1000, id => {
        const p = others.find(o => o.id == id);
        return p && [p.x, p.y, p.z];
      })) {
        const info = roster.find(p => p.id == by);
        const p = others.find(o => o.id == by);
        const color = colors.get(by);
        let face: HTMLCanvasElement | undefined;
        if (info && p && color && rd) {
          const look = { tone: info.tone, hair: info.hair, role: roleOf(info.role, world.def) };
          const key = `${by}${color}${info.body}${JSON.stringify(look)}`;
          face = faces.get(key);
          if (!face) {
            face = document.createElement('canvas');
            face.width = face.height = COMM;
            if (roleOf(info.role, world.def) == ROLE.HUNTER) {
              face.width = FW;
              face.height = FH;
              const g = face.getContext('2d');
              if (g) {
                const image = g.createImageData(FW, FH);
                const pixels = new Uint32Array(image.data.buffer);
                sprite(GLOW, LOOK.HUNTER).forEach((c, i) => (pixels[i] = PALETTE[c]));
                g.putImageData(image, 0, 0);
                faces.set(key, face);
              }
            } else if (rd.portrait(face, p, info.body ?? 0, color, look, FACE)) {
              faces.set(key, face);
            }
          }
        }
        hud.comm(names.get(by) ?? '', info?.team ?? 0, s, face);
      }
    },
  };
};
