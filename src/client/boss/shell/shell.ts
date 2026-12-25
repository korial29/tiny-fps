// The Dictator's shell of stones as it is drawn (docs/BOSS.md "SHELL"; the user, 2026-12-25), and his
// balls of energy. The palace's chunk brings it (Decor.shell, palace/palace.ts) with its meshes
// made; no other map loads it, and out of his last phase it only looks at the phase.
import { GATHER, GATHER_WARN, RISE, RISE_SHOCK, SHOVE_WIND } from '../../../shared/boss/acts';
import { ACT } from '../../../shared/boss/data';
import { SPOTS } from '../../../shared/palace/data';
import { STONES } from '../../../shared/boss/stones';
import { TICK_HZ } from '../../../shared/constants/core';
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import type { Pieces } from '../../render/store';
import type { Out } from '../../verts';
import { createBlocks } from './blocks';
import { DIAL, LIGHT, OPEN, SHARDS, STAR } from './data';
import { tellShell } from './ear';
import { SHOVED, drawDial, drawFlow, drawHeart, drawShove, drawStar } from './gather';
import { drawOrbs } from './orbs';
import { kitOf } from './stone';
import { createTrack, since } from './track';
import type { Told } from './track';

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => x * x * (3 - 2 * x);

/** A match's drawer: `solids` first, what casts a shadow, as pieces of the store; then `glows`, with the frame's glowing vertices. */
export const createShell = (world: World) => {
  const arena = SPOTS.arena;
  const track = createTrack(world, arena);
  const blocks = createBlocks(kitOf()!, arena);
  blocks.flare = LIGHT.flare;
  const { light } = blocks;
  const heard = {
    ...{ track, arena, at: blocks.at },
    age: (born: number) => since(track.clock, born),
  };
  /** The light's strength, 0 to 1 (GATHER swells it), the warning's, and the shove's. */
  let [full, warn, push] = [0, 0, 0];

  /** The frame's time, s. */
  let at = 0;

  const tone = () => {
    const t = track.gathered();
    full = t < 0 ? 0 : ease(clamp(t / (GATHER - GATHER_WARN)));
    const left = GATHER - t;
    warn = t >= 0 && left < GATHER_WARN ? clamp((3 * (GATHER_WARN - left)) / GATHER_WARN) : 0;
    const told = track.pushed < 0 ? Infinity : since(track.clock, track.pushed);
    push =
      told < SHOVE_WIND
        ? 0.6 * (told / SHOVE_WIND)
        : told < SHOVE_WIND + SHOVED
          ? 1 - (told - SHOVE_WIND) / SHOVED
          : 0;
    // As an attack starts the light runs out into the balls.
    const from = t < 0 ? LIGHT.idle : LIGHT.from;
    for (let i = 0; i < 3; i++) {
      const calm = from[i] + (LIGHT.full[i] - from[i]) * full;
      const hot = calm + (LIGHT.warn[i] - calm) * warn;
      light[i] = hot + (LIGHT.shove[i] - hot) * push;
    }
    return told;
  };

  return {
    /** Reads the latest snapshot at the drawn clock `now` (s) and places the stones. */
    solids(pieces: Pieces, now: number, s: Told | undefined): void {
      if (!track.see(s, now)) {
        return;
      }
      at = now;
      const told = tone();
      const came = told - SHOVE_WIND;
      const jump =
        came >= 0 && came < SHOVED
          ? OPEN.shove * Math.sin((Math.PI * came) / SHOVED)
          : told < SHOVE_WIND
            ? -OPEN.draw * ease(told / SHOVE_WIND)
            : 0;
      blocks.draw(pieces, track, OPEN.gather * full * (1 - warn) + jump, now);
    },
    /** Appends what glows, seen from `eye`. */
    glows(out: Out, eye: Vec3): void {
      tellShell(heard, eye);
      if (!track.on) {
        return;
      }
      const shut = track.risen() - (RISE - RISE_SHOCK);
      if (track.act !== ACT.BROKEN && shut > 0) {
        const lit = clamp(shut / 20);
        const t = track.gathered();
        // In the warning the rays draw back in: it is about to go.
        const rays =
          t < 0
            ? 0
            : Math.sqrt(full) * (1 - 0.75 * clamp((t - GATHER + GATHER_WARN) / GATHER_WARN));
        const swollen = lit * Math.max(full, 0.5 * push, warn);
        drawHeart(out, arena, eye, swollen, light, rays, at);
        if (t >= 0) {
          drawDial(out, arena, warn ? 1 : t / (GATHER - GATHER_WARN), warn ? light : DIAL.on);
          drawFlow(out, t, arena, eye);
        }
      }
      const told = track.pushed < 0 ? Infinity : since(track.clock, track.pushed);
      if (told >= 0 && told < SHOVE_WIND + SHOVED) {
        drawShove(out, arena, told, LIGHT.shove);
      }
      for (let k = 0; k < STONES; k++) {
        const age = track.broke[k] < 0 ? Infinity : since(track.clock, track.broke[k]) / TICK_HZ;
        if (age >= 0 && age < Math.max(STAR.fly, SHARDS.hot)) {
          const { x, y, z } = blocks.at(k);
          drawStar(out, x, y, z, age, k, eye);
        }
      }
      drawOrbs(out, track, world, arena, eye);
    },
  };
};
export type Shell = ReturnType<typeof createShell>;
