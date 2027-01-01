// The Jarl's acts as he plays them (docs/JARL.md), each a stance at a moment (moment.ts). A new act is
// a scene in the file of its phase and its line here.
import { ACT } from '../../../shared/boss/data';
import { broken, dead, executed, kneel, rise } from './beaten';
import { intro, order, watch } from './command';
import { ready, roar, spent } from './fight';
import {
  bare,
  hold,
  leap,
  restAfterHunt,
  sweep,
  windGrab,
  windLeap,
  windSweep,
  windThrow,
} from './hunt';
import { DEAD, EXECUTION } from './moment';
import type { Scene } from './moment';
import { flurry, howl, raked, windHowl } from './rage';

const rest: Scene = m => (m.after === ACT.FLURRY ? raked : (restAfterHunt[m.after] ?? spent))(m);

/** Each act's scene, by ACT; one with none is his plain stance. */
export const SCENES: Partial<Record<number, Scene>> = {
  [ACT.FIGHT]: ready,
  [ACT.REST]: rest,
  [ACT.ROAR]: roar,
  [ACT.INTRO]: intro,
  [ACT.ORDER]: order,
  [ACT.WATCH]: watch,
  [ACT.KNEEL]: kneel,
  [ACT.BROKEN]: broken,
  [ACT.RISE]: rise,
  [ACT.SWEEP_WIND]: windSweep,
  [ACT.SWEEP]: sweep,
  [ACT.THROW_WIND]: windThrow,
  [ACT.BARE]: bare,
  [ACT.LEAP_WIND]: windLeap,
  [ACT.LEAP]: leap,
  [ACT.GRAB_WIND]: windGrab,
  [ACT.HOLD]: hold,
  [ACT.FLURRY]: flurry,
  [ACT.HOWL_WIND]: windHowl,
  [ACT.HOWL]: howl,
  [EXECUTION]: executed,
  [DEAD]: dead,
};
export const sceneOf = (act: number): Scene => SCENES[act] ?? ready;
