// The tactics demo's requisition screen (demo/rts/requisition.ts, 2026-12-20), over Highline's
// overview as the frozen tactics view frames it (the farthest zoom of rts.mjs's `rts-overview`).
// The picture is the page's own (the harness takes it from the screen, demo/shots-champion.ts
// DOM_SHOT). The page's `req` is the force picked, by the squad types' index: `rts-req` the
// default (Assault, Scouts, Heavy: 250 of 300), `rts-req-full` four squads (Scouts, Assault,
// Scouts, Assault: 280), `rts-req-one` one Heavy (190 left). Never moved to flatter a result; add a
// camera under a new name instead.
import rts from './rts.mjs';

const target = req => ({
  kind: 'map',
  page: { ...rts.page, req },
  cams: { 'rts-req': rts.cams['rts-overview'] },
  defaults: ['rts-req'],
});

export default target([0, 1, 2]);
export const rtsReqFull = target([1, 0, 1, 0]);
export const rtsReqOne = target([2]);
