// The pixel-art mode's numbers (render/pixel/). The Comic look and the Auto grain were deleted
// (the user, 2026-12-18): the pixel mode alone is improved, in three qualities (options/pixel.ts).

/**
 * CSS pixels to an art pixel, along each side: 2, as the merged demo (demo/pixel.html, scale 2)
 * that the user chose the look on (2026-12-15). One art pixel is 4 device pixels on a 2x screen.
 * The pictures' (portrait.ts: the cards, the lobby's character); the match's frame takes the
 * Options tab's grain (options/pixel.ts pixelSize(), Fine by default).
 */
export const ART = 2;
/**
 * How the picture is blown up onto the canvas (upscale.ts): 0 the art pixels as squares (a
 * nearest blit), 1 their borders smoothed, 2 their corners cut on the diagonals, 3 both. The
 * user chose 2 on the comparison (2026-12-16): the stairs of the diagonals become slopes, the
 * pixels stay square elsewhere; 1 and 3 only blurred them.
 */
export const UPSCALE = 2;

/**
 * The outline: drawn on the near side of a depth step, where the neighbour stands more than
 * OUTLINE_STEP metres plus OUTLINE_REL of the depth behind where the pixel's own surface would
 * put it (demo/pixel: 0.12 m, and 0.06 of the depth in first person). The user, 2026-12-17 (ink
 * outlines after a comic reference): 0.05 m and 0.025, so the armour plates' borders and the
 * panels' steps draw too; the carried-on surface keeps a floor seen at a grazing angle clean.
 */
export const OUTLINE_STEP = 0.05;
export const OUTLINE_REL = 0.025;
/**
 * The ink's colour (upscale.ts): the picture's own under it darkened to OUTLINE_DARK, its
 * saturation times OUTLINE_SAT. Black ink with a hint of the surface's hue (the user, 2026-12-17:
 * ink outlines after a comic reference; demo/pixel's 0.35 and 1.4 read as darkened colour).
 */
/* The user, 2026-12-18 (a painted-comic FPS as reference): dark brown ink carrying the surface's
 * hue, not near black: 0.08 and 0.6 read black on every surface; 0.3 keeps it dark, the
 * saturation times 1.6 turns the beige, olive and rust surfaces' ink brown. */
export const OUTLINE_DARK = 0.3;
export const OUTLINE_SAT = 1.6;
/**
 * The ink's tint, times OUTLINE_DARK (about a luminance of 1): a warm brown, so a line on a grey or
 * white surface (Highline's concrete, the moon's dust) reads dark brown too, as the reference's
 * (the user, 2026-12-18).
 */
export const OUTLINE_TINT = [1.2, 0.98, 0.72];
/**
 * A crease (the normal turning on one surface, convex) over CREASE_MIN draws an ink line,
 * CREASE_INK of the outline's width, where both pixels face the eye at least CREASE_FACING (the
 * cosine): none at a rim. The user, 2026-12-17 (ink outlines after a comic reference): a sharp
 * crease draws dark ink, no longer a light line (demo/pixel's way, 0.35 brighter); CREASE_MIN,
 * the map's, 0.15 (1 - cos 32 degrees) so more panel breaks draw; the bodies' 1 - cos 40
 * degrees: the armour's panels and the boxes' edges turn more, the facets of a smooth head less (demo/pixel's 0.125 lit every facet of the face, its 3 times for skin none).
 */
export const CREASE_MIN = 0.15;
export const CREASE_INK = 0.6;
/**
 * How many pixels off the crease's normal is read on the map (edges.ts): 2, so a bevelled edge
 * whose turn spreads over two fine pixels draws (the user, 2026-12-17: the parapet's edges). The
 * bodies (the runners, the held weapons) keep the next pixel's and CREASE_BODY, 1 - cos 40
 * degrees: over two pixels, or at 0.15, a face's facets and a foe 10 m off drew specks.
 */
export const CREASE_SPAN = 2;
export const CREASE_BODY = 0.23;
export const CREASE_FACING = 0.35;
/**
 * Which of the two pixels on each side of a crease draws it, so it is one pixel wide and unbroken:
 * the one that faces the eye more (a face seen at a grazing angle, the top of a box at eye height,
 * broke it into dots), at least CREASE_FACING, the other at least CREASE_RIM. When they face it
 * within CREASE_TIE of each other, the one CREASE_BIAS picks (n - m along it, demo/pixel's way): no
 * pair of axis normals is square to it.
 */
export const CREASE_RIM = 0.1;
export const CREASE_TIE = 0.05;
export const CREASE_BIAS = [0.31, 1, 0.57];
/**
 * The lines fade out with the distance, from FADE_NEAR to FADE_FAR metres, where the haze has
 * the far roofs: a line there would draw what the fog hides. The user, 2026-12-17 (ink outlines
 * after a comic reference): they fade later, from 50 to 140 m (40 to 120 before; 60 to 160 drew
 * the far facades' windows as black dots from the wide camera), so the ink
 * still reads at mid-range.
 */
export const FADE_NEAR = 50;
export const FADE_FAR = 140;
/**
 * The ink drawn at the canvas's resolution (the user, 2026-12-17: smooth lines, thicker than an
 * art pixel, after a comic reference; then bolder, 5 px near, thinning out to 80 m, not 3 to 40 m): the edges pass (edges.ts) marks each art pixel on a line
 * with its width, in the picture's alpha; the scale-up pass (upscale.ts) sums a Gaussian of
 * INK_SIGMA art pixels round each marked pixel, weighted so a straight line comes out at its
 * width, and inks where the sum passes 1, its border smoothed over one canvas pixel. The
 * width, in CSS pixels: INK_WIDE up to INK_CLOSE metres, thinning to INK_THIN at INK_DISTANT, then
 * the fade above. Under a device pixel the line keeps that width and lightens instead.
 * Then thin (the user, 2026-12-17; 5 px read forced, hard to read in a match): 1.5 px near.
 * INK_THIN keeps a fifth of INK_WIDE.
 */
export const INK_WIDE = 1.5;
export const INK_THIN = 0.3;
export const INK_CLOSE = 4;
export const INK_DISTANT = 80;
export const INK_SIGMA = 0.9;
/** The enemies a frame marks with their team's colour (render/pixel/marks.ts), the nearest first. */
export const FOES = 16;
/** A foe's pixels: within FOE_REACH metres of his axis (his arms and his gun), from his feet to his head and a little over. */
export const FOE_REACH = 0.8;
/**
 * The foliage's lines (KIND.LEAF; the user, 2026-12-15: Landfall's forest read too busy): none
 * between two leaves or trunks and no crease, only its silhouette on the rest, fading out from
 * LEAF_FADE_NEAR to LEAF_FADE_FAR metres.
 */
export const LEAF_FADE_NEAR = 12;
export const LEAF_FADE_FAR = 35;
/**
 * A foe's outline (the user, 2026-12-15: it must read as his team's colour, on a red marine too):
 * the dark line on his edge as anyone's, and outside it, on the pixel beyond, his team's colour at
 * full value, its saturation times TEAM_SAT.
 */
export const TEAM_SAT = 1.5;
/**
 * The picture's saturation times PIXEL_SAT, in the scale-up pass (upscale.ts), under the ink. The
 * user, 2026-12-18 (a painted-comic FPS as reference: "couleur trop saturée"): a muted, earthy
 * palette, low chroma at high value. It mutes the team line too (TEAM_SAT 1.5 times it, about
 * 1.2), which still reads red against blue.
 */
export const PIXEL_SAT = 0.8;
/**
 * Far foes (the user, 2026-12-16: an enemy far off must stay readable, it is an FPS): his team
 * line and his dark outline never fade with the distance (FADE_* is for the scenery); beyond
 * FOE_WIDE metres, where he is about a dozen art pixels tall, the team line is two pixels wide
 * (edges.ts); and the haze takes FOE_HAZE of its share on him (bands.ts FOG_BANDS).
 */
export const FOE_WIDE = 45;
export const FOE_HAZE = 0.4;
/**
 * A conquest capital's champion (Session.gilded, the user, 2026-12-18: in gold, to tell him apart):
 * his outline is gold rather than his team's, so he reads as the champion where his body is a few
 * art pixels wide; only foes are outlined, so it still says foe.
 */
export const CHAMPION_LINE = '#ffc23a';

// The light (bands.ts), soft since 2026-12-29: the user picked it over the 4 lit bands he chose on
// demo/pixel (2026-12-15) and over a trial of 7. The sun, the ambient, the fill, the glows and the
// occlusion run on without steps; the hue shift, the haze's and the sky's bands stay. The numbers
// the demo still shares are read from here (demo/pixel/data.ts); its 4 bands are its own.

/**
 * The sun's share is its cosine times the shadow, times SUN_GAIN: the exposure of the 4 bands, which
 * lifted the light round the forms so that most of him reads lit (their BAND_LIFT, 2026-12-15).
 */
export const SUN_GAIN = 1.12;
/**
 * It rises from nothing up to this cosine: a face the sun only grazes stays in shadow, as in the 4
 * bands. Without it Seraphfall's carved pillars showed their triangles as wedges (2026-12-29).
 */
export const SUN_TOE = 0.25;
/**
 * The light's index the scene writes for the lines' pass (bands.ts BAND_WRITE, two bits): its share
 * in this many bands, 0 the shadow, for the occlusion there and the clean-up of a lone pixel.
 */
export const BANDS = 4;
/**
 * The hue shift: the shadow band is the albedo times SHADE (cooler, a touch more saturated), the
 * brightest band the albedo times LIGHT (warmer); the bands between blend the two. The game keeps
 * each map's own exposure: it shifts the hue by them, each brought to a luminance of 1 (bands.ts).
 */
export const SHADE = [0.42, 0.45, 0.68];
export const LIGHT = [1.12, 1.04, 0.9];
/**
 * The game's hue shift (bands.ts), as strong as SHADE and LIGHT's but toward each map's own colours
 * (the user, 2026-12-15: a fixed SHADE stacked on the maps' blue ambient turned shadows violet):
 * the shadow band toward the hue of the sky's ambient (H[0]), the top band toward the sun's (X),
 * each at a luminance of 1 (the map's exposure kept), HUE_SHIFT of the way from white.
 */
export const HUE_SHIFT = 1;
/**
 * The shadow band's share of it (the user, 2026-12-15: at full strength Highline's grey concrete
 * turned navy and violet in shadow): a subtle cool, the concrete still grey.
 */
/* The user, 2026-12-18 (a painted-comic FPS as reference: shadows warm or neutral, never blue):
 * -0.3, away from the sky's hue: Highline's blue ambient (0.3 turned its shadows slate blue, 0.1
 * still did) comes out a neutral grey; Seraphfall's purple shade only greys a little, the moon's
 * black stays. */
export const HUE_COOL = -0.3;
/** The top band's share of it (the user, 2026-12-15: the lit floors read warmer than the classic picture's). */
/* The user, 2026-12-18 (the painted-comic reference's warm, soft light): 0.15. */
export const HUE_WARM = 0.15;
/** Landfall's sea in steps (PIXEL_SEA): its fresnel (the sky it mirrors) rounded to 1 / SEA_STEPS. */
export const SEA_STEPS = 8;
/**
 * Its depth in steps where it tints the water (PIXEL_DEPTH; the user, 2026-12-15: effects as crisp
 * pixel art): the root of the depth rounded to 1 / DEPTH_STEPS, so the shallows turn from turquoise
 * to blue in flat bands, wide where the colour moves fast (0, 6, 25, 56 cm, 1 m...); the foam keeps
 * the true depth along the sand.
 */
export const DEPTH_STEPS = 4;
/**
 * How far (in bands) the bed's noise moves the sea's depth bands' edges (bands.ts DEPTH_BANDS): the
 * depth is linear across the shore's large triangles, and its bands' edges were long straight
 * diagonals (the user, 2026-12-15); moved, they wind as contours on the bed.
 */
export const DEPTH_WOBBLE = 0.9;
/**
 * The caustics on the bed under it (landfall/water.ts GRAIN's lc, 0 to 0.44) floored to steps of
 * CAUSTIC_STEP: flat lines of light rather than a fine shimmer.
 */
export const CAUSTIC_STEP = 0.12;
/**
 * The ambient's share where no sun falls, rising with the sun's to the whole in full light (the
 * user, 2026-12-15: the light must read on the volumes, as the demo's marine).
 */
/* The user, 2026-12-18 (the painted-comic reference: light shadows, high value): 0.92. */
export const BAND_SHADOW = 0.92;
/**
 * The ambient by the true normal's height (bands.ts; the user, 2026-12-15: a runner seen against
 * the sun read as one flat tone): times 1 + AMBIENT_DEPTH of it, facing down (darker), and
 * AMBIENT_UP of that facing up (a little lighter, the lit roofs pale already); walls keep theirs.
 */
/* The user, 2026-12-18 (the painted-comic reference's light shadows): 0.3, the undersides less dark. */
export const AMBIENT_DEPTH = 0.3;
export const AMBIENT_UP = 0.35;
/** The demo's sky: a vertical gradient from the horizon to the zenith, cut into this many bands. */
export const SKY_BANDS = 4;
/**
 * The haze in steps (bands.ts): the share of it a pixel takes rounded to a multiple of 1 / FOG_STEPS,
 * so the far roofs fade in flat layers rather than a smooth ramp.
 */
export const FOG_STEPS = 6;
/**
 * The game's sky cut into bands, per scenery (WorldDef.scenery, none for Highline): the clear sky's
 * gradient (SKY_RAMP, the horizon to the zenith) stepped along the root of the height, as it runs,
 * each band the gradient's colour at its middle (no darker cap at the top). Level on the screen (the
 * user, 2026-12-15: 8 on the angle read as heavy arcs, 16 as scanlines). 0: none; Seraphfall's sky (seraph-sky/) is its own,
 * round its gate, not that gradient.
 */
export const SKY_STEPS: Record<string, number> = {
  city: 7,
  moon: 7,
  beach: 7,
  seraph: 0,
  palace: 7,
  fort: 7,
  revolt: 7,
};
/**
 * The runners' fill light (bands.ts, the bodies' program alone; the user, 2026-12-15: a runner seen
 * against the sun read as one flat tone): a soft key from the camera's side, raised by FILL_UP and
 * set off to its right by FILL_SIDE, so its terminator crosses the body seen from the camera and
 * models the shadow side. FILL of the sun's light at most, and only where the sun leaves room (none
 * in full light): the sunlit side stays the lit one. FILL_RISE: its share is the cosine to it times
 * the first number less the second, the slope of the 3 steps it had until 2026-12-29.
 */
export const FILL = 0.3;
export const FILL_UP = 0.7;
export const FILL_SIDE = 0.5;
export const FILL_RISE = [1.5, 0.25];
/**
 * The skin's light (bands.ts SKIN_LIGHT) from three planes, the undersides, the shadow side and the
 * lit side, each with the sun's share SKIN_PLANES of it plus the light that bleeds through skin
 * (the classic picture's wrap, a soft red-brown; the user, 2026-12-21: the marine's face had black
 * shadows under the jaw, the brows and the nose). The user, 2026-12-24 ("his face has shadow
 * artefacts"): the sun's bands, the fill's, the ambient's and the wrap's steps each cut a face
 * along their own edges, whose crossings read as dirt; one set of planes takes the place of all
 * four. Since 2026-12-29 (the soft light) they run into each other: wholly lit from the sun's cosine
 * SKIN_LIT; an underside where the true normal's height, plus twice the sun's cosine, passes under
 * -SKIN_UNDER, over SKIN_SOFT each way: the jaw, the brows and the nose, not a cheek that leans a
 * little; its ambient times SKIN_DIM.
 */
export const SKIN_PLANES = [0, 0.25, 0.8];
export const SKIN_LIT = 0.35;
export const SKIN_UNDER = 0.5;
export const SKIN_SOFT = 0.15;
export const SKIN_DIM = 0.7;

// The effects in the pixel mode (the user, 2026-12-15: crisp pixel art, hard edges, few flat levels).

/**
 * How the mode draws the effects (Targets.art): what glows at least TRACE of its pixels wide, so a
 * bolt or a trail far off is a line, not dots (beams/floor.ts); the bloom (kept, the user,
 * 2026-12-15) at BLOOM of its weight, cut into BLOOM_STEPS flat rings; the opacity of the smoke
 * (the rockets' puffs, Landfall's plumes) and its flames in PUFF_STEPS steps, dithered (DITHER in
 * shader/pieces.ts).
 */
export const TRACE = 1;
export const BLOOM = 0.4;
export const BLOOM_STEPS = 4;
/**
 * The share of the bloom's grey (its least channel) taken off it: at 0.5 weight and grey kept, the
 * Tesla bolt's white core bloomed into a pale haze that washed out the core and the floor round it
 * (the user, 2026-12-15); its hue alone reads as the bolt's glow.
 */
export const BLOOM_GREY = 0.85;
export const PUFF_STEPS = 3;
/**
 * The smoke's gain (the ninja's clouds, Landfall's plumes, the rockets' puffs; pxs()): solid where
 * its opacity passes 1 / SMOKE_BODY, a fringe two pixels wide dithered round that edge (the user, 2026-12-15: a cloud that
 * blocks the sight as the classic one, not a screen door over all of it).
 */
export const SMOKE_BODY = 5;

/** Kazehime as a spirit (bands.ts SPIRIT_DOOR): the layers under `under`; how much of a fold that faces the eye shows, and more by its own opacity; the cosines between which her outline turns whole. */
export const SPIRIT = { under: -3.2, body: 0.36, folds: 0.3, rim: [0.15, 0.5] } as const;

/**
 * Art pixels drawn past each side of the screen (turn.ts): the picture is shifted by the part of a
 * pixel its snapped look leaves over, at most half a pixel each way, and the margin fills what the
 * shift uncovers.
 */
export const MARGIN = 1;
/**
 * The yaw snaps by a pixel's angle over the cosine of the pitch, so one step moves the view's centre
 * by one pixel, looking up or down too; under PITCH_COS (60 degrees) the cosine is held, or a step
 * would turn the picture about its centre by many pixels at its edges.
 */
export const PITCH_COS = 0.5;

/**
 * Ultra (options/pixel.ts NATIVE; the user, 2026-12-28): the most device pixels it draws, a 4K
 * screen's; past them the canvas is scaled down to as many (a 5K screen at 2x draws 77 % a side).
 * High's canvas stays under MAX_PIXELS (render/constants.ts).
 */
export const NATIVE_PIXELS = 3840 * 2160;

/**
 * Soft ambient occlusion (edges.ts; the user, 2026-12-18, after a painted-comic reference: darker
 * inner corners and contact shade under and behind things, warm, never a black halo). Each pixel's
 * place is found from its distance and the view rays, then AO_SAMPLES neighbours AO_RADIUS metres
 * round it on the screen (AO_PX art pixels at the least and the most) are read: those standing
 * over its surface (their way out of it more than AO_BIAS of a cosine) and within the radius
 * shade it, less the farther (none at the radius), weighted by AO_GAIN; a tap nearer than AO_FINE metres
 * (from its first to its second number) shades less, so a louvre's slats or a panel's relief do not
 * stripe themselves. What lies past the radius (the sky, a wall far behind a runner)
 * shades nothing, so a silhouette gets no dark rim. The share is even since 2026-12-29 (the soft
 * light; two flat steps before), less AO_TOE at its foot, a faint dirt on flat walls, and as much
 * at its top; it fades out from AO_FADE_NEAR to AO_FADE_FAR metres. Nothing nearer
 * than AO_NEAR metres (the own weapon and hands) shades or is shaded. At full share the colour is
 * multiplied by AO_DARK, a warm brown, on the shadow band, and by AO_LIT of that darkening on the
 * lit ones. AO_SAMPLES: 8, enough for two steps, left echoes of an edge on a flat wall when even;
 * 16 drew no better than 12.
 */
export const AO_SAMPLES = 12;
export const AO_RADIUS = 1.4;
export const AO_PX = [2, 20];
export const AO_BIAS = 0.15;
export const AO_GAIN = 6;
export const AO_FINE = [0.2, 0.45];
export const AO_TOE = 0.08;
export const AO_FADE_NEAR = 30;
export const AO_FADE_FAR = 70;
export const AO_NEAR = 1.0;
export const AO_DARK = [0.5, 0.46, 0.42];
export const AO_LIT = 0.8;
