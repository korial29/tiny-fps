import { roleOf } from '../../shared/kit';
import type { PlayerInfo, PlayerState } from '../../shared/types';
import type { build } from '../../shared/world';
import { ART_SIZE, paintTile } from '../hud/cast/tile';
import { pixelsOf } from '../hud/comm';
import { COMM } from '../hud/format';
import type { createHud } from '../hud/create';
import { faceShot } from '../render';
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
 * A face is a portrait: two scene draws, then its pixels read back, which waits on the GPU. Drawn in
 * the match, it made frames of 29 ms. So the 3D engine draws none once the match runs (the user,
 * 2026-12-23): the roster's faces are drawn at load (warm()), and whoever comes or changes later
 * shows his class's tile, the character screen's pixel art.
 */
export const createRadio = ({ world, hud, taunts }: RadioDeps) => {
  /** Each face drawn at load, for his look and colour. */
  const faces = new Map<string, HTMLCanvasElement>();
  /** Each class's tile, by ROLE, once its chunk is in (fetched as the match loads). */
  const tiles: (HTMLCanvasElement | undefined)[] = [];
  const ready = import('../hud/cast-art').then(
    ({ ART, ART_KEYS }) =>
      ART.forEach((picture, role) => {
        const tile = document.createElement('canvas');
        tile.width = tile.height = ART_SIZE;
        const g = tile.getContext('2d');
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

  return {
    /** The tiles are in, or never will be. */
    ready,
    /**
     * At load, before the match's first frame: the face of everyone in the roster but the own
     * player `me`, those not in `others` yet too (a portrait stands him elsewhere anyway).
     */
    warm(
      me: PlayerState,
      others: PlayerState[],
      roster: PlayerInfo[],
      colors: Map<number, string>,
      rd: Renderer,
    ) {
      for (const info of roster) {
        const color = colors.get(info.id);
        if (info.id == me.id || !color) {
          continue;
        }
        const p = others.find(o => o.id == info.id) ?? { ...me, id: info.id };
        // Armoured, helmet or not, as the match draws him (play/net.ts).
        const look = { ...lookOf(info), ...(world.ranked && { rank: info.rank ?? 1 }) };
        const face = document.createElement('canvas');
        face.width = face.height = COMM;
        if (rd.portrait(face, p, info.body ?? 0, color, look, faceShot(look.role, info.body))) {
          faces.set(keyOf(info, color), face);
          // Its pixels for the screen read now, not in the frame its first line begins.
          pixelsOf(face);
        }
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
