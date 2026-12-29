// What Auto picked and why, in one short line for the Options menu.
import { DETAIL_NAMES } from '../details/data';
import { PIXEL_SIZES } from '../options/pixel';
import { SHADOW_NAMES } from '../render/cascade/levels';
import type { Saved } from './types';

export const told = (saved: Saved | undefined): string => {
  const { picks, costs, why } = saved ?? {};
  if (!picks) {
    return 'Picks the settings that hold 60 fps on this machine.';
  }
  const quality = PIXEL_SIZES.find(([s]) => s === picks.quality)?.[1];
  const what = `${quality} quality, ${SHADOW_NAMES[picks.shadows]} shadows, ${DETAIL_NAMES[picks.details]} details`;
  switch (why) {
    case 'software':
      return `${what}: no graphics card is drawing.`;
    case 'slow':
      return `${what}: the test ran out of time.`;
    case 'late':
      return `${what}: lowered after a match that lagged.`;
    default:
      return `${what}: High takes ${costs!.ms.high.toFixed(0)} ms a frame, 60 fps allows 16.`;
  }
};
