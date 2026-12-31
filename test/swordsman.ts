// Test helper: the katana is the ninja's alone (the user, 2026-12-31): his body and his runners, for what is tested of it.
import { createBody } from '../src/client/body/create';
import { animate } from '../src/client/soldier/animate';
import { createRunner } from '../src/client/soldier/runner';
import { ROLE } from '../src/shared/kit';
import type { Choice } from '../src/shared/types';

export const NINJA_LOOK = { role: ROLE.NINJA } as Choice;

/** The own body of a ninja. */
export const swordBody = (...a: Parameters<typeof createBody>) => {
  const body = createBody(...a);
  body.wear(0, [0.8, 0.6, 0.5], true);
  return body;
};

/** animate() with every runner a ninja, out of his class's ready stance: the katana's own hold is what is tested. */
export const swordsmen = (
  book: Parameters<typeof animate>[0],
  others: Parameters<typeof animate>[1],
  dt: number,
) => {
  animate(book, others, dt, undefined, undefined, undefined, undefined, {
    get: () => NINJA_LOOK,
  } as unknown as Map<number, Choice>);
  for (const r of book.values()) {
    r.plain = true;
  }
};

export const swordRunner = (p: Parameters<typeof createRunner>[0]) =>
  createRunner(p, undefined, 0, NINJA_LOOK, false, true);
