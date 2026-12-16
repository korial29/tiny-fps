// A campaign to look at a screen with (?campaign=<screen>, dev server only): not saved.
import { begin, record } from '../../src/client/campaign/state';
import type { Campaign } from '../../src/client/campaign/state';
import { ROLE } from '../../src/shared/kit';
import type { View } from './view';

const steps = (c: Campaign, ...won: boolean[]) => won.reduce((k, w) => record(k, w), c);

export const sample = (want: View): Campaign => {
  const c = begin(ROLE.NINJA, 4);
  return want == 'over'
    ? steps(c, true, false, false, false)
    : want == 'won'
      ? steps(c, true, false, true, true, true)
      : want == 'progress' || want == 'stage'
        ? steps(c, true, false, true)
        : c;
};
