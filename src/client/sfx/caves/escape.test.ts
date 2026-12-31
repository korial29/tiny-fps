// The guards' chief gets away, heard: his last words, then his vanishing on the frame he is gone, from where he is.
import { describe, expect, it } from 'vitest';
import { SAYS, VANISH } from '../../caves/cast/escape.data';
import { PARTING } from '../../voice/guard/parting';
import { GATHERS } from '../halberd/chief/vanish';
import { SOUND } from '../sounds';
import { escapePart } from './escape';
import { CHIEF, ESCAPES, THREATENS } from './mix';

describe('the chief’s escape', () => {
  const part = escapePart({ line: SAYS, vanish: VANISH, at: t => [t, 30, 2] });

  it('starts his vanishing so that its blow is the moment he is gone, at its own speed', () => {
    const [[at, id, who, , rate], ...more] = part.cues;
    expect([at + GATHERS, id, who, rate, more]).toEqual([VANISH, SOUND.CHIEF_VANISH, CHIEF, 1, []]);
    expect(part.at(who, 5)).toEqual([5, 30, 2]);
  });

  it('has him done speaking before he is gone, as loud as in his threat', () => {
    const { at, sprite, clip, db, tall } = part.said!;
    expect([at, sprite, clip]).toEqual([SAYS, PARTING.sprite, PARTING.clip]);
    expect(at + clip[1]).toBeLessThan(VANISH);
    expect(clip[1]).toBeGreaterThan(3);
    expect(db).toBe(THREATENS.db);
    expect(tall).toBe(ESCAPES.line.tall);
  });
});
