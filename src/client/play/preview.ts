import { roleOf, ROLE } from '../../shared/kit';
import type { Choice, PlayerState } from '../../shared/types';
import type { build } from '../../shared/world';
import type { Controls } from './input';
import { HEAD, PORTRAIT } from '../render';
import type { Renderer } from '../render';
import type { createHud } from '../hud/create';
import { PREVIEW_HZ } from './constants';

/** What the menu's pictures read: the match's parts, and the own look and colours as they are when asked. */
export interface PreviewDeps {
  world: ReturnType<typeof build>;
  hud: ReturnType<typeof createHud>;
  ctl: Controls;
  /** The renderer, or none without WebGL2. */
  rd: Renderer | undefined;
  /** The choice the character picker makes: what the match sends to the host. */
  pick: (c: Choice & { body: number }) => void;
  picked: () => Choice & { body: number };
  colors: () => Map<number, string>;
  youId: () => number;
}

/**
 * The character picture of the menu and the haircut samples: drawn by the match's own renderer one
 * at a time between frames, so that the selectors stay responsive while they warm up.
 */
export const createPreview = ({
  world,
  hud,
  ctl,
  rd,
  pick,
  picked,
  colors,
  youId,
}: PreviewDeps) => {
  let previewActive = false;
  let previewJobs: (() => void)[] = [];
  let previewNext = 0;
  let headKey = '';
  /** What the live picture shows: the own id, colour and choice. */
  let drawn = '';
  /**
   * The menu's pictures waiting to be drawn, one per frame. frame() draws each before the view,
   * which then takes the canvas back: a picture drawn in a callback of its own after the frame
   * would be what the screen shows, the runner blinking over the game behind the menu.
   */
  const queuePreview = (draw: () => void) => {
    previewJobs.push(draw);
  };
  const avatar = hud.cast(pick, active => {
    previewActive = active;
    if (active) {
      previewNext = 0;
      hud.previewLoading(!!rd);
    }
  });
  return {
    /** Draws what is due of the menu's pictures, before the frame takes the canvas back. */
    frame(now: number, rd: Renderer, me: PlayerState) {
      const mine = !ctl.locked() && `${youId()}${colors().get(youId())}${JSON.stringify(picked())}`;
      /** Whether this frame drew the picture again: then no other picture waits its turn in it. */
      let posed = false;
      if (mine && previewActive && colors().has(youId()) && drawn === mine && now >= previewNext) {
        // Drawn: the renderer moves his runner on each frame (render.ts, posed), before this
        // frame takes the canvas back. At most PREVIEW_HZ: the menu's picture is small.
        // From the time it was due, not the frame's: at 60 frames a second every second one.
        previewNext = Math.max(previewNext, now - 1000 / PREVIEW_HZ) + 1000 / PREVIEW_HZ;
        const look = { ...picked(), role: roleOf(picked().role, world.def) };
        posed = rd.portrait(avatar, me, picked().body, colors().get(youId())!, look, PORTRAIT);
      } else if (
        mine &&
        previewActive &&
        colors().has(youId()) &&
        drawn !== mine &&
        !previewJobs.length
      ) {
        const color = colors().get(youId())!;
        const look = { ...picked(), role: roleOf(picked().role, world.def) };
        hud.previewLoading(true);
        queuePreview(() => {
          const current =
            !ctl.locked() && `${youId()}${colors().get(youId())}${JSON.stringify(picked())}`;
          if (!previewActive || current !== mine) {
            return;
          }
          if (rd!.portrait(avatar, me, picked().body, color, look, PORTRAIT)) {
            drawn = mine;
            hud.previewLoading(false);
          }
        });
      }
      if (mine && drawn === mine && previewActive && !world.def.helmets) {
        const color = colors().get(youId())!;
        const look = { ...picked(), role: roleOf(picked().role, world.def) };
        const hairKey = mine;
        if (
          hairKey !== headKey &&
          look.role !== ROLE.XENO &&
          look.role !== ROLE.HUNTER &&
          look.role !== ROLE.NINJA
        ) {
          headKey = hairKey;
          hud.heads().forEach((picture, hair) =>
            queuePreview(() => {
              const current =
                !ctl.locked() && `${youId()}${colors().get(youId())}${JSON.stringify(picked())}`;
              if (previewActive && current === mine) {
                rd!.portrait(picture, me, picked().body, color, { ...look, hair }, HEAD);
              }
            }),
          );
        }
      }
      if (previewActive && !posed) {
        previewJobs.shift()?.();
      }
    },
    /** Drops the pictures still waiting. */
    clear() {
      previewJobs = [];
    },
  };
};
