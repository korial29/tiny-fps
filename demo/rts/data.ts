// The tactics camera's numbers (a proof of concept, 2026-12-19: does the engine draw a Ground
// Control-like view of a match?). Heights are over the flags' mean height, the level the fights
// keep to on every map (Highline's roofs stand 94 m over its street).

/** Metres over the fights' level: the closest and the farthest zoom, and the start. */
export const [LOW, HIGH, START] = [15, 70, 40];
/** Pitch down, radians: at the closest zoom and at the farthest (steeper from higher up), within PITCH. */
export const [PITCH_LOW, PITCH_HIGH] = [(40 * Math.PI) / 180, (60 * Math.PI) / 180];
export const PITCH = [(40 * Math.PI) / 180, (65 * Math.PI) / 180] as const;
/** Degrees added to the game's 70° field of view: a longer lens flattens the view as a tactics game's. */
export const FOV_ADD = -20;
/** Pan speed in heights a second (a fixed share of what is seen, whatever the zoom). */
export const PAN = 1.2;
/** Turn speed (Q/E), radians a second; the mouse's radians a pixel with the right button held. */
export const TURN = 1.6;
export const DRAG_TURN = 0.006;
/** The zoom's factor a wheel notch (deltaY 100). */
export const ZOOM = 1.15;
/** CSS pixels from the window's edge that pan. */
export const EDGE = 8;
/** Metres the target may stray past the brushes' box and the bases' box, each. */
export const [MARGIN, BASES_MARGIN] = [10, 60];
/** The key that switches between the tactics view and the hero's eyes (free in the game, input.ts). */
export const SWITCH = 'Tab';
/** CSS pixels a pixel of the markers (marks.ts), their outline and the hero's colour. */
export const MARK_PX = 2;
export const OUTLINE = '#14161c';
export const HERO_COLOR = '#ffd23f';
/** The sun's shadow window in the tactics view: centred on the target, this many heights a side, SUN_AREA at least. */
export const SHADOW_SPAN = 2.6;
/** The fog's density in the tactics view, times the map's: from 70 m up Highline's haze washed the city out. The hero's eyes keep the map's. */
export const FOG = 0.35;
/** CSS pixels of a mouse travel under which a press is a click, not a drag. */
export const CLICK_PX = 5;
/** CSS pixels from a marker a click picks it within. */
export const PICK_PX = 14;
/** Seconds the move flag stands where an order lands. */
export const FLAG_TIME = 1.5;
/** Seconds the Tab button (tab.ts) blinks after each hero takeover (the main session, 2026-12-20; DEATH_VIEW is shared/tactics/data.ts's). */
export const TAKEOVER_BLINK = 5;
/** Seconds the word of a plane come stays over the view (news.ts). */
export const NEWS_TIME = 5;

/**
 * The cut-away's radius round each fighter drawn, metres, on the maps whose scenery hides the
 * fights from over them (overview.ts `cut`, render/cut/, 2026-12-20): Landfall's palms and canopy,
 * Seraphfall's chains and the floors over its lower lanes; generated variants by their scenery.
 * Highline's and Tranquility's are seen from over them as they are: not listed, never cut.
 */
export const CUTAWAY: Partial<Record<string, number>> = { beach: 4.5, seraph: 4.5 };
