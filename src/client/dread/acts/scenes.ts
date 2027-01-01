// The scene of each act of the Dreadnought's.
import { ACT } from '../../../shared/boss/data';
import { dies, executed, kneels, rises, stunned } from './beaten';
import { aims, charges, coils, heaves, pounds, turns } from './core';
import { fights, launches, looks, raises, spins, sprays, stamps, vents, wakes } from './fortress';
import { orders, watches } from './command';
import { DEAD, EXECUTION } from './moment';
import type { Scene } from './moment';

const SCENES: Record<number, Scene> = {
  [ACT.FIGHT]: fights,
  [ACT.REST]: looks,
  [ACT.WAKE]: wakes,
  [ACT.SPIN]: spins,
  [ACT.SPRAY]: sprays,
  [ACT.MISSILES]: launches,
  [ACT.STOMP_WIND]: raises,
  [ACT.STOMP]: stamps,
  [ACT.VENT]: vents,
  [ACT.RAM_WIND]: coils,
  [ACT.RAM]: charges,
  [ACT.SLAM_WIND]: heaves,
  [ACT.SLAM]: pounds,
  [ACT.BEAM_WIND]: aims,
  [ACT.BEAM]: turns,
  [ACT.ORDER]: orders,
  [ACT.WATCH]: watches,
  [ACT.KNEEL]: kneels,
  [ACT.BROKEN]: stunned,
  [ACT.RISE]: rises,
  [EXECUTION]: executed,
  [DEAD]: dies,
};
export const sceneOf = (scene: number): Scene => SCENES[scene] ?? fights;
