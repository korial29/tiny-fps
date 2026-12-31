// The paper doll of the character screen (the user, 2026-12-19): in a ranked room (conquest), a
// framed slot per armour piece round the 3D figure, at the height of the part it covers and joined
// to it by a thin line, the piece's icon in full colour once the rank has it, a dark silhouette
// with a padlock and its rank before. The xeno wears no armour: no slots. Loaded on demand
// (hud/lobby.ts), laid over the picture in its grid cell.
import { ARMOR_STEPS } from '../../../shared/rank/data';
import { rankOf } from '../../../shared/rank/ladder';
import { HUNTER_FRAME } from '../../render/shots';
import type { Shot } from '../../render/shots';
import { classKey } from '../../profile/class';
import { WORDS } from '../../profile/data';
import { DOLL, ICON_SIDE, SLOT } from './data';
import type { Wearer } from './data';
import { HALF_SIDE, iconUrl } from './draw';

/**
 * Where a point of the body shows in the picture shot with `shot` (portrait(): the camera level,
 * `away` metres off, `eye` metres over the feet, a vertical field of `fov` degrees): `top` its
 * height from the picture's top, a percentage of the picture's height; `across` its offset from
 * the middle, in percentages of the picture's height too (the field is vertical, so a metre spans
 * the same pixels across as up), which the slots add to half the width.
 */
export const anchorOf = (shot: Pick<Shot, 'eye' | 'away' | 'fov'>, y: number, x: number) => {
  const half = shot.away * Math.tan((shot.fov * Math.PI) / 360);
  return { top: (0.5 - (y - shot.eye) / (2 * half)) * 100, across: (x / (2 * half)) * 100 };
};

const { BG, EDGE, GOLD, GLOW, ACCENT, LIT, SIZE, INSET, SHORT } = SLOT;

/**
 * The icon's side (--i) and the slot's (--s), in the layer's container units: the icon at a whole
 * multiple of its canvas, as pixel art stays crisp only at integer scales.
 */
const SIDES =
  `--i:clamp(${ICON_SIDE}px,round(down,calc(${SIZE.SHARE}cqh - ${SIZE.PAD}px),${ICON_SIDE}px),${ICON_SIDE * SIZE.MAX}px);` +
  `--s:calc(var(--i) + ${SIZE.PAD}px)`;

/** The picture's height (px) from which the full icon fits in its share: below it, the halved icon. */
const FULL = Math.ceil(((ICON_SIDE + SIZE.PAD) * 100) / SIZE.SHARE);

/** The layer's styles, its own: the screen that loads this chunk names none of them. */
const CSS =
  `.dl{grid-area:pic;position:relative;min-height:0;container-type:size;pointer-events:none;${SIDES}}` +
  `.sl{position:absolute;box-sizing:border-box;width:var(--s);height:var(--s);display:grid;place-items:center;pointer-events:auto;outline:none;` +
  `border:2px solid ${EDGE};border-radius:6px;background:radial-gradient(#16202a,${BG});box-shadow:inset 0 3px 8px #000a}` +
  `.sl.on{border-color:${GOLD};box-shadow:inset 0 0 12px ${GLOW}33,0 0 10px ${GLOW}55}` +
  `.sl:hover,.sl:focus-visible{border-color:${ACCENT};box-shadow:0 0 0 1px ${ACCENT},inset 0 0 12px ${ACCENT}33}` +
  `.sl img{width:var(--i);height:var(--i);image-rendering:pixelated}.sl .h{display:none}` +
  `@container (height<${FULL}px){.sl,.ln{--i:${HALF_SIDE}px;--s:calc(var(--i) + ${SIZE.PAD}px)}.sl .f{display:none}.sl .h{display:block}}` +
  `.ln{position:absolute;height:0;border-top:1px solid ${EDGE};filter:drop-shadow(0 1px 0 #0c0f13aa)}.ln.on{border-color:${GOLD}}` +
  `.ln::after{content:"";position:absolute;top:-3px;width:5px;height:5px;border-radius:50%;background:${EDGE}}.ln.on::after{background:${GLOW}}` +
  `.ln.l::after{right:-3px}.ln.r::after{left:-3px}` +
  `.n{position:absolute;top:calc(100% + 2px);left:50%;transform:translateX(-50%);padding:0 4px;border-radius:4px;background:#0b1117d9;white-space:nowrap;font:800 10px/1.4 system-ui,sans-serif;letter-spacing:.06em;color:#8d9aa7}` +
  // A short picture (a narrow screen's, over the panel): the rank beside the slot, on its line, as
  // the slots stand too close for it under them.
  // The slots closer round their icon too, or the helmet's lies over the chest plate's.
  `@container (max-height:${SHORT}px){.sl,.ln{--s:calc(var(--i) + ${SIZE.TIGHT}px)}.n{top:50%;left:calc(100% + 4px);transform:translateY(-50%)}.sl.r .n{left:auto;right:calc(100% + 4px)}}` +
  `.tp{position:absolute;z-index:2;top:50%;left:calc(100% + 8px);transform:translateY(-50%);display:none;gap:1px;padding:6px 10px;white-space:nowrap;` +
  `border:1px solid ${EDGE};border-radius:8px;background:#0b1117f2;font:600 12px/1.3 system-ui,sans-serif;color:#8d9aa7}.sl.r .tp{left:auto;right:calc(100% + 8px)}` +
  `.sl:hover .tp,.sl:focus .tp{display:grid}.tp b{font-size:13px;color:#fff}.on .tp b{color:${GOLD}}.on .tp i{color:${LIT}}.tp i{font-style:normal}`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const e = document.createElement(tag);
  e.className = cls;
  e.textContent = text;
  return e;
};

/**
 * The paper doll for `role` at `xp`, over a picture shot with `shot` (the character screen's
 * MENU_SHOT; the Hunter's own framing taken over it as portrait() does), as a fresh element to
 * lay in the picture's grid cell; undefined for a class that wears no armour (the xeno).
 */
export const dollSlots = (role: number, xp: number, shot: Shot): HTMLElement | undefined => {
  const key = classKey(role);
  if (key == 'xeno') {
    return undefined;
  }
  const who: Wearer = key;
  const frame = who == 'hunter' ? { ...shot, ...HUNTER_FRAME } : shot;
  const rank = rankOf(xp);
  const layer = el('div', 'dl');
  layer.setAttribute('role', 'list');
  layer.setAttribute('aria-label', 'Armour');
  layer.append(el('style', '', CSS));
  for (const [at, piece] of ARMOR_STEPS) {
    const owned = rank >= at;
    const spot = DOLL[who][piece];
    const { top, across } = anchorOf(frame, spot.y, spot.x);
    const side = spot.right ? 'r' : 'l';
    const lit = owned ? ' on' : '';
    // The line from the slot's inner edge to the part, a dot at its end.
    const line = el('i', `ln ${side}${lit}`);
    line.setAttribute('aria-hidden', 'true');
    line.style.top = `${top}cqh`;
    const anchor = `calc(50cqw + ${across}cqh)`;
    const edge = `calc(${INSET}px + var(--s))`;
    if (spot.right) {
      [line.style.left, line.style.right] = [anchor, edge];
    } else {
      [line.style.left, line.style.right] = [edge, `calc(50cqw - ${across}cqh)`];
    }
    const slot = el('div', `sl ${side}${lit}`);
    slot.dataset.piece = piece;
    slot.dataset.who = who;
    slot.tabIndex = 0;
    slot.setAttribute('role', 'listitem');
    const name = WORDS.ARMOR[piece];
    const when = owned ? `rank ${at}` : `Locked until rank ${at}`;
    slot.setAttribute('aria-label', `${name}, ${WORDS.ARMOR_POINT}, ${when}`);
    // Centred on the part's height, kept inside the picture.
    slot.style.top = `clamp(4px,calc(${top}cqh - var(--s) / 2),calc(100cqh - var(--s) - 18px))`;
    slot.style[spot.right ? 'right' : 'left'] = `${INSET}px`;
    // The full icon and the halved one: the styles show the one that fits.
    const icons = [false, true].map(half => {
      const img = el('img', half ? 'h' : 'f');
      img.src = iconUrl(who, piece, owned, half);
      img.alt = '';
      return img;
    });
    const tip = el('span', 'tp');
    tip.append(el('b', '', name), el('i', '', WORDS.ARMOR_POINT), el('span', '', when));
    slot.append(...icons, tip);
    if (!owned) {
      slot.append(el('span', 'n', `rank ${at}`));
    }
    layer.append(line, slot);
  }
  return layer;
};
