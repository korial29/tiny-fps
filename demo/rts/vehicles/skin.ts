// The vehicles' tiles, in the consoles' look (skin.ts).
export const RIDE_SKIN = `
#rts-req .add svg {
  grid-row: span 2;
  width: 72px;
  height: 72px;
}
#rts-req .step [data-car] {
  background: #8fd16a;
}
#rts-req .step [data-park] {
  background: #ff7a5c;
}
#rts-side .motor {
  display: flex;
  gap: 5px;
}
.rts-page .ride {
  position: relative;
  box-sizing: border-box;
  width: 67px;
  height: 62px;
  padding: 3px 4px;
  text-align: center;
  color: #e8e4da;
  background: linear-gradient(#3a3f4c, #262a33);
  box-shadow: ${'inset 1px 1px 0 #7c8292, inset -1px -1px 0 #15171d'};
}
.rts-page .ride svg {
  display: block;
  width: 34px;
  height: 34px;
  margin: 0 auto;
}
.rts-page .ride span {
  display: block;
  font: 11px/13px monospace;
  white-space: nowrap;
}
.rts-page .ride .bar {
  display: block;
  height: 4px;
  margin: 1px 0;
  background: #07080b;
}
.rts-page .ride .bar.hp i,
#rts-side .ride .bar.hp i {
  display: block;
  height: 100%;
  background: linear-gradient(#b4ec92, #5da33a);
}
.rts-page .ride.sel {
  outline: 2px solid #fff;
}
.rts-page .ride.due {
  color: #f2c94c;
}
.rts-page .ride.lost {
  color: #c2665c;
  opacity: 0.65;
}
.rts-page .ride.buy strong {
  position: absolute;
  top: 2px;
  right: 3px;
  font-size: 13px;
  text-shadow: 0 1px 0 #000, 0 0 4px #000;
}
.rts-page .ride.buy svg {
  margin-top: 6px;
  width: 36px;
  height: 36px;
}
.rts-page .ride.buy.can {
  background: linear-gradient(#5d5127, #332d1a);
  box-shadow: 0 0 0 1px #f2c94c;
}
.rts-page .ride.buy.can strong {
  color: #f2c94c;
}
.rts-page .ride.buy.off {
  color: #8b8d96;
}
/* Loading: the cards' dial (../skin.ts) over the tile, its word above it. */
.rts-page .ride.load {
  background: linear-gradient(#2f4a5c, #1a2833);
  box-shadow: 0 0 0 1px #7cc4ec;
  transition: --load 0.26s linear;
}
.rts-page .ride.load span {
  position: relative;
}
.rts-page .ride.held {
  color: #f2c94c;
}
.rts-page .ride.held .clock {
  filter: saturate(0);
}
.rts-page .ride.hover {
  filter: brightness(1.3);
}
/* A fourth part in the sidebar: in a low window the radar and the cards give way sooner. */
@media (max-height: 819px) {
  #rts-side.motored #rts-radar {
    width: 205px;
    height: 217px;
  }
  #rts-side.motored h2 {
    margin: 7px 0 4px;
  }
}
`;
