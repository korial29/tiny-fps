// The conquest's cinematic scenes (the user, 2026-12-16): each screen is one, full screen. The
// scene id is the hook for each scene's own 8-bit music (PR 6b): the conquest reports the scene
// it shows, and undefined when it shows none (a match, the title page).
import type { View } from '../view';

export type SceneId = 'pick' | 'intro' | 'map' | 'briefing' | 'lost' | 'palace' | 'credits';

/** The scene of each screen: the level and the faction are one pick. */
export const SCENE: Readonly<Record<View, SceneId>> = {
  level: 'pick',
  faction: 'pick',
  // The story's opening is one scene, without music (the user, 2026-12-23).
  home: 'intro',
  game: 'intro',
  intro: 'intro',
  escape: 'intro',
  promotion: 'intro',
  welcome: 'intro',
  map: 'map',
  briefing: 'briefing',
  over: 'lost',
  done: 'palace',
  // The palace's briefing and its retry, the victory over the Dictator and the credits play the
  // palace's theme (the credits are a scene of their own for their look, cinema.css).
  palace: 'palace',
  retry: 'palace',
  victory: 'palace',
  credits: 'credits',
};

/**
 * What a scene listener hears: the scene, the player's faction once picked (its class), and on
 * the first scene after a match whether it was won (true) or lost (false).
 */
export interface SceneCue {
  scene: SceneId;
  faction?: number;
  after?: boolean;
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
      if (cue?.scene == now?.scene && cue?.faction == now?.faction && cue?.after == now?.after) {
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
