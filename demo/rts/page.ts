// The tactics page's own elements (moved out of demo/rts.html, 2026-12-20, so that any page may
// mount the tactics, mount.ts): the game's box, the markers' canvas, the readout, the squads'
// panel, the score bar, the end screen and the Tab button, with their styles. Each is fixed over the window; the
// ids are the ones the controls look the panel up by (control.ts buyAt()).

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
#panel {
  position: fixed;
  left: 6px;
  top: 6px;
  z-index: 10;
  padding: 4px 6px;
  font: 11px/1.35 monospace;
  white-space: pre;
  color: #e8e4da;
  background: #14161cc0;
  border: 1px solid #3a3d48;
  pointer-events: none;
}
#panel .sel {
  color: #fff;
  background: #ffffff22;
}
#panel [data-buy],
#panel [data-recruit] {
  color: #9a968c;
  font-weight: normal;
}
#panel [data-buy].can,
#panel [data-recruit].can {
  color: #14161c;
  background: #f2c94c;
}
#panel .drop {
  color: #f2c94c;
}
#panel .high {
  color: #8fd16a;
}
#panel .keys {
  color: #9a968c;
  font-size: 10px;
}
#menu {
  position: fixed;
  right: 14px;
  bottom: 14px;
  z-index: 10;
  padding: 6px 8px;
  font: 11px monospace;
  color: #e8e4da;
  background: #14161cd0;
  border: 1px solid #3a3d48;
  pointer-events: none;
}
#menu > div {
  display: flex;
  gap: 4px;
  align-items: center;
  margin: 2px 0;
}
#menu small {
  min-width: 68px;
  color: #9a968c;
}
#menu b {
  padding: 4px 7px;
  font-weight: normal;
  background: #1b1e26;
  border: 1px solid #3a3d48;
}
#menu .forms b {
  padding: 2px 0;
  width: 44px;
  text-align: center;
}
#menu .forms span {
  display: block;
  font-size: 9px;
}
#menu b.on {
  color: #14161c;
  background: #f2c94c;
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
  z-index: 10;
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
  const page = {
    root,
    game: el('div', 'game'),
    marks: el('canvas', 'marks'),
    info: el('div', 'info'),
    panel: el('div', 'panel', true),
    /** The selected squads' orders (commands.ts). */
    menu: el('div', 'menu', true),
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
