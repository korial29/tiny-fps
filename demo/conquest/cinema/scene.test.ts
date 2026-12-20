import { describe, expect, it } from 'vitest';
import { TITLE } from '../view';
import type { View } from '../view';
import { SCENE, createScenes } from './scene';
import type { SceneCue } from './scene';

describe('the scenes', () => {
  it('give every screen a scene, the level and the faction one pick', () => {
    for (const v of Object.keys(TITLE) as View[]) {
      expect(SCENE[v]).toBeDefined();
    }
    expect(SCENE.level).toBe(SCENE.faction);
    expect(new Set(Object.values(SCENE))).toEqual(
      new Set(['pick', 'intro', 'map', 'briefing', 'lost', 'palace', 'credits']),
    );
  });

  it('tell a change once, and the end of the scenes', () => {
    const s = createScenes();
    const heard: (SceneCue | undefined)[] = [];
    const off = s.on(c => heard.push(c));
    s.set({ scene: 'map', faction: 1 });
    s.set({ scene: 'map', faction: 1 });
    s.set({ scene: 'briefing', faction: 1 });
    s.set(undefined);
    expect(heard).toEqual([
      { scene: 'map', faction: 1 },
      { scene: 'briefing', faction: 1 },
      undefined,
    ]);
    off();
    s.set({ scene: 'pick' });
    expect(heard).toHaveLength(3);
    expect(s.now).toEqual({ scene: 'pick' });
  });
});
