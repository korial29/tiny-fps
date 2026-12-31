// The rank panel's weapon tiles (the user, 2026-12-31): every weapon of the class as its pixel art
// icon (art.ts), in the order of the ranks that give them, in colour once reached; before, greyed with
// its rank in the corner.
import { painted, pixelsOf } from '../../hud/inventory/pixels';
import type { Art } from '../../hud/inventory/pixels';
import { PANEL } from '../data';
import { WEAPON_ART } from './art';

/** A weapon whose icon is another's: the marine's katana is the ninja's. */
const SAME: Record<string, readonly [who: string, weapon: string]> = {
  'marine.katana': ['ninja', 'katana'],
};

/** The art of `who`'s `weapon`, undefined when it has none. */
export const weaponArt = (who: string, weapon: string): Art | undefined => {
  const [w, own] = SAME[`${who}.${weapon}`] ?? [who, weapon];
  return WEAPON_ART[w]?.[own];
};

const urls = new Map<Art, string>();
/** The icon as a data URL, made once; '' without a canvas. */
const urlOf = (art: Art): string => {
  if (!urls.has(art)) {
    const width = Math.max(...art[1].split('|').map(r => r.length));
    urls.set(art, painted(pixelsOf(art, width))?.toDataURL() ?? '');
  }
  return urls.get(art)!;
};

/** The tiles' styles. The icons are at one CSS pixel a pixel, in ICON_H, the tallest of them. */
export const TILE_CSS =
  `.rk .wt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:0;padding:0;list-style:none}` +
  `.rk .t{position:relative;display:grid;justify-items:center;gap:3px;padding:6px 4px 5px;border:1px solid #4b5a3a;border-radius:8px;background:#16202a;color:${PANEL.LIT}}` +
  `.rk .t i{display:grid;place-items:center;width:100%;height:${PANEL.ICON_H}px}` +
  `.rk .t img{display:block;max-width:100%;image-rendering:pixelated}` +
  `.rk .t b{font-size:12px;line-height:1.15;font-weight:600;text-align:center}` +
  `.rk .t.off{border-color:#222d37;background:#0e151c;color:${PANEL.LOCKED_NAME}}.rk .t.off img{filter:grayscale(1) brightness(.72)}` +
  `.rk .t span{position:absolute;top:4px;right:4px;padding:1px 5px;border-radius:4px;background:#05080cd9;color:${PANEL.RANK};font:700 11px/1.3 system-ui,sans-serif}`;

/** The tile of `who`'s `weapon`, called `name`, given at rank `at`: `on` once reached. */
export const weaponTile = (who: string, weapon: string, name: string, at: number, on: boolean) => {
  const el = document.createElement('li');
  el.className = on ? 't' : 't off';
  const [box, b] = [document.createElement('i'), document.createElement('b')];
  const art = weaponArt(who, weapon);
  if (art) {
    const img = document.createElement('img');
    img.src = urlOf(art);
    img.alt = '';
    box.append(img);
  }
  b.textContent = name;
  el.append(box, b);
  if (!on) {
    const rank = document.createElement('span');
    rank.textContent = `rank ${at}`;
    el.append(rank);
  }
  return el;
};
