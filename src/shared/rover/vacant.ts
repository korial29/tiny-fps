import type { Rover } from '../types';

/**
 * Whether a vehicle's slot is empty (Room.slots, the tactics' vehicles, 2026-12-22): no health and
 * no wreck, which a vehicle never is otherwise (hurt() at 0 wrecks it, renew() makes it whole). The
 * record keeps its place in the list, so no other vehicle changes index; nothing draws it, meets
 * it, hits it or gets in.
 */
export const vacant = (r: Pick<Rover, 'hp' | 'wreck'>): boolean => r.hp === 0 && !r.wreck;
