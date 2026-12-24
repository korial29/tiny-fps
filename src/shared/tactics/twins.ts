// The fighters' bots of a tactics match, twins of the other side's (2026-12-24). A bot draws its
// character (its aim, its reflexes) and its chances from its id, and the room gives red the even ids
// and blue the odd ones: the same bots met the same bots with the same luck in every match, and red's
// were the better. The bot itself, every mode's, is left as it is. No DOM.
import { Bot } from '../bot/index';
import { personaOf } from '../bot/persona';
import type { Persona } from '../bot/types';
import { hash } from '../maths/hash';
import type { Room } from '../room';

/** The bot of a side's fighter `mate` (his place among its bodies, by id): the character of that place, its chances the match's `seed`'s. */
export class Twin extends Bot {
  protected override readonly persona: Persona;

  public constructor(id: number, skill: number | undefined, mate: number, seed: number) {
    super(id, skill, mate);
    this.persona = personaOf(mate, skill);
    this.seed = Math.floor(hash(seed, mate, 0x7717) * 2 ** 32);
  }
}

/** Every bot of the room a Twin, at `skillOf` its team: the k-th body of each side has the same character and the same chances. */
export const twin = (
  room: Room,
  skillOf: (team: number) => number | undefined,
  seed: number,
): void => {
  const count = [0, 0];
  const bodies = room.players().sort((a, b) => a.info.id - b.info.id);
  for (const p of bodies) {
    const mate = count[p.info.team]++;
    if (p.bot) {
      p.bot = new Twin(p.info.id, skillOf(p.info.team), mate, seed);
    }
  }
};
