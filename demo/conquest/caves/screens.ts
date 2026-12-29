// The caves' two pages in the conquest (docs/CAVES.md, 2026-12-28): the exile before them, which its
// button starts (and which a quit or a reload comes back to), and the promotion after them: his rank, the
// weapons and the armour it gives. The weapons are read from UNLOCKS, so that a change there shows here.
import { classKey } from '../../../src/client/profile/class';
import { WEAPON_NAMES, WORDS } from '../../../src/client/profile/data';
import { insigniaImg } from '../../../src/client/profile/insignia';
import { glyph } from '../../../src/client/hud/glyphs/svg';
import { ARM } from '../../../src/shared/protocol/arm';
import { ARMOR_STEPS, RANKS, UNLOCKS, XP_RANKS } from '../../../src/shared/rank/data';
import { rankOf } from '../../../src/shared/rank/ladder';
import { showPicture } from '../cinema/picture';
import type { Stage } from '../cinema/stage';
import { esc } from '../frame';
import { briefed } from '../narrator/briefed';
import type { Narrator } from '../narrator/narrator';
import type { Reading } from '../narrator/reading';
import { factionKey } from '../start';
import { loadStory, prefetchStory } from '../story/load';
import { EXILE_TEXT, GO, KEPT, PROMOTED, VETERAN } from './words';

/** The rank the caves give. */
const RANK = 2;
/** The insignia's pixels, 15 across, and how many times over they show. */
const SCALE = 6;

/** The glyphs of the weapons a rank-2 unlock may name, by its id (UNLOCKS). */
const GLYPHS: Readonly<Record<string, readonly number[]>> = {
  rifle: [ARM.RIFLE, ARM.GRENADE],
  shuriken: [ARM.SHURIKEN],
  harpoon: [ARM.HARPOON],
};

/** What the promotion tells of a profile: `gained` is absent when he comes back to the page later. */
export interface Rise {
  xp: number;
  gained?: number;
}

/** Whether the caves raised him: he was under rank 2 before them. */
export const raised = ({ xp, gained }: Rise): boolean =>
  gained === undefined ? rankOf(xp) == RANK : xp - gained < XP_RANKS[RANK - 1];

/** The ids (UNLOCKS) of the weapons class `role` gets at the caves' rank. */
export const armsOf = (role: number): string[] =>
  Object.entries(UNLOCKS[classKey(role)])
    .filter(([, at]) => at == RANK)
    .map(([id]) => id);

/** The narrator's reading of the exile. */
export const exileOf = (role: number): Reading => `exile-${factionKey(role)}`;

/**
 * The exile: the caves start on its button or a press. `again` starts the conquest over, for a faction
 * picked by mistake: nothing is lost yet, so nothing is asked, and the caves stay to be won.
 */
export const exileScreen = (
  stage: Stage,
  role: number,
  narrator: Narrator,
  start: () => void,
  again: () => void,
) => {
  // The arena's picture goes on: he is taken away from there.
  const art = `intro-${factionKey(role)}` as const;
  stage.own(
    showPicture(stage.frame, 'The Dictator judges the prisoners', () => loadStory(art), art),
  );
  const cut = briefed(stage, narrator, [exileOf(role)], EXILE_TEXT[role]);
  const go = cut(start);
  stage.actions.innerHTML = `<button type="button" class="primary" data-go>${GO.escape}</button><button type="button" data-again>${GO.again}</button>`;
  stage.next = go;
  stage.actions.querySelector('[data-go]')!.addEventListener('click', go);
  stage.actions.querySelector('[data-again]')!.addEventListener('click', cut(again));
};

/** One of the promotion's tiles: its picture, its name and a line under it. */
const tile = (kind: string, name: string, note: string, pic: Node | string): HTMLElement => {
  const el = document.createElement('li');
  el.className = kind;
  const box = document.createElement('span');
  box.className = 'pic';
  if (typeof pic == 'string') {
    box.innerHTML = pic;
  } else {
    box.append(pic);
  }
  el.append(box);
  el.insertAdjacentHTML('beforeend', `<strong>${esc(name)}</strong><em>${esc(note)}</em>`);
  return el;
};

/** The promotion: the rank, then what it gives, and the way on to the mentor. */
export const promotionScreen = (
  stage: Stage,
  role: number,
  rise: Rise,
  narrator: Narrator,
  onward: () => void,
) => {
  const up = raised(rise);
  const rank = rankOf(rise.xp);
  const key = classKey(role);
  const list = document.createElement('ul');
  list.className = 'promotion';
  const gain = rise.gained ? `+${rise.gained} XP` : `Rank ${rank}`;
  list.append(
    tile(
      'rank',
      RANKS[rank - 1].id,
      up ? `Promoted to rank ${rank}` : gain,
      insigniaImg(rank, SCALE),
    ),
  );
  const said: string[] = [];
  if (up) {
    for (const id of armsOf(role)) {
      const name = WEAPON_NAMES[key][id];
      list.append(tile('arms', name, 'New weapon', (GLYPHS[id] ?? []).map(a => glyph(a)).join('')));
      said.push(`the ${name.toLowerCase().replace('+', 'and')}`);
    }
    for (const [at, piece] of ARMOR_STEPS) {
      if (at == RANK && key != 'xeno') {
        const icon = document.createElement('img');
        icon.alt = '';
        list.append(tile('armour', WORDS.ARMOR[piece], WORDS.ARMOR_POINT, icon));
        said.push(`the ${WORDS.ARMOR[piece].toLowerCase()}`);
        // The icons' art is the character screen's lazy chunk (hud/inventory/).
        import('../../../src/client/hud/inventory/draw')
          .then(m => (icon.src = m.iconUrl(key, piece, true)))
          .catch(() => {});
      }
    }
  }
  stage.frame.append(list);
  stage.say(up ? [PROMOTED[role](RANKS[rank - 1].id), KEPT(said.join(' and '))] : [VETERAN]);
  // The mentor's welcome comes next.
  const next = `welcome-${factionKey(role)}` as const;
  narrator.load(next);
  prefetchStory(next);
  stage.actions.innerHTML = `<button type="button" class="primary" data-go>${GO.welcome}</button>`;
  stage.next = onward;
  stage.actions.querySelector('[data-go]')!.addEventListener('click', onward);
};
