// The blades' glory kills' sounds by their SOUND id (data.ts), which render() forges with the katana's.
import type { Blow } from '../katana/forge';
import { SOUND } from '../sounds';
import { BONE, DRAWN, FLESH, NECK, WRITHE } from './data';

export const GORE: Record<number, Blow> = {
  [SOUND.GLORY_BONE]: BONE,
  [SOUND.GLORY_FLESH]: FLESH,
  [SOUND.GLORY_DRAWN]: DRAWN,
  [SOUND.GLORY_WRITHE]: WRITHE,
  [SOUND.GLORY_NECK]: NECK,
};
