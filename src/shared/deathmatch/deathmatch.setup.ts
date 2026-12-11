import { Room } from '../room';
import type { Rules } from '../types';

export const arena = (rules: Partial<Rules> = {}) => new Room({ mode: 'deathmatch', ...rules });
