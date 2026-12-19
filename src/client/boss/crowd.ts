// The palace crowd's driver in a match on the palace (the boss mode's arena): its excitement and
// its wave each frame, which the vertex shader turns into motion (palace/crowd.ts). A stub for now
// (2026-12-19): the calm baseline, no wave. The fight's excitement is written apart (boss/excite.ts,
// `excitement(now)` and a win event); wiring it is the two lines marked below.
import { CROWD_CALM } from '../render/constants';
import type { Renderer } from '../render/types';

/** Tells `rd` the crowd's state for the frame drawn at `clock` seconds (its FrameView.now / 1000). */
export const driveCrowd = (rd: Renderer, _clock: number) => {
  // Wire: `excitement(_clock)` here.
  const excite = CROWD_CALM;
  // Wire: the frame clock's seconds at the win here (undefined before it).
  const ola: number | undefined = undefined;
  rd.setCrowd?.(excite, ola);
};
