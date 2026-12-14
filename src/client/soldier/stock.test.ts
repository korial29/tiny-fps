// The laser rifle reloaded without its stock going through the right arm or the chest: the four builds.
import { ROLE } from '../../shared/kit';
import { stockCases } from './stock.check';

stockCases([
  ['the man', {}, ROLE.MARINE, 0, true],
  ['the woman', {}, ROLE.MARINE, 1, true],
  ['bare skin', {}, ROLE.MARINE, 0, false],
  ['the astronaut', {}, ROLE.ASTRONAUT, 0, true],
]);
