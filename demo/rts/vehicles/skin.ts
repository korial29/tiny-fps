// The vehicles' own touches to the consoles' looks (skin.ts): their parts are the squads' own classes.
export const RIDE_SKIN = `
/* Its own backdrop, as the classes' tiles have theirs. */
.rts-page img.car {
  background: radial-gradient(circle at 50% 40%, #7b879c, #262c38 75%);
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
`;
