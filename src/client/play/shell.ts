import { HUD_CSS } from '../hud/css';

/** The match's shadow DOM: its styles and the canvas, the crosshair and the frame counter. */
export const SHELL =
  `<style>:host{display:block;width:100%;height:100%}div{position:relative;width:100%;height:100%;overflow:hidden;background:#000;font:600 14px system-ui,sans-serif;color:#fff;text-shadow:0 1px 2px #000}` +
  `canvas{display:block;width:100%;height:100%;cursor:pointer}` +
  `i,p,b{position:absolute;pointer-events:none;user-select:none;margin:0}` +
  HUD_CSS +
  `i{left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px #0008}` +
  // Over the helmet's blurred rim (the HUD's del), under the death screen.
  `p{bottom:30px;left:12px;z-index:1}` +
  `b{transform:translate(-50%,-100%);font-size:12px;white-space:nowrap}[hidden]{display:none}` +
  // A conquest champion's health under his name (tags.ts): a gold frame (the user, 2026-12-18).
  `b>.cb{display:block;width:72px;height:6px;margin:3px auto 0;border:1px solid #ffd76a;outline:1px solid #000a;background:#000b;box-shadow:0 0 5px #c9932a}` +
  `b>.cb>span{display:block;width:100%;height:100%;background:linear-gradient(#fff2b0,#e6ac34 55%,#9c6a14)}` +
  // Escort's VIP: the same bar in his name's team colour, not gold (gold marks a foe's target), and
  // his tag before the name (the main session, 2026-12-19).
  `b>.vb{border-color:currentColor;box-shadow:none}b>.vb>span{background:currentColor}` +
  `b>.vt{margin-right:4px;padding:0 3px;border:1px solid currentColor;font-size:10px}</style>` +
  `<div><canvas></canvas><i></i><p></p></div>`;
