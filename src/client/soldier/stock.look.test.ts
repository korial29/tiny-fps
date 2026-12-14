// The same, looking up, looking down and running.
import { ROLE } from '../../shared/kit';
import { GRAZE, stockCases } from './stock.check';

stockCases([
  ['looking up', { pitch: 0.6 }, ROLE.MARINE, 0, true, GRAZE[1]],
  ['looking down', { pitch: -0.7 }, ROLE.MARINE, 0, true, GRAZE[1]],
  ['running', { vz: -6 }, ROLE.MARINE, 0, true, GRAZE[1]],
]);
