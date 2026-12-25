// The look of the tactics view's two consoles (the user, 2026-12-21: wider, styled, after the genre's
// own): riveted gunmetal round dark wells, the side's colour along their edges, amber for what can
// be done now. The sidebar (sidebar.ts) takes the right, the squads' strip (strip.ts)
// and, while squads are selected, the command bar under it (commands.ts) the bottom.
import { RADAR_H, RADAR_W } from './radar';

/** The sidebar's width, CSS pixels. */
export const SIDEBAR_W = 312;

/** A raised plate's edges, and a sunk well's. */
const [RAISED, SUNK] = [
  'inset 1px 1px 0 #7c8292, inset -1px -1px 0 #15171d',
  'inset 1px 1px 0 #07080b, inset -1px -1px 0 #596072',
];
/** Four rivets, one a corner. */
const rivet = (at: string) =>
  `radial-gradient(circle at ${at}, #9aa1b2 0 1.5px, #14161c 1.5px 2.5px, transparent 3px)`;
const RIVETS = [
  rivet('6px 6px'),
  rivet('calc(100% - 6px) 6px'),
  rivet('6px calc(100% - 6px)'),
  rivet('calc(100% - 6px) calc(100% - 6px)'),
].join();
/** Brushed metal: hairlines over a slope. */
const METAL =
  'repeating-linear-gradient(0deg, #ffffff06 0 1px, transparent 1px 3px), linear-gradient(160deg, #474d5b, #2b2f39 45%, #23262f)';

export const SKIN = `
/* How far a dial is, 0 to 1: registered, so that it glides from one draw to the next. */
@property --load {
  syntax: '<number>';
  inherits: true;
  initial-value: 0;
}
#rts-side,
#rts-squads,
#rts-bar {
  position: fixed;
  /* Under the markers' canvas, where our cursor is drawn. */
  z-index: 4;
  box-sizing: border-box;
  font: 12px/1.35 monospace;
  color: #e8e4da;
  background: ${RIVETS}, ${METAL};
  pointer-events: none;
}
#rts-side {
  right: 0;
  top: 0;
  bottom: 0;
  width: ${SIDEBAR_W}px;
  padding: 12px 13px;
  overflow: hidden;
  border-left: 3px solid var(--team, #f2c94c);
  box-shadow: ${RAISED}, -4px 0 12px #0009;
}
#rts-side[hidden],
#rts-squads[hidden],
#rts-bar[hidden],
#rts-tip[hidden] {
  display: none !important;
}
#rts-squads {
  left: calc(50% - ${SIDEBAR_W / 2}px);
  /* Just over the command bar's place, kept while it is hidden: a squad's portrait never moves. */
  bottom: 94px;
  transform: translateX(-50%);
  display: flex;
  gap: 7px;
  padding: 9px 12px 7px;
  text-align: center;
  border-top: 3px solid var(--team, #f2c94c);
  box-shadow: ${RAISED}, 0 4px 14px #000b;
}
#rts-squads small {
  display: block;
  margin-top: 4px;
  line-height: 18px;
  color: #d8d4c8;
}
#rts-bar {
  left: calc(50% - ${SIDEBAR_W / 2}px);
  bottom: 14px;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
  padding: 9px 14px;
  border-top: 3px solid var(--team, #f2c94c);
  box-shadow: ${RAISED}, 0 4px 14px #000b;
}
#rts-side h2 {
  margin: 0;
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: #f2c94c;
  text-shadow: 0 1px 0 #000;
  white-space: nowrap;
}
#rts-side h2 {
  margin: 11px 0 5px;
  padding: 2px 7px;
  background: linear-gradient(90deg, #14161c, #14161c66);
  border-left: 3px solid #f2c94c;
}
#rts-side h2 span {
  float: right;
  letter-spacing: 0;
  text-transform: none;
  color: #e8e4da;
}
#rts-side small {
  font-size: 12px;
  color: #b4b0a4;
}
#rts-side .well {
  padding: 3px;
  background: #07080b;
  box-shadow: ${SUNK};
}
#rts-radar {
  display: block;
  width: ${RADAR_W}px;
  height: ${RADAR_H}px;
  margin: 0 auto;
}
/* The glass over the radar: its lines and its glow. */
#rts-side .glass {
  position: relative;
}
#rts-side .glass::after {
  content: '';
  position: absolute;
  inset: 3px;
  background:
    repeating-linear-gradient(0deg, #0000 0 2px, #0003 2px 3px),
    radial-gradient(circle, #0000 60%, #0008);
  box-shadow: inset 0 0 14px #5fd0a033;
}
#rts-side .points {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-top: 8px;
  padding: 1px 9px;
  background: #07080b;
  box-shadow: ${SUNK};
}
#rts-side .points b {
  font-size: 22px;
  color: #f2c94c;
  text-shadow: 0 0 8px #f2c94c66;
}
#rts-side .points em {
  font-size: 12px;
  font-style: normal;
  color: #7fe0a0;
}
#rts-side .cards {
  display: flex;
  gap: 6px;
}
#rts-side .cards > div {
  flex: 1;
}
#rts-side .card {
  box-sizing: border-box;
  padding: 5px 5px 6px;
  text-align: center;
  background: linear-gradient(#3a3f4c, #262a33);
  box-shadow: ${RAISED};
}
#rts-side .card .pic {
  position: relative;
  width: 80px;
  height: 80px;
  margin: 0 auto 3px;
}
#rts-side .card small {
  display: block;
  color: #e8e4da;
}
#rts-side .card img {
  display: block;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
  outline: 1px solid #07080b;
  filter: grayscale(0.8) brightness(0.6);
}
#rts-side .card.can img,
#rts-side .card.load img {
  filter: none;
}
/* The dial: a dark glass swept clear clockwise from the top, a bright hand at its edge. */
.rts-page .clock {
  position: absolute;
  inset: 0;
  background: conic-gradient(
    #0000 calc(var(--load) * 1turn - 5deg),
    #ffe9a8 calc(var(--load) * 1turn - 4deg) calc(var(--load) * 1turn),
    #07080bc8 calc(var(--load) * 1turn + 0.5deg)
  );
}
#rts-side .card.load {
  background: linear-gradient(#2f4a5c, #1a2833);
  box-shadow:
    ${RAISED},
    0 0 0 1px #7cc4ec;
  transition: --load 0.26s linear;
}
#rts-side .card.held .clock {
  filter: saturate(0);
}
#rts-side .card .hold {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  font: bold 12px/20px monospace;
  color: #14161c;
  background: #f2c94c;
  animation: rts-hold 1.2s steps(2, jump-none) infinite;
}
@keyframes rts-hold {
  to {
    opacity: 0.45;
  }
}
#rts-side .card.can {
  background: linear-gradient(#5d5127, #332d1a);
  box-shadow:
    ${RAISED},
    0 0 0 1px #f2c94c;
}
#rts-side .card.full {
  opacity: 0.5;
}
#rts-side .card strong {
  font-size: 16px;
  line-height: 22px;
}
#rts-side .card.can strong {
  color: #f2c94c;
}
#rts-side .bar {
  display: block;
  height: 4px;
  margin-top: 2px;
  background: #07080b;
}
#rts-side .card.load .bar i {
  background: linear-gradient(#bfe6fb, #4f9cc8);
}
#rts-side .bar i {
  display: block;
  width: calc(var(--load) * 100%);
  height: 100%;
  background: linear-gradient(#ffe08a, #c99a1e);
}
/* A type's insignia (insignia.ts), two CSS pixels a pixel, in a picture's lower left corner. */
.rts-page .badge {
  box-sizing: content-box;
  padding: 2px;
  background: #14161ce6;
  position: absolute;
  left: 2px;
  bottom: 2px;
  fill: var(--team, #f2c94c);
}
.rts-page .face .badge {
  bottom: 12px;
}
/* A squad's portrait. */
.rts-page .face {
  position: relative;
  box-sizing: border-box;
  width: 67px;
  height: 67px;
  margin: 0 auto;
  background: #07080b;
  box-shadow: 0 0 0 1px #07080b;
}
.rts-page .face.sel {
  box-shadow: 0 0 0 2px #fff;
}
.rts-page .face img {
  display: block;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
}
.rts-page .face.down img {
  filter: grayscale(1) brightness(0.45);
}
.rts-page .face em {
  position: absolute;
  left: 0;
  top: 0;
  padding: 0 4px;
  font: bold 11px/14px monospace;
  color: #f2c94c;
  background: #07080bd0;
}
.rts-page .face .high {
  position: absolute;
  right: 2px;
  top: 0;
  font: 11px/14px monospace;
  color: #8fd16a;
  text-shadow: 0 1px 0 #000;
}
.rts-page .face .drop {
  position: absolute;
  inset: 14px 0 12px;
  font: bold 24px/40px monospace;
  text-align: center;
  color: #f2c94c;
  text-shadow: 0 2px 0 #000, 0 0 6px #000;
}
.rts-page .face .pips {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  gap: 2px;
  padding: 2px;
  background: #07080bd0;
}
.rts-page .face .pips u {
  flex: 1;
  height: 6px;
  background: #3a3d48;
}
.rts-page .face .pips u.up {
  background: linear-gradient(#b4ec92, #5da33a);
}
#rts-bar > div {
  display: flex;
  gap: 4px;
}
#rts-bar > div + div {
  padding-left: 8px;
  border-left: 1px solid #15171d;
  box-shadow: inset 1px 0 0 #596072;
}
#rts-bar b {
  width: 50px;
  height: 50px;
}
#rts-bar b {
  box-sizing: border-box;
  padding: 8px;
  color: #d8d4c8;
  background: linear-gradient(#454b59, #2a2e38);
  box-shadow: ${RAISED};
}
#rts-bar b svg {
  display: block;
  width: 34px;
  height: 34px;
}
#rts-bar b.on {
  color: #14161c;
  background: linear-gradient(#ffe08a, #d9ab33);
  box-shadow: ${SUNK};
}
#rts-tip {
  position: fixed;
  z-index: 10;
  box-sizing: border-box;
  width: 230px;
  padding: 8px 11px;
  font: 12px/1.4 monospace;
  color: #e8e4da;
  background: #0e1015f5;
  border: 1px solid #7c8292;
  border-left: 3px solid #f2c94c;
  box-shadow: 0 4px 12px #000b;
  pointer-events: none;
}
#rts-tip strong {
  color: #f2c94c;
  text-transform: capitalize;
}
#rts-tip kbd {
  float: right;
  padding: 0 5px;
  font: inherit;
  background: #343949;
}
#rts-tip p {
  margin: 4px 0 0;
}
.rts-page:not(.side) #rts-tip {
  display: none;
}
#rts-side .card.hover,
.rts-page .face.hover,
#rts-bar b.hover {
  filter: brightness(1.3);
}
/* A low window: the radar and the cards give way. */
@media (max-height: 699px) {
  #rts-radar {
    width: ${(RADAR_W * 0.62).toFixed(0)}px;
    height: ${(RADAR_H * 0.62).toFixed(0)}px;
  }
  #rts-side .card .pic {
    width: 56px;
    height: 56px;
  }
  #rts-side h2 {
    margin: 6px 0 3px;
  }
}
/* A narrow one: the bar's buttons close up. */
@media (max-width: 1279px) {
  #rts-bar {
    gap: 5px;
    padding: 7px;
  }
  #rts-bar > div {
    gap: 2px;
  }
  #rts-bar > div + div {
    padding-left: 5px;
  }
  #rts-bar b {
    width: 36px;
    height: 36px;
  }
  #rts-bar b {
    padding: 5px;
  }
  #rts-bar b svg {
    width: 26px;
    height: 26px;
  }
}
/* The boards over the view, clear of the consoles. */
.side #rts-score,
.side #rts-tab {
  left: calc(50% - ${SIDEBAR_W / 2}px);
}
.side #rts-info {
  top: 6px;
  bottom: auto;
}
/* The command bar takes the button's place under the strip: over the strip then. */
.orders #rts-tab {
  bottom: 212px;
}
`;
