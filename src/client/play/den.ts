// What a map sounds like where its own chunks tell it: the caves (sfx/caves/), else the halberds of the Dictator's guards alone
// where they are met, in his palace (sfx/halberd/).
import type { World } from '../../shared/world';
import { cavesKit } from '../caves/kit';
import { guarded, guardsKit } from '../guards/kit';
import type { Audio } from '../sfx/audio';
import type { Den } from '../sfx/caves';

export const denOf = (world: Pick<World, 'caves' | 'def'>, audio: Audio): Den | undefined => {
  if (world.caves) {
    return cavesKit.createDen?.(world.caves.def, audio);
  }
  const halberds = guarded(world.def) ? guardsKit.createHalberds?.(audio) : undefined;
  return (
    halberds && {
      ahead: halberds.ahead,
      feet: to => to,
      frame: ({ me, others, eye, film }) => halberds.frame(me, others, eye, film),
    }
  );
};
