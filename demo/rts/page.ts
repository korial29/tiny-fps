// The tactics page's own elements (moved out of demo/rts.html, 2026-12-20, so that any page may
// mount the tactics, mount.ts): the game's box, the markers' canvas, the readout, the
// sidebar, the score bar, the end screen and the Tab button, with their styles. Each is fixed over the window; the
// ids are the ones the controls look them up by (hits.ts).
import { SKIN } from './skin';
import { RIDE_SKIN } from './vehicles/skin';

const STYLE = `
#rts-game {
  position: fixed;
  inset: 0;
}
#rts-marks {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 5;
  pointer-events: none;
  image-rendering: pixelated;
}
#rts-info {
  position: fixed;
  left: 8px;
  bottom: 6px;
  z-index: 10;
  font: 12px monospace;
  color: #fff;
  text-shadow: 0 1px 2px #000;
  pointer-events: none;
}
#rts-score {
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
#rts-score b {
  font-size: 20px;
}
#rts-score small {
  display: block;
  font-size: 10px;
  color: #c8c4ba;
}
#rts-score .side {
  text-align: center;
}
#rts-score .pip {
  display: inline-block;
  text-align: center;
}
#rts-score .pip em {
  display: block;
  font: bold 9px monospace;
  font-style: normal;
  text-shadow: 0 1px 1px #000;
}
#rts-score .pips i {
  display: inline-block;
  width: 18px;
  height: 18px;
  margin: 0 2px;
  font: bold 12px/18px monospace;
  font-style: normal;
  text-align: center;
  border: 1px solid #14161c;
}
#rts-end,
#rts-note {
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
#rts-note h1 {
  margin: 0 0 4px;
  font-size: 20px;
  letter-spacing: 3px;
}
#rts-end h1 {
  margin: 0;
  font-size: 44px;
  letter-spacing: 6px;
  text-shadow: 0 3px 0 #000;
}
#rts-end table {
  margin: 8px auto;
  border-collapse: collapse;
}
#rts-end td,
#rts-end th {
  padding: 1px 10px;
  text-align: left;
}
#rts-end .next {
  color: #9a968c;
}
#rts-tab {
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
#rts-tab.aside {
  left: calc(50% + 48px);
  transform: none;
}
#rts-tab.blink {
  animation: rts-tab-pulse 1s ease-in-out infinite;
}
#rts-tab.off {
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
  style.textContent = STYLE + SKIN + RIDE_SKIN;
  document.head.append(style);
  const root = document.createElement('div');
  root.className = 'rts-page';
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, id: string, hidden = false) => {
    const e = document.createElement(tag);
    e.id = `rts-${id}`;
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
    const glass = part('div');
    glass.className = 'well glass';
    const radar = document.createElement('canvas');
    radar.id = 'rts-radar';
    glass.append(radar);
    return { root: bar, radar, build: part('div') };
  };
  const page = {
    root,
    game: el('div', 'game'),
    marks: el('canvas', 'marks'),
    info: el('div', 'info'),
    /** The tactics view's sidebar (sidebar.ts): the radar, the points, the troops to load. */
    side: sidebar(),
    /** Our squads (strip.ts), over the command bar's place. */
    strip: el('div', 'squads', true),
    /** The selected squads' command bar (commands.ts). */
    bar: el('div', 'bar', true),
    /** What the part under the cursor is (tip.ts). */
    tip: el('div', 'tip', true),
    score: el('div', 'score', true),
    end: el('div', 'end', true),
    /** A word over the frozen view: waiting for the other commander, or the seats taken (lot 7); over the match, a plane just come (news.ts). */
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
