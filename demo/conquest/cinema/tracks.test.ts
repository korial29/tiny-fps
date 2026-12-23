import { describe, expect, it } from 'vitest';
import { ROLE } from '../../../src/shared/kit';
import { SONGS } from '../../../src/client/sfx/conquest/themes';
import { ONCE } from '../../../src/client/sfx/conquest/ids';
import { NEXT, aheadOf, loopOf, scored, stingOf } from './tracks';
import type { SceneId } from './scene';

describe('the conquest’s scenes and their themes (the user, 2026-12-16)', () => {
  it('leave the intro to the narrator, the title page’s theme silent too (2026-12-23)', () => {
    const intro = { scene: 'intro', faction: ROLE.MARINE } as const;
    expect(loopOf(intro)).toBeUndefined();
    expect(scored(intro)).toBe(true);
    expect(aheadOf(intro)).toBe('map');
    expect(aheadOf({ scene: 'pick' })).toBeUndefined();
  });

  it('give the map, the briefing and the two endings their own', () => {
    const scenes: SceneId[] = ['map', 'briefing', 'lost', 'palace'];
    expect(scenes.map(scene => loopOf({ scene, faction: ROLE.MARINE }))).toEqual([
      'map',
      'briefing',
      'fallen',
      'palace',
    ]);
  });

  it('roll the credits to the palace’s theme, the one the victory plays (2026-12-19)', () => {
    expect(loopOf({ scene: 'credits', faction: ROLE.NINJA })).toBe('palace');
  });

  it('keep the title page’s theme at the pick, and stop in a match', () => {
    expect(loopOf({ scene: 'pick' })).toBeUndefined();
    expect(scored({ scene: 'pick' })).toBe(false);
    expect(loopOf(undefined)).toBeUndefined();
    expect(scored(undefined)).toBe(false);
    expect(scored({ scene: 'map', faction: ROLE.MARINE })).toBe(true);
  });

  it('play the fanfare or the defeat once after a match, then the scene’s own', () => {
    expect(stingOf({ scene: 'map', after: true })).toBe('won');
    expect(stingOf({ scene: 'lost', after: false })).toBe('lost');
    expect(stingOf({ scene: 'map' })).toBeUndefined();
    expect([...ONCE].sort()).toEqual(['lost', 'won']);
  });

  it('name only themes that exist', () => {
    const named = [...Object.keys(NEXT), ...Object.values(NEXT).flat()];
    expect(named.every(id => id in SONGS)).toBe(true);
  });
});
