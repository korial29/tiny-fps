// The conquest's cinematic scenes (the user, 2026-12-16): each screen is one, full screen. The
// scene id is the hook for each scene's own 8-bit music (PR 6b): the conquest reports the scene
// it shows, and undefined when it shows none (a match, the title page).
import type { View } from '../view';

export type SceneId = 'pick' | 'intro' | 'map' | 'briefing' | 'lost' | 'palace';

/** The scene of each screen: the level and the faction are one pick. */
export const SCENE: Readonly<Record<View, SceneId>> = {
  level: 'pick',
  faction: 'pick',
  intro: 'intro',
  map: 'map',
  briefing: 'briefing',
  over: 'lost',
  done: 'palace',
};

/** What a scene listener hears: the scene, and the player's faction once picked (its class). */
export interface SceneCue {
  scene: SceneId;
  faction?: number;
}

export type SceneListener = (cue: SceneCue | undefined) => void;

/** Tells the listeners the scene on show, once a change: the same scene again is not news. */
export const createScenes = () => {
  const listeners = new Set<SceneListener>();
  let now: SceneCue | undefined;
  return {
    get now() {
      return now;
    },
    set(cue: SceneCue | undefined) {
      if (cue?.scene == now?.scene && cue?.faction == now?.faction) {
        return;
      }
      now = cue;
      listeners.forEach(l => l(cue));
    },
    /** Adds a listener; returns its removal. */
    on(l: SceneListener) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
  };
};
