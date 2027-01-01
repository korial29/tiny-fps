// What only a glory kill draws, in a chunk of its own (glory/kit.ts loadGlory(); the user's agreement,
// 2026-12-27): the moves (moves.ts) with their poses in the killer's eyes and as the others see them,
// the xeno's own view of its kill (xeno/feast/eyes/), and the run through them at load (warm.ts).
import { createEyes } from '../xeno/feast/eyes/eyes';
import { marksOf } from './boss/marks';
import { createGlory } from './glory';
import {
  before,
  crying,
  falling,
  keeps,
  leaning,
  moveOf,
  played,
  seen,
  slid,
  snapped,
  spat,
  spurt,
  trail,
  trophyAt,
  wielding,
} from './played';
import { roomIn } from './room';
import { at as trackAt } from './track';
import { helmOf } from './trophy';
import { warmKills } from './warm';

export const kills = {
  before,
  createEyes,
  createGlory,
  crying,
  falling,
  helmOf,
  keeps,
  leaning,
  marksOf,
  moveOf,
  played,
  roomIn,
  seen,
  slid,
  snapped,
  spat,
  spurt,
  trackAt,
  trail,
  trophyAt,
  warmKills,
  wielding,
};

export type Kills = typeof kills;
