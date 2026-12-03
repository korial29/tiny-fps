import type { Out } from '../../station/kit';
import { armoury } from './armoury';
import { computer } from './computer';
import { corridor } from './corridor';
import { dormitory } from './dormitory';

export const props = (o: Out) => {
  corridor(o);
  dormitory(o);
  armoury(o);
  computer(o);
};
