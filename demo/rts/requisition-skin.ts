// The requisition screen's look (requisition.ts), after the consoles' (skin.ts): green for what
// comes in, red for what goes out, amber for the points.
const [AMBER, IN, OUT] = ['#f2c94c', '#8fd16a', '#ff7a5c'];

export const REQ_STYLE = `
#rts-req { position: fixed; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center;
  background: #0a0b0fb0; font: 13px/1.4 monospace; color: #e8e4da; user-select: none; }
#rts-req[hidden] { display: none; }
#rts-req .box { box-sizing: border-box; width: 760px; max-width: 96vw; max-height: 98vh; overflow: auto; padding: 16px 20px 18px;
  background: linear-gradient(160deg, #2f3440, #1c1f27 45%, #171a20); border: 1px solid #07080b; border-top: 3px solid ${AMBER};
  box-shadow: inset 1px 1px 0 #596072, 0 8px 30px #000c; }
#rts-req h1 { margin: 0 0 10px; font-size: 18px; letter-spacing: 2px; color: ${AMBER}; }
#rts-req h2 { display: flex; justify-content: space-between; margin: 14px 0 6px; padding: 3px 8px; font-size: 12px; letter-spacing: 1px;
  text-transform: uppercase; color: ${AMBER}; background: #0e1015; border-left: 3px solid ${AMBER}; }
#rts-req h2 span { color: #e8e4da; letter-spacing: 0; text-transform: none; }
#rts-req .row { display: flex; gap: 10px; }
#rts-req .card, #rts-req .slot { position: relative; flex: 1; box-sizing: border-box; min-width: 0; }
#rts-req img { display: block; image-rendering: pixelated; background: #07080b; outline: 1px solid #07080b; }
#rts-req .card { display: flex; flex-direction: column; background: #262a33; box-shadow: inset 1px 1px 0 #596072, 0 0 0 1px #07080b; }
#rts-req .add { flex: 1; display: grid; grid-template-columns: 72px 1fr; gap: 0 10px; padding: 9px; cursor: pointer; }
#rts-req .add img { grid-row: span 2; width: 72px; height: 72px; }
#rts-req .badge { position: absolute; left: 11px; top: 55px; box-sizing: content-box; padding: 2px; background: #14161ce6; fill: var(--team, #f2c94c); }
#rts-req .slot .badge { left: 8px; top: 32px; }
#rts-req .add b { font-size: 15px; color: #fff; }
#rts-req .add small { color: #b4b0a4; font-size: 11px; line-height: 1.35; }
#rts-req .add:hover { background: #343949; }
#rts-req .step { display: flex; align-items: stretch; height: 34px; border-top: 1px solid #07080b; }
#rts-req .step button { width: 46px; font: bold 20px monospace; color: #14161c; border: 0; cursor: pointer; }
#rts-req .step [data-add] { background: ${IN}; }
#rts-req .step [data-drop] { background: ${OUT}; }
#rts-req .step button:hover:not(:disabled) { filter: brightness(1.2); }
#rts-req .step button:disabled { color: #6b6e78; background: #343842; cursor: not-allowed; }
#rts-req .step span { flex: 1; text-align: center; line-height: 34px; background: #14161c; }
#rts-req .step span b { font-size: 17px; color: ${AMBER}; }
#rts-req .card.off .add { cursor: not-allowed; }
#rts-req .card.off img, #rts-req .card.off .add b { opacity: 0.45; }
#rts-req .slot { display: flex; align-items: center; gap: 9px; height: 64px; padding: 6px; background: #262a33; box-shadow: 0 0 0 1px #07080b, inset 1px 1px 0 #596072; }
#rts-req .slot img { width: 52px; height: 52px; }
#rts-req .slot b { display: block; color: #fff; }
#rts-req .slot small { color: #b4b0a4; }
#rts-req .slot.empty { justify-content: center; color: #6b6e78; background: #0e101566; box-shadow: none; outline: 1px dashed #4a4e5a; }
#rts-req .slot button { position: absolute; top: 0; right: 0; width: 24px; height: 24px; padding: 0; font: bold 14px monospace;
  color: #14161c; background: ${OUT}; border: 0; cursor: pointer; }
#rts-req .slot button:hover { filter: brightness(1.2); }
#rts-req .slot.new { animation: rts-in 0.7s ease-out; }
@keyframes rts-in { from { background: ${IN}; transform: scale(1.06); } }
#rts-req .budget { display: flex; height: 26px; background: #07080b; box-shadow: 0 0 0 1px #07080b; }
#rts-req .budget i { box-sizing: border-box; overflow: hidden; font-style: normal; font-size: 11px; line-height: 26px; text-align: center; white-space: nowrap;
  color: #e8e4da; background: #4a5060; border-right: 2px solid #07080b; }
#rts-req .budget i.left { color: #14161c; background: ${AMBER}; border: 0; }
#rts-req .foot { display: flex; align-items: center; gap: 14px; margin-top: 12px; }
#rts-req .said { flex: 1; min-height: 36px; }
#rts-req .said b { display: block; }
#rts-req .said .in { color: ${IN}; }
#rts-req .said .out { color: ${OUT}; }
#rts-req .warn { color: #ffb35c; }
#rts-req .go { padding: 10px 30px; font: bold 15px monospace; color: #14161c; background: ${AMBER}; border: 0; cursor: pointer; }
#rts-req .go:hover:not(:disabled) { filter: brightness(1.12); }
#rts-req .go:disabled { background: #3a3d48; color: #6b6e78; cursor: not-allowed; }
#rts-req .keys { margin-top: 10px; color: #9a968c; font-size: 11px; }
`;
