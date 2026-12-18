// The pixel-art mode's numbers (render/pixel/).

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
export const OUTLINE_DARK = 0.08;
export const OUTLINE_SAT = 0.6;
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
 * Then thin (the user, 2026-12-17: "a thin line for the pixel mode, a stronger one for the comic
 * mode"; 5 px read forced, hard to read in a match): 1.5 px near, the comic's COMIC_INK above it.
 * INK_THIN keeps a fifth of INK_WIDE: edges.ts thins the comic's lines by that same share.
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
 * Far foes (the user, 2026-12-16: an enemy far off must stay readable, it is an FPS): his team
 * line and his dark outline never fade with the distance (FADE_* is for the scenery); beyond
 * FOE_WIDE metres, where he is about a dozen art pixels tall, the team line is two pixels wide
 * (edges.ts); and the haze takes FOE_HAZE of its share on him (bands.ts FOG_BANDS).
 */
export const FOE_WIDE = 45;
export const FOE_HAZE = 0.4;

// The light, the haze and the sky cut into bands (bands.ts), the numbers tuned on demo/pixel, the
// look the user chose (2026-12-15); the demo reads them from here (demo/pixel/data.ts).

/** Lit bands of the cel shading (the demo's `bands`), the darkest one the shadow. */
export const BANDS = 4;
/**
 * Added to N·L times (bands - 1) before it is floored into a band: over 0.5 the lit bands reach
 * further round the forms, so most of him reads lit and the cool shadow band stays a rim.
 */
export const BAND_LIFT = 0.7;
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
export const HUE_COOL = 0.3;
/** The top band's share of it (the user, 2026-12-15: the lit floors read warmer than the classic picture's). */
export const HUE_WARM = 0.1;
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
 * What glows on the map (the glow g of Seraphfall's lava and of its basalt's cracks, frag.ts) in
 * flat bands: each channel rounded to GLOW_STEPS steps an octave (a step a half of the brightness
 * apart), so the lava's ramp from dark red to white-yellow reads as a few flat colours.
 */
export const GLOW_STEPS = 2;
/**
 * The light's value steps between the bands (the user, 2026-12-15: the bands must read on the
 * volumes, as the demo's marine): the shadow band's ambient times BAND_SHADOW, the bands between
 * stepping up to the top band's full light.
 */
export const BAND_SHADOW = 0.85;
/**
 * The ambient in planes too (bands.ts; the user, 2026-12-15: a runner seen against the sun read as
 * one flat tone): the true normal's height rounded to 1 / AMBIENT_STEPS, the ambient there times
 * 1 + AMBIENT_DEPTH of it, facing down (darker), and AMBIENT_UP of that facing up (a little
 * lighter, the lit roofs pale already); walls keep theirs.
 */
export const AMBIENT_STEPS = 2;
export const AMBIENT_DEPTH = 0.45;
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
export const SKY_STEPS: Record<string, number> = { city: 7, moon: 7, beach: 7, seraph: 0 };
/**
 * The runners' fill light (bands.ts, the bodies' program alone; the user, 2026-12-15: a runner seen
 * against the sun read as one flat tone): a soft key from the camera's side, raised by FILL_UP and
 * set off to its right by FILL_SIDE, so its terminator crosses the body seen from the camera and
 * the shadow side reads in FILL_BANDS planes. FILL of the sun's light at most, and only where the
 * sun's band leaves room (none in the top band): the sunlit side stays the lit one.
 */
export const FILL = 0.3;
export const FILL_UP = 0.7;
export const FILL_SIDE = 0.5;
export const FILL_BANDS = 3;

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
 * The Auto grain (auto.ts, options/pixel.ts AUTO; the user, 2026-12-16): the GPU's time a frame,
 * timed from AUTO_WARM frames into a match (the programs linked, the textures up) over AUTO_FRAMES
 * frames, its AUTO_SHARE quantile taken. A grain's cost is that time scaled by its pixels against
 * the measured grain's (Fine at 4 times Coarse's pixels went from 4.6 to 19 ms up close on
 * Landfall, 2026-12-16: nearly all of it scales). Until 2026-12-18 one grain served every map:
 * the finest whose cost stayed under 8 ms, Coarse before the first measure, one coarser after a
 * match over 12 ms.
 * Per map since 2026-12-18 (options/pixel.ts AUTO): each map starts in Fine and the whole match is
 * watched, window after window of AUTO_FRAMES frames. A window whose frames miss 60 Hz (more than
 * AUTO_MISS_SHARE of them over AUTO_MISS_MS) while the GPU is loaded (over AUTO_DOWN ms) steps the
 * map one grain coarser. AUTO_CALM windows in a row without a missed frame (AUTO_CALM_SHARE at
 * most) and with the finer grain's cost, scaled by its pixels, under AUTO_BUDGET step it back one
 * finer. Both from the map's next match. Measured on Landfall under vsync (monkey, seed 1, 2 min,
 * 2026-12-18): Fine, Medium and Coarse all ran at 16.7 ms a frame, with 3, 6 and 6 frames over 20
 * ms out of 7 200, while the GPU's time read 21, 17.2 and 14.6 ms (the GPU clocks down): the time
 * alone would have stepped every map down for nothing.
 */
export const AUTO_WARM = 180;
export const AUTO_FRAMES = 300;
export const AUTO_SHARE = 0.75;
export const AUTO_BUDGET = 12;
export const AUTO_DOWN = 12;
export const AUTO_CALM = 6;
/** A frame that missed 60 Hz: its interval over 20 ms (a refresh skipped, past the jitter). */
export const AUTO_MISS_MS = 20;
/** The share of a window's frames that, missed, steps the grain coarser: 15 of 300. */
export const AUTO_MISS_SHARE = 0.05;
/** The share of missed frames a calm window allows: 3 of 300 (a kill's or a spawn's hitch). */
export const AUTO_CALM_SHARE = 0.01;

// The comic look (render/pixel/comic.ts; the user, 2026-12-17): the pixel mode's pipeline and
// grain, scaled up smooth, after a comic-shaded FPS the user gave as reference (second pass, same
// day: "afraid the black lines will be too thick"): thin, even ink and many inner lines, two or
// three soft flat tones, natural colours; halftone dots and hatching kept, but discreet.

/**
 * Its cel shading (bands.ts Cel): COMIC_BANDS bands of the sun's light, fewer and wider than the
 * pixel mode's (flat cel areas), lifted by COMIC_LIFT, the shadow band's ambient times
 * COMIC_SHADOW; the smooth scale-up softens their edges. Under 1, so the cast shadows (no sun:
 * 0 + COMIC_LIFT floored) stay in the shadow band; at 1 they rose into the middle one.
 */
export const COMIC_BANDS = 3;
/**
 * CSS pixels to an art pixel in the comic look: 1, full resolution, whatever the Pixel size
 * option or Auto chose (those keep the pixel mode's grain). The user, 2026-12-17, chose it knowing
 * that the Fine grain cost about +15 ms of GPU up close on Landfall and Seraphfall (measured
 * 2026-12-16): the comic's thin lines and detail need it.
 */
export const COMIC_ART = 1;
export const COMIC_LIFT = 0.95;
export const COMIC_SHADOW = 0.9;
/** The saturation times COMIC_SAT, in the scale-up pass: about natural (1.4 read garish next to the reference). */
export const COMIC_SAT = 1.1;
/**
 * The ink's widest line, in CSS pixels: a silhouette near (7 in the first pass read too heavy),
 * stronger than the pixel mode's INK_WIDE (1.5, the user, 2026-12-17), and its colour, near black.
 */
export const COMIC_INK = 2.75;
/**
 * The width share the edges pass marks (edges.ts: 1 on an outline, COMIC_LINES.creaseInk on a
 * crease, less with the distance) to the power COMIC_INK_CURVE: the inner lines come out thinner
 * than the silhouettes, about 1 to 1.5 CSS pixels.
 */
export const COMIC_INK_CURVE = 1.2;
export const COMIC_INK_DARK = 0.05;
export const COMIC_INK_SAT = 0.5;
/**
 * The Gaussian the ink is summed from, in art pixels (the pixel mode's INK_SIGMA is 0.9): wider, so
 * a thin line follows the shape's slope rather than the art pixels' stairs.
 */
export const COMIC_INK_SIGMA = 1.3;
/**
 * The comic look's lines (edges.ts Lines): many inner lines, as the reference's every panel edge,
 * rim and bevel. Creases from a turn of 1 - cos 20 degrees on the map and 1 - cos 28 on a body
 * (the pixel mode's 32 and 40), drawn at COMIC_CREASE_INK of the outline's width; outlines on a
 * smaller depth step. The fade with the distance stays the pixel mode's, 50 to 140 m.
 */
export const COMIC_CREASE_MIN = 0.06;
export const COMIC_CREASE_BODY = 0.12;
export const COMIC_CREASE_INK = 0.55;
export const COMIC_OUTLINE_STEP = 0.04;
export const COMIC_OUTLINE_REL = 0.02;
/**
 * The lines where the colour jumps on the map (edges.ts colourLines(); the user, 2026-12-17: the
 * reference's detail lines on tile seams, panels and stripes): a channel apart by more than
 * COLOUR_STEP on one surface and in one band (0.1 drew the textures' grain as specks), or a thin
 * dark line in it (a grout, a seam), darker than both sides by COLOUR_RIDGE of luminance, which
 * keeps the tiles' seams unbroken (0.045 brought the grain's specks back); drawn COLOUR_INK of the outline's width, about 1 CSS pixel.
 */
export const COLOUR_STEP = 0.16;
export const COLOUR_RIDGE = 0.06;
export const COLOUR_INK = 0.4;
/**
 * They fade out from COLOUR_NEAR to COLOUR_FAR metres (the user, 2026-12-17: no black specks on
 * the far floor): sooner than the creases (FADE_*, 50 to 140 m): past about 20 m Highline's tiles
 * are a few pixels and their seams broke into specks (camp_red; 12 to 28 m still left grey ones).
 */
export const COLOUR_NEAR = 8;
export const COLOUR_FAR = 20;
/**
 * The halftone (Ben-Day) dots, discreet (the reference has none; the user asked for them): a grid
 * turned 45 degrees, DOT_PERIOD CSS pixels from dot to dot, only in the shadow band (cast shadows
 * and the darkest tone), a dot's radius up to DOT_MAX of the period, the colour under it times
 * DOT_DARK. None on the bodies (their faces and skin), the sky or the sea. They thin out from
 * DOT_NEAR to DOT_FAR metres, where a dot would be a speck over a few art pixels.
 */
export const DOT_PERIOD = 4;
export const DOT_MAX = 0.36;
export const DOT_DARK = 0.62;
export const DOT_NEAR = 30;
export const DOT_FAR = 80;
/**
 * On a face that stands (its normal's height under 0.5; the floors and roofs over 0.8 keep it
 * whole) the dots take DOT_WALL of their area and of their darkening (the user, 2026-12-17: the
 * boxes' sides read too busy); the cast shadows on the floor keep theirs.
 */
export const DOT_WALL = 0.45;
/**
 * The hatching, in deep shade only: lines at 45 degrees, the other way from the dots' grid,
 * HATCH_PERIOD CSS pixels apart, up to HATCH_WIDE wide, in the shadow band where the colour's
 * value (its brightest channel: a saturated red's luminance is low, its value not) falls under
 * HATCH_VALUE, wider as it darkens; the colour under a line times HATCH_DARK.
 */
export const HATCH_PERIOD = 5;
export const HATCH_WIDE = 1;
export const HATCH_VALUE = 0.25;
export const HATCH_DARK = 0.45;
