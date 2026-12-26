// The katana's sounds by their SOUND id (data.ts), which render() forges with the game's layers.
import { SOUND } from '../sounds';
import { ACROSS, CLASH, DEEP, DRAW, HEAVY, HIT, KILL, PARRY, SHEATHE, SLASH, THRUST } from './data';
import type { Blow } from './forge';

export const STEEL: Record<number, Blow> = {
  [SOUND.IGNITE]: DRAW,
  [SOUND.DUEL_CLASH]: CLASH,
  [SOUND.KATANA_THRUST_A]: THRUST,
  [SOUND.KATANA_THRUST_B]: THRUST,
  [SOUND.KATANA_ACROSS_A]: ACROSS,
  [SOUND.KATANA_ACROSS_B]: ACROSS,
  [SOUND.KATANA_SLASH_A]: SLASH,
  [SOUND.KATANA_SLASH_B]: SLASH,
  [SOUND.KATANA_HEAVY_A]: HEAVY,
  [SOUND.KATANA_HEAVY_B]: HEAVY,
  [SOUND.KATANA_HIT_A]: HIT,
  [SOUND.KATANA_HIT_B]: HIT,
  [SOUND.KATANA_DEEP]: DEEP,
  [SOUND.KATANA_KILL]: KILL,
  [SOUND.KATANA_SHEATHE]: SHEATHE,
  [SOUND.KATANA_PARRY]: PARRY,
};
