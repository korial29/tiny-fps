// The vehicles' own touches to the consoles' and the requisition's looks (skin.ts,
// requisition-skin.ts): their parts are the squads' own classes.
export const RIDE_SKIN = `
/* Its own backdrop, as the classes' tiles have theirs. */
.rts-page img.car,
#rts-req img.car {
  background: radial-gradient(circle at 50% 40%, #7b879c, #262c38 75%);
}
#rts-req .add svg,
#rts-req .slot svg {
  width: 72px;
  height: 72px;
}
#rts-req .add svg {
  grid-row: span 2;
}
#rts-req .slot svg {
  width: 52px;
  height: 52px;
}
#rts-req .step [data-car] {
  background: #8fd16a;
}
#rts-req .step [data-park] {
  background: #ff7a5c;
}
/* The jeep's card is as wide as a squad's, a third of the row. */
#rts-side .cards.motor > div {
  flex: 0 0 calc((100% - 12px) / 3);
}
#rts-side .card .pic > svg,
.rts-page .face > svg {
  display: block;
  width: 100%;
  height: 100%;
}
#rts-squads .ride.first {
  margin-left: 4px;
  padding-left: 11px;
  border-left: 1px solid #15171d;
  box-shadow: inset 1px 0 0 #596072;
}
/* The vehicles' row in a low window: the screen closes up, so that it shows whole. */
@media (max-height: 719px) {
  #rts-req .box:has(.row.motor) {
    padding: 8px 20px;
  }
  #rts-req .box:has(.row.motor) h1 {
    margin: 0;
  }
  #rts-req .box:has(.row.motor) h2 {
    margin: 6px 0 4px;
  }
  #rts-req .box:has(.row.motor) .add {
    padding: 5px 9px;
  }
  #rts-req .box:has(.row.motor) .step,
  #rts-req .box:has(.row.motor) .step span {
    height: 26px;
    line-height: 26px;
  }
  #rts-req .box:has(.row.motor) .slot {
    height: 56px;
    padding: 2px 6px;
  }
  #rts-req .box:has(.row.motor) :is(.foot, .keys) {
    margin-top: 5px;
  }
}
`;
