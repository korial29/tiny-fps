import { PLAYER_H } from '../../shared/constants/core';
import type { PlayerState } from '../../shared/types';
import { hidden } from '../../shared/world';
import type { build } from '../../shared/world';
import type { Renderer } from '../render';
import { XENO_COLOR } from '../../shared/survival';
import { KIND } from '../../shared/survival/crawler/data';
import { insigniaImg } from '../profile/insignia';
import { glide, pinned, sizeOf } from '../hud/dom';
import { kindOf } from '../survival/crawler/kin';
import { unpile } from './piles/unpile';
import type { Placed } from './piles/unpile';

/**
 * The colour of the name over the player `id`: his own (`colors`), but a zombie's in the xenos'
 * red, its body in its victim's colours (the user, 2026-12-12, round 5).
 */
export const tagColor = (id: number, colors: ReadonlyMap<number, string>): string =>
  kindOf(id) === KIND.ZOMBIE ? XENO_COLOR : (colors.get(id) ?? '');

/** Pixels past the screen's edge a tag's anchor goes before it hides: over half a long name. */
const PAST = 120;

/** The name tags above the other players: one element each, in the match's shadow DOM. */
export const createTags = (
  screen: HTMLElement,
  names: () => Map<number, string>,
  colors: () => Map<number, string>,
  /** Each player's rank, from the roster: his insignia stands left of his name (the user, 2026-12-16). */
  ranks: () => Map<number, number> = () => new Map(),
  /**
   * The players with a health bar under their name, and their health at most: a conquest capital's
   * champion (the user, 2026-12-18: his health in view, in a gold frame).
   */
  bars: () => Map<number, number> = () => new Map(),
  /** Escort's VIP: a "VIP" tag before his name, and his bar in his colour rather than gold (vip/). */
  vip: () => number | undefined = () => undefined,
  /** The boss fought (boss/): no tag, his bar at the top has his name, and the two ran into each other. */
  boss: () => number | undefined = () => undefined,
) => {
  /** Tags above the others, by player id. */
  const tags = new Map<number, HTMLElement>();
  /** The fill of each bar shown, by player id, and the share it was last set to. */
  const fills = new Map<number, [el: HTMLElement, share: number]>();
  /** Each tag's size in pixels, measured once it shows after each label(). */
  const sizes = new Map<number, [w: number, h: number]>();
  const size = sizeOf(screen);
  const label = (id: number, el: HTMLElement) => {
    const r = ranks().get(id);
    fills.delete(id);
    sizes.delete(id);
    const vt = id === vip();
    const bar = bars().has(id) ? barOf(id, vt) : [];
    // A zombie or a crawler (no roster rank) has none.
    el.replaceChildren(
      ...(r ? [insigniaImg(r, 2, true)] : []),
      ...(vt ? [vipTag()] : []),
      names().get(id) ?? '',
      ...bar,
    );
    el.style.color = tagColor(id, colors());
  };
  /** The VIP's tag before his name. */
  const vipTag = () => {
    const el = document.createElement('span');
    el.className = 'vt';
    el.textContent = 'VIP';
    return el;
  };
  /** A champion's bar: a gold frame round his health's share, set each frame; the VIP's (`vt`) in his colour. */
  const barOf = (id: number, vt = false) => {
    const frame = document.createElement('span');
    const fill = document.createElement('span');
    frame.className = vt ? 'cb vb' : 'cb';
    frame.append(fill);
    fills.set(id, [fill, -1]);
    return [frame];
  };
  const tag = (id: number) => {
    let el = tags.get(id);
    if (!el) {
      tags.set(id, (el = pinned(document.createElement('b'))));
      label(id, el);
      screen.append(el);
    }
    return el;
  };
  return {
    tags,
    label,
    /** Puts each tag over its player, seen from `pov`; `gone` tells one down whose name is not shown (disintegrated by the strike, a fallen xeno in survival); `own` is the zombie of his own body as he watches it from outside (victim/death.ts): no name over it, it would run into the count and the wave at the top (the user, 2026-12-13). */
    frame(
      me: PlayerState | undefined,
      others: PlayerState[],
      pov: [number, number, number],
      rd: Renderer | undefined,
      world: ReturnType<typeof build>,
      gone: (id: number) => boolean,
      own?: number,
    ) {
      const seen = new Set<number>();
      const { w: sw, h: sh } = size;
      const shown: (Placed & { el: HTMLElement })[] = [];
      for (const p of others) {
        const top: [number, number, number] = [p.x, p.y + PLAYER_H + 0.3, p.z];
        // Behind a wall the tag would give the player away.
        // Nor is the tag of one `gone` shown.
        const spot =
          me &&
          p.id !== own &&
          p.id !== boss() &&
          !(p.down && gone(p.id)) &&
          !hidden(world, pov, top)
            ? rd?.project(...top)
            : undefined;
        const [x, y] = spot ? [spot[0] * sw, spot[1] * sh] : [0, 0];
        // One off the screen is not moved about out of sight.
        const at = spot && x > -PAST && x < sw + PAST && y > -PAST && y < sh + PAST;
        const el = tag(p.id);
        seen.add(p.id);
        el.toggleAttribute('hidden', !at);
        if (at) {
          const far = Math.hypot(p.x - pov[0], p.y - pov[1], p.z - pov[2]);
          const rank = bars().has(p.id) ? 1 : 0;
          shown.push({
            id: p.id,
            el,
            x,
            y,
            w: 0,
            h: 0,
            rank,
            far,
          });
          const fill = fills.get(p.id);
          const max = bars().get(p.id);
          if (fill && max) {
            const share = Math.max(0, Math.min(1, (p.down ? 0 : p.hp) / max));
            if (share !== fill[1]) {
              fill[1] = share;
              fill[0].style.width = share * 100 + '%';
            }
          }
        }
      }
      // Tags drawn over each other (far fighters close together): the first in priority keeps its
      // place, the others climb over it or hide (piles/unpile.ts). A size is read once a label.
      for (const t of shown) {
        const box = sizes.get(t.id) ?? [t.el.offsetWidth, t.el.offsetHeight];
        if (box[0] && !sizes.has(t.id)) {
          sizes.set(t.id, box);
        }
        [t.w, t.h] = box;
      }
      const lifts = unpile(shown);
      for (const t of shown) {
        const lift = lifts.get(t.id);
        t.el.toggleAttribute('hidden', lift === null);
        glide(t.el, t.x, t.y - (lift ?? 0));
      }
      for (const [id, el] of tags) {
        if (!seen.has(id)) {
          el.remove();
          tags.delete(id);
          fills.delete(id);
          sizes.delete(id);
        }
      }
    },
  };
};
