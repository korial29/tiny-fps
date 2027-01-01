// An uprising's goal, top left in place of the own frags (the user, 2027-01-01: he had not understood that there
// was a leader, nor whom to beat): a red lamp a relay, in RevoltDef.relays' order, out once it is broken, then the
// leader's crown in gold, dim while his gate is shut and lit once he is out. Shapes alone, no word.
import { leaderOut } from '../../../shared/uprising';
import { RELAYS } from '../../../shared/uprising/data';
import type { RevoltState } from '../../../shared/uprising/types';
import { GOLD } from '../boss/data';

/** A lamp lit, and out. */
const [RED, OUT] = ['#ff3b30', '#2a1414'];
const CROWN = 'M2 17V5l5.5 5L12 2l4.5 8L22 5v12zM2 18.5h20V21H2z';

// The match's shell styles every div and i (play/shell.ts): reset here.
const CSS =
  `div.rl{pointer-events:none;position:absolute;left:12px;top:8px;width:auto;height:24px;overflow:visible;background:none;display:flex;align-items:center;gap:7px}` +
  `div.rl[hidden]{display:none}` +
  `div.rl i{position:static;display:block;width:14px;height:14px;margin:0;transform:none;border-radius:50%;background:${OUT};box-shadow:0 0 0 2px #000a,inset 0 0 0 1px ${RED}66}` +
  `div.rl i.on{background:radial-gradient(circle at 40% 35%,#ffd0c8,${RED} 45%);box-shadow:0 0 0 2px #000a,0 0 10px 2px ${RED}}` +
  `div.rl svg{width:22px;height:22px;margin-left:5px;fill:${GOLD};opacity:.35;filter:drop-shadow(0 0 1px #000)}` +
  `div.rl svg.on{opacity:1;filter:drop-shadow(0 0 1px #000) drop-shadow(0 0 6px ${GOLD})}` +
  // The own frags give it their place.
  `div.rv>h1{display:none}`;

/** The lamps and the crown, put in the HUD's `screen` by the first uprising shown. */
export const createLamps = (screen: HTMLElement) => {
  let box: HTMLElement | undefined;
  let shown = '';
  return (s: RevoltState | undefined): void => {
    const key = s ? `${s.weak.map(w => +w.open).join('')}` : '';
    if (key === shown) {
      return;
    }
    shown = key;
    screen.classList.toggle('rv', !!s);
    if (!box) {
      box = document.createElement('div');
      box.className = 'rl';
      box.innerHTML = `<style>${CSS}</style>${'<i></i>'.repeat(RELAYS)}<svg viewBox="0 0 24 24"><path d="${CROWN}"/></svg>`;
      screen.append(box);
    }
    box.hidden = !s;
    if (s) {
      box.querySelectorAll('i').forEach((el, k) => el.classList.toggle('on', !s.weak[k]?.open));
      box.querySelector('svg')!.classList.toggle('on', leaderOut(s));
    }
  };
};
