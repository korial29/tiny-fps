// The character screen's style (hud/lobby.ts).

export const CSS =
  `:host{display:block;width:100%;height:100%;container-type:size}` +
  `.lb{position:relative;width:100%;height:100%;box-sizing:border-box;overflow:hidden;display:grid;grid-template:"logo head" auto "side main" 1fr "go go" auto/minmax(0,27fr) minmax(0,73fr);gap:10px clamp(18px,3vw,40px);` +
  `padding:clamp(14px,3vh,30px) clamp(16px,3.5vw,48px);background:radial-gradient(ellipse at 68% 38%,#1d2a37,#070b10 72%);color:#e9eef3;font:500 14px/1.35 system-ui,sans-serif;user-select:none}` +
  `button{margin:0;padding:0;font:inherit;color:inherit;cursor:pointer;border:1px solid #0000;border-radius:10px;background:none}button:focus-visible{outline:2px solid #ffb347;outline-offset:2px}` +
  `h6{grid-area:logo;margin:0;font:900 clamp(26px,4.4vh,38px)/1 system-ui,sans-serif;letter-spacing:.04em;transform:skewX(-8deg);justify-self:start;` +
  `background:linear-gradient(#fe6,#f92 45%,#d21);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #500) drop-shadow(0 0 14px #f604)}` +
  // The screen's own title (the user, 2026-11-30), with room under it (2026-12-12).
  `h2{grid-area:head;margin:0 0 clamp(10px,2.6vh,28px);text-align:center;font:900 clamp(26px,6vh,58px)/1 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#fff;text-shadow:0 4px 30px #f7782a55}` +
  `h4{margin:0 0 6px;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#8d9aa7}` +
  `.side{grid-area:side;min-height:0;display:flex;flex-direction:column;gap:clamp(8px,1.6vh,14px)}` +
  `.tl{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:clamp(5px,1vh,8px)}` +
  `.tl button{flex:1 1 0;min-height:0;max-height:150px;display:grid;grid-template-columns:auto 1fr;grid-template-rows:1fr 1fr;column-gap:clamp(10px,1.3cqw,18px);align-items:center;padding:8px 10px 8px 8px;text-align:left;` +
  `border-color:#26323e;background:#0f161e;transition:border-color .15s,background .15s}` +
  `.tl button:hover{border-color:#3a4a5a;background:#141e28}.tl [aria-checked=true],.tl [aria-checked=true]:hover{border-color:#f7782a;box-shadow:0 0 0 1px #f7782a;background:linear-gradient(90deg,#f7782a2a,#0f161e 70%)}` +
  `.tl canvas{grid-row:span 2;height:100%;max-height:min(128px,8.9cqw);aspect-ratio:1;border-radius:10px;image-rendering:pixelated;background:radial-gradient(#26323e,#0d141c)}` +
  // A tile (cast/tile.ts, 128 px) shows at its own size; on a narrower page, shrunk, it is smoothed: pixelated would drop rows.
  `@container (max-width:1438px){.tl canvas{image-rendering:auto}}` +
  `.tl b{align-self:end;font-size:clamp(15px,min(3.4vh,2cqw),28px);font-weight:800;color:#fff}.tl small{align-self:start;font-size:clamp(12px,min(2vh,1.25cqw),16px);color:#8d9aa7}` +
  `.look{display:grid;gap:clamp(8px,1.5vh,14px);padding:clamp(10px,1.8vh,18px) 14px;border:1px solid #26323e;border-radius:12px;background:#0b1117}.look[hidden],.look [hidden]{display:none}` +
  `.look>div{display:grid;grid-template-columns:46px 1fr;gap:12px;align-items:center}.look h4{margin:0}.look [role=radiogroup]{display:flex;flex-wrap:wrap;gap:5px}` +
  `.look [role=radio]{padding:clamp(4px,.7vh,7px) clamp(9px,.9vw,14px);border-color:#26323e;background:#121a23;font-size:clamp(12px,1.6vh,15px);font-weight:700}.look [role=radio]:hover{border-color:#3a4a5a}` +
  `.look [aria-checked=true],.look [aria-checked=true]:hover{border-color:#f7782a;box-shadow:0 0 0 1px #f7782a;color:#fff}` +
  `.sw [role=radio]{width:clamp(22px,3.2vh,30px);height:clamp(22px,3.2vh,30px);padding:0;border-radius:50%;border:2px solid #0b1016}.sw [aria-checked=true]{box-shadow:0 0 0 2px #f7782a}` +
  // The picture takes a third of the screen, the panel beside it the rest.
  `main{grid-area:main;min-height:0;display:grid;grid-template:"pic info" minmax(0,1fr)/33.4cqw minmax(0,1fr);gap:clamp(6px,1.4vh,14px) clamp(18px,2.4vw,36px)}` +
  `figure{grid-area:pic;position:relative;margin:0;min-height:0;border:1px solid #26323e;border-radius:16px;overflow:hidden;background:radial-gradient(#26323e,#0d141c)}` +
  `figure canvas{display:block;width:100%;height:100%}` +
  `figure span{position:absolute;inset:0;display:grid;place-items:center;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#8d9aa7}figure span[hidden]{display:none}` +
  `.in{grid-area:info;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:clamp(14px,2.6vh,26px)}` +
  `.tr{display:grid;gap:clamp(14px,2.6vh,26px)}` +
  `ul{margin:0;padding:0;list-style:none;display:grid;gap:clamp(3px,.9vh,9px)}li{position:relative;padding-left:22px;font-size:clamp(13px,2vh,18px)}` +
  `li::before{position:absolute;left:0;font-weight:900}.p li::before{content:"+";color:#5ad17a}.c li::before{content:"−";color:#ff5a4f}` +
  `.go{grid-area:go;justify-self:center;min-width:min(320px,80vw);padding:clamp(12px,2vh,18px) 48px;border:0;background:linear-gradient(#ff9a4a,#e8590c);box-shadow:0 10px 30px -8px #e8590ccc;` +
  `font:900 clamp(18px,3vh,24px)/1 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#fff}.go:hover{filter:brightness(1.1)}` +
  // In a match (`now`): no second renderer beside the game's (the user, 2026-11-25), which draws
  // the big picture alone (paint()): the tiles are words without a head shot, and the way back is
  // left of Apply.
  // The logo's place stays, empty: the page may show something of its own there (the demo's bar).
  `.ag h6{visibility:hidden}.ag .tl canvas{display:none}.ag .tl button{grid-template:1fr/auto 1fr;padding-left:20px;max-height:92px}.ag .tl b,.ag .tl small{align-self:center}` +
  `.bk{grid-area:go;justify-self:start;align-self:center;padding:10px 14px;font-size:15px;font-weight:700;color:#8d9aa7}.bk:hover{color:#fff}` +
  // Too narrow for three columns: the panel under the picture.
  `@container (max-width:900px){.lb{grid-template-columns:minmax(0,2fr) minmax(0,3fr)}main{grid-template:"pic" minmax(0,1fr) "info" minmax(0,1fr)/minmax(0,1fr)}}` +
  // The renderer's own canvas: the size of the picture, under it, never seen (portrait() copies from it).
  `.gl{position:absolute;left:0;top:0;visibility:hidden;pointer-events:none}`;
