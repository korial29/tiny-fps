// The tactics page's own elements (moved out of demo/rts.html, 2026-12-20, so that any page may
// mount the tactics, mount.ts): the game's box, the markers' canvas, the readout, the
// sidebar, the score bar, the end screen and the Tab button, with their styles. Each is fixed over the window; the
// ids are the ones the controls look them up by (hits.ts).
import { RADAR_H, RADAR_W } from './radar';
import { SIDEBAR_W } from './sidebar';

const STYLE = `
#game {
  position: fixed;
  inset: 0;
}
#marks {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 5;
  pointer-events: none;
  image-rendering: pixelated;
}
#info {
  position: fixed;
  left: 8px;
  bottom: 6px;
  z-index: 10;
  font: 12px monospace;
  color: #fff;
  text-shadow: 0 1px 2px #000;
  pointer-events: none;
}
#side {
  position: fixed;
  right: 0;
  top: 0;
  bottom: 0;
  /* Under the markers' canvas, where our cursor is drawn. */
  z-index: 4;
  box-sizing: border-box;
  width: ${SIDEBAR_W}px;
  padding: 8px;
  overflow: hidden;
  font: 11px/1.35 monospace;
  color: #e8e4da;
  background: #14161cf2;
  border-left: 2px solid #3a3d48;
  box-shadow: inset 1px 0 0 #000;
  pointer-events: none;
}
#side h2 {
  margin: 7px 0 3px;
  font-size: 11px;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: #f2c94c;
}
#side h2 small {
  letter-spacing: 0;
  text-transform: none;
}
#side small {
  font-size: 10px;
  font-weight: normal;
  color: #a8a498;
}
#radar {
  display: block;
  box-sizing: border-box;
  width: ${RADAR_W}px;
  height: ${RADAR_H}px;
  border: 1px solid #3a3d48;
}
#side .points {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-top: 5px;
}
#side .points b {
  font-size: 18px;
  color: #f2c94c;
}
#side .cards {
  display: flex;
  gap: 5px;
}
#side .card {
  position: relative;
  flex: 1;
  box-sizing: border-box;
  height: 100px;
  padding: 3px;
  text-align: center;
  background: #1b1e26;
  border: 1px solid #3a3d48;
}
#side .card img {
  display: block;
  width: 44px;
  height: 44px;
  margin: 0 auto 1px;
  image-rendering: pixelated;
  opacity: 0.45;
}
#side .card.can img {
  opacity: 1;
}
#side .card.can {
  background: #2d2a1c;
  border-color: #f2c94c;
}
#side .card.full {
  opacity: 0.45;
}
#side .card em {
  position: absolute;
  left: 3px;
  top: 2px;
  font-size: 10px;
  font-style: normal;
  color: #c8c4ba;
}
#side .card b,
#side .card small {
  display: block;
  line-height: 12px;
}
#side .card strong {
  display: block;
  font-size: 13px;
  line-height: 15px;
}
#side .card.can strong {
  color: #f2c94c;
}
#side .bar {
  display: block;
  height: 3px;
  margin-top: 1px;
  background: #3a3d48;
}
#side .bar i {
  display: block;
  height: 100%;
  background: #f2c94c;
}
#side .squad {
  box-sizing: border-box;
  height: 34px;
  padding: 2px 4px;
  margin-bottom: 2px;
  background: #1b1e26;
  border: 1px solid transparent;
  white-space: nowrap;
}
#side .squad.sel {
  background: #343949;
  border-color: #fff;
}
#side .squad [data-buy] {
  float: right;
  padding: 0 4px;
  font-size: 10px;
  font-weight: normal;
  color: #a8a498;
  border: 1px solid #3a3d48;
}
#side [data-buy].can {
  color: #14161c;
  background: #f2c94c;
}
#side .pips u {
  display: inline-block;
  width: 5px;
  height: 8px;
  margin-right: 2px;
  background: #3a3d48;
}
#side .pips u.up {
  background: #8fd16a;
}
#side .drop {
  color: #f2c94c;
}
#side .high {
  color: #8fd16a;
}
#side .cmds {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3px;
}
#side .cmds.forms {
  grid-template-columns: 1fr 1fr 1fr;
}
#side .cmds b {
  padding: 2px 0;
  font-weight: normal;
  text-align: center;
  background: #1b1e26;
  border: 1px solid #3a3d48;
}
#side .forms b {
  display: flex;
  gap: 2px;
  align-items: center;
  justify-content: center;
  padding: 0;
  font-size: 10px;
}
#side .cmds b.on {
  color: #14161c;
  background: #f2c94c;
}
#side .card.hover,
#side .squad.hover,
#side .cmds b.hover,
#side [data-buy].hover {
  border-color: #f2c94c;
}
#side .card.can.hover {
  background: #4a4325;
}
/* A low window: the radar and the cards give way, so that the orders stay in it. */
@media (max-height: 719px) {
  #radar {
    height: 130px;
  }
  #side .card {
    height: 72px;
  }
  #side .card small,
  #side .card .bar {
    display: none;
  }
  #side .card img {
    width: 36px;
    height: 36px;
  }
  #side h2 {
    margin: 4px 0 2px;
  }
}
/* The boards centred over the view, beside the sidebar. */
.side #score,
.side #tab {
  left: calc(50% - ${SIDEBAR_W / 2}px);
}
#score {
  position: fixed;
  left: 50%;
  top: 6px;
  transform: translateX(-50%);
  z-index: 10;
  display: flex;
  gap: 14px;
  align-items: center;
  padding: 4px 12px;
  font: 13px monospace;
  background: #14161cd0;
  border: 1px solid #3a3d48;
  pointer-events: none;
}
#score b {
  font-size: 20px;
}
#score small {
  display: block;
  font-size: 10px;
  color: #c8c4ba;
}
#score .side {
  text-align: center;
}
#score .pip {
  display: inline-block;
  text-align: center;
}
#score .pip em {
  display: block;
  font: bold 9px monospace;
  font-style: normal;
  text-shadow: 0 1px 1px #000;
}
#score .pips i {
  display: inline-block;
  width: 18px;
  height: 18px;
  margin: 0 2px;
  font: bold 12px/18px monospace;
  font-style: normal;
  text-align: center;
  border: 1px solid #14161c;
}
#end,
#note {
  position: fixed;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 20;
  padding: 12px 24px;
  font: 13px monospace;
  color: #e8e4da;
  text-align: center;
  background: #14161ce8;
  border: 1px solid #3a3d48;
  pointer-events: none;
}
#note h1 {
  margin: 0 0 4px;
  font-size: 20px;
  letter-spacing: 3px;
}
#end h1 {
  margin: 0;
  font-size: 44px;
  letter-spacing: 6px;
  text-shadow: 0 3px 0 #000;
}
#end table {
  margin: 8px auto;
  border-collapse: collapse;
}
#end td,
#end th {
  padding: 1px 10px;
  text-align: left;
}
#end .next {
  color: #9a968c;
}
#tab {
  position: fixed;
  left: 50%;
  bottom: 26px;
  transform: translateX(-50%);
  z-index: 4;
  padding: 5px 14px;
  font: 12px monospace;
  color: #e8e4da;
  background: #14161cd0;
  border: 1px solid #3a3d48;
  pointer-events: none;
  white-space: nowrap;
}
#tab.aside {
  left: calc(50% + 48px);
  transform: none;
}
#tab.blink {
  animation: rts-tab-pulse 1s ease-in-out infinite;
}
#tab.off {
  color: #6b6e78;
  border-style: dashed;
}
@keyframes rts-tab-pulse {
  50% {
    color: #14161c;
    background: #f2c94c;
    border-color: #f2c94c;
    box-shadow: 0 0 10px 2px #f2c94c88;
  }
}
`;

/** The page's elements, added to `host`, and their styles to the document's head. */
export const createPage = (host: HTMLElement) => {
  const style = document.createElement('style');
  style.dataset.rtsPage = '';
  style.textContent = STYLE;
  document.head.append(style);
  const root = document.createElement('div');
  root.className = 'rts-page';
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, id: string, hidden = false) => {
    const e = document.createElement(tag);
    e.id = id;
    e.hidden = hidden;
    root.append(e);
    return e;
  };
  const sidebar = () => {
    const bar = el('div', 'side', true);
    const part = <K extends keyof HTMLElementTagNameMap>(tag: K) => {
      const e = document.createElement(tag);
      bar.append(e);
      return e;
    };
    const radar = part('canvas');
    radar.id = 'radar';
    return { root: bar, radar, build: part('div'), squads: part('div'), menu: part('div') };
  };
  const page = {
    root,
    game: el('div', 'game'),
    marks: el('canvas', 'marks'),
    info: el('div', 'info'),
    /** The tactics view's sidebar (sidebar.ts): the radar, what is bought, the squads, their orders. */
    side: sidebar(),
    score: el('div', 'score', true),
    end: el('div', 'end', true),
    /** A word over the frozen view: waiting for the other commander, or the seats taken (lot 7). */
    note: el('div', 'note', true),
    /** The Tab button (tab.ts). */
    tab: el('div', 'tab', true),
    /** Takes the elements and their styles away. */
    remove() {
      root.remove();
      style.remove();
    },
  };
  host.append(root);
  return page;
};

export type Page = ReturnType<typeof createPage>;
