import { PLAYER_H } from '../../shared/constants/core';
import type { PlayerState } from '../../shared/types';
import { hidden } from '../../shared/world';
import type { build } from '../../shared/world';
import type { Renderer } from '../render';
import { XENO_COLOR } from '../../shared/survival';
import { KIND } from '../../shared/survival/crawler/data';
import { insigniaImg } from '../profile/insignia';
import { kindOf } from '../survival/crawler/kin';

/**
 * The colour of the name over the player `id`: his own (`colors`), but a zombie's in the xenomorphs'
 * red, its body in its victim's colours (the user, 2026-12-12, round 5).
 */
export const tagColor = (id: number, colors: ReadonlyMap<number, string>): string =>
  kindOf(id) === KIND.ZOMBIE ? XENO_COLOR : (colors.get(id) ?? '');

/** The name tags above the other players: one element each, in the match's shadow DOM. */
export const createTags = (
  screen: HTMLElement,
  names: () => Map<number, string>,
  colors: () => Map<number, string>,
  /** Each player's rank, from the roster: his insignia stands left of his name (the user, 2026-12-16). */
  ranks: () => Map<number, number> = () => new Map(),
) => {
  /** Tags above the others, by player id. */
  const tags = new Map<number, HTMLElement>();
  const label = (id: number, el: HTMLElement) => {
    const r = ranks().get(id);
    // A zombie or a crawler (no roster rank) has none.
    el.replaceChildren(...(r ? [insigniaImg(r, 2, true)] : []), names().get(id) ?? '');
    el.style.color = tagColor(id, colors());
  };
  const tag = (id: number) => {
    let el = tags.get(id);
    if (!el) {
      tags.set(id, (el = document.createElement('b')));
      label(id, el);
      screen.append(el);
    }
    return el;
  };
  return {
    tags,
    label,
    /** Puts each tag over its player, seen from `pov`; `gone` tells one down whose name is not shown (disintegrated by the strike, a fallen xenomorph in survival); `own` is the zombie of his own body as he watches it from outside (victim/death.ts): no name over it, it would run into the count and the wave at the top (the user, 2026-12-13). */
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
      for (const p of others) {
        const top: [number, number, number] = [p.x, p.y + PLAYER_H + 0.3, p.z];
        // Behind a wall the tag would give the player away.
        // Nor is the tag of one `gone` shown.
        const at =
          me && p.id !== own && !(p.down && gone(p.id)) && !hidden(world, pov, top)
            ? rd?.project(...top)
            : undefined;
        const el = tag(p.id);
        seen.add(p.id);
        el.toggleAttribute('hidden', !at);
        if (at) {
          el.style.left = at[0] * 100 + '%';
          el.style.top = at[1] * 100 + '%';
        }
      }
      for (const [id, el] of tags) {
        if (!seen.has(id)) {
          el.remove();
          tags.delete(id);
        }
      }
    },
  };
};
