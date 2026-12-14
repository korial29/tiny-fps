// The same, crouched.
import { ROLE } from '../../shared/kit';
import { MODE } from '../../shared/types';
import { stockCases } from './stock.check';

stockCases([
  ['crouched', { mode: MODE.CROUCH }, ROLE.MARINE, 0, true],
  ['the woman crouched', { mode: MODE.CROUCH }, ROLE.MARINE, 1, true],
]);
