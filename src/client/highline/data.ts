// Highline's drawn-only dressing in numbers (docs/PLAN.md): the chamfer of its brushes, its
// facades' bands, fins and lamps, its fire escapes and ducts, the plant on its ledges and roofs,
// the viaduct's girders and the steel under its raised pieces. Metres unless said; a light is the
// vertex light of level() (1 is the palette's colour as it is).
import type { Vec3 } from '../mesh';

// --- Bevel (bevel.ts) ---

/** The largest chamfer, metres: a building's corner. */
export const CHAMFER = 0.5;
/** The chamfer as a share of a brush's smallest size: a crate's or a ledge's is smaller. */
export const SHARE = 0.1;
/** The largest chamfer of a top's edges, metres: close to sharp (the user, 2026-12-13, #799, was CHAMFER's 0.5). */
export const TOP_CHAMFER = 0.12;
/** Below this the chamfer is not drawn, metres: a sub-pixel strip is triangles for nothing (paint pads). */
export const LEAST = 0.04;
/** How close two faces must be to count as touching, metres. */
export const EPS = 1e-3;

// --- Steelwork (parts.ts) ---

/** The light of structural steel: palette index 0 (white), dimmed to a dark grey steel. */
export const DARK = 0.5;
/** The light of a bright galvanised fitting. */
export const BRIGHT = 0.85;
/** An I-beam's flanges: their share of its depth, and their least thickness. */
export const FLANGE = 0.12;
export const FLANGE_LEAST = 0.03;
/** Its web's half width, in its width. */
export const WEB = 0.12;
/** A column's flanges (share of its width, least), its plates' thickness, the base plate's and the cap's overhang, and its web's half width. */
export const COLUMN_FLANGE = 0.1;
export const COLUMN_FLANGE_LEAST = 0.025;
export const COLUMN_PLATE = 0.03;
export const BASE_PLATE = 0.1;
export const CAP_PLATE = 0.05;
export const COLUMN_WEB = 0.06;
/** The map is 240 m long: a point at z has its twin at ZED - z (map.ts flip()). */
export const ZED = 240;

// --- Facades (facade.ts) ---

/** A storey, metres: the glass's frames are 1 m apart, so a slab lines up with one. */
export const STOREY = 4;
/** The lowest relief, metres: under it the haze hides the street's depths. */
export const LOWEST = -8;
/** The top of the podium, metres: far under every roof. */
export const PODIUM = 4;
/** The crown under a roof's chamfer: the cornice's height, the frieze's under it, and the brackets' pitch. */
export const CORNICE = 0.6;
export const FRIEZE = 0.8;
export const BRACKET = 1.5;
/** A tower is this wide or more both ways. */
export const TOWER_WIDE = 6;
/** A slab band on glass (dark painted spandrels): its half height, how far it stands proud, its light. */
export const SPANDREL_HALF = 0.4;
export const SPANDREL_PROUD = 0.07;
export const SPANDREL_LIGHT = 0.42;
/** A slab band on concrete: its half height, how far it stands proud, its light. */
export const SLAB_HALF = 0.18;
export const SLAB_PROUD = 0.06;
export const SLAB_LIGHT = 0.8;
/** The podium's stone: its proud and light, its cap's height, proud and light. */
export const PODIUM_PROUD = 0.2;
export const PODIUM_LIGHT = 0.9;
export const PODIUM_CAP = 0.25;
export const PODIUM_CAP_PROUD = 0.3;
/** The frieze's proud and light, the cornice's. */
export const FRIEZE_PROUD = 0.04;
export const FRIEZE_LIGHT = 0.32;
export const CORNICE_PROUD = 0.14;
export const CORNICE_LIGHT = 1.05;
/** A bracket under the cornice: its half width, its drop, its proud and light. */
export const BRACKET_HALF = 0.08;
export const BRACKET_DROP = 0.3;
export const BRACKET_PROUD = 0.12;
export const BRACKET_LIGHT = 0.95;

// --- Fins and lamps (fins.ts) ---

/** How far from a face a top counts as standing beside it, and how far along, metres. */
export const BESIDE = 1.3;
export const ALONG = 1;
/** How high over a top beside a face the fins stay away: over a runner's head and his jump. */
export const CLEAR = 3.4;
/** The fins' pitch on glass and their depth; the pilasters' on concrete. */
export const FIN: [pitch: number, wide: number, deep: number] = [2, 0.1, 0.32];
export const PILASTER: [pitch: number, wide: number, deep: number] = [4, 0.45, 0.16];
/** A pilaster's light. */
export const PILASTER_LIGHT = 0.9;
/** How far in from a chamfered corner the first fin stands, and a fin's shortest run. */
export const FIN_IN = 0.6;
export const FIN_LEAST = 0.5;
/** A lamp's pitch along a lit stretch, and its height over the top it lights. */
export const LAMP = 9;
export const LAMP_UP = 2.9;
/** A lit stretch's shortest, and the room a lamp keeps under the crown. */
export const LAMP_RUN = 4;
export const LAMP_UNDER = 0.5;
/** A lamp: its plate's half width and half height, its arm's reach and thickness, its shade's half width, depth and how much brighter than BRIGHT. */
export const LAMP_PLATE = 0.12;
export const LAMP_PLATE_HIGH = 0.2;
export const LAMP_ARM = 0.38;
export const LAMP_ARM_K = 0.05;
export const LAMP_SHADE = 0.18;
export const LAMP_SHADE_OUT = 0.5;
export const LAMP_GLOW = 1.4;

// --- Fire escapes and ducts (escape.ts) ---

/** How far out a face must see nothing to count as outer, metres. */
export const OUTER = 8;
/** How far under a roof's top the escape and the duct stop, metres. */
export const UNDER = 8;
/** A fire escape: its width along the face, its landings' depth and where they start off the face, a storey. */
export const WIDE = 5;
export const DEEP = 1.3;
export const STAND = 0.38;
export const RISE = 3.5;
/** The treads of a flight. */
export const STEPS = 11;
/** The railings' heights over a landing. */
export const RAILS = [0.5, 1.05];
/** A face needs this length for an escape, this for a duct beside it too; the duct stands this far past the escape. */
export const ESCAPE_FACE = 12;
export const DUCT_FACE = 20;
export const DUCT_ASIDE = 2.5;
/** A duct's half width and depth, its brackets' pitch and the depth its head turns into the wall over. */
export const DUCT_HALF = 0.4;
export const DUCT_DEEP = 0.6;
export const DUCT_PITCH = 4;
export const DUCT_HEAD = 0.8;

// --- Ledges as plant (plant.ts) ---

/** A stacked unit's height, metres: a box taller than one and a half is drawn as several. */
export const STACK = 2.2;
/** The louvre slats' pitch and how far each leans out at its foot, metres (as the roofs' units, roof.ts). */
export const PLANT_SLAT = 0.12;
export const LEAN = 0.06;
/** A louvre panel's widest, its frame's width and how far the frame stands off the face, metres. */
export const PANEL = 1.7;
export const FRAME = 0.05;
export const PROUD = 0.07;
/** How far a wall may stand from a face for the pipes to cross to it, metres. */
export const REACH = 2.5;
/** The light of the casing's own trim, the plinth's and the pipes' lagging. */
export const TRIM = 0.95;
export const PLINTH = 0.35;
/** The light of a louvre's far stand-in against its slats': the backing shows between them. */
export const FAR_SLATS = 0.8;
export const LAGGING = 0.22;
/** A louvre's dark backing. */
export const BACKING = 0.45;
/** The largest fan in a lid, and its dark ring's width. */
export const FAN = 0.75;
export const FAN_RING = 0.07;
/** The lagged pipes' thickness. */
export const PIPE = 0.09;

// --- Rooftops (roof.ts) ---

/** How far from the map's centre the city's roofs get their plant, metres. */
export const PLANT_REACH = 250;
/** The pitch of an air-conditioning unit's louvre slats, and how far each slat leans out, metres. */
export const SLAT = 0.1;
/** A city roof's water tank: its radius, its legs' height, its top. */
export const TANK = 1.5;
export const TANK_LEGS = 1.6;
export const TANK_TOP = 4.2;
/** Its guardrail: how far in from the roof's edge, its height and its posts' pitch. */
export const RAIL_IN = 0.4;
export const RAIL_HIGH = 1.05;
export const RAIL_PITCH = 3;

// --- Girders (viaduct.ts) ---

/** The runner's stripe on a free-standing wall, over its foot (vision.ts HAND), and a margin round it. */
export const STRIPE: [number, number] = [1.05, 1.6];
/** The stiffeners' pitch and how far they and the bands stand off the plate. */
export const PITCH = 2;
export const GIRDER_PROUD = 0.025;
/** The rivets' pitch, size and height. */
export const RIVET: [pitch: number, size: number, high: number] = [0.25, 0.05, 0.022];
/** The foot band's height, the top band's from and to under the top. */
export const FOOT_BAND = 0.9;
export const TOP_BAND = 1.1;
export const TOP_BAND_END = 0.25;

// --- Supports (supports.ts) ---

/** The raised brushes of red's half and of the centre this file holds up, [min, max] as in map.ts; supports.test.ts finds each in HIGHLINE. */
export const RAISED = {
  /** The banners on the Spire's west and south faces. */
  bannerWest: [
    [11.6, 12, 222],
    [12, 25.8, 232],
  ],
  bannerSouth: [
    [28, 12, 211.4],
    [31, 25.5, 212],
  ],
  /** The viaduct's wall over the catch roof's gap, against the catch building's west face. */
  viaduct: [
    [14, 18, 147],
    [15, 32, 164],
  ],
  /** The first ledge of Midtown's ladder up the Spire, across the gap between the forecourt and the tower. */
  midtown: [
    [33, 19, 209],
    [37, 21.2, 212],
  ],
  /** The first ledge off the plaza toward Midtown. */
  plaza: [
    [36, 15, 135],
    [40, 17.2, 138],
  ],
  /** The Lowline's sign to slide under. */
  sign: [
    [80, 15.7, 158],
    [96, 17.7, 162],
  ],
  /** The glass canopy over the dais (centre). */
  canopy: [
    [34.6, 21.5, 112.6],
    [52.2, 21.9, 127.4],
  ],
  /** The Spine's beam over the plaza (centre). */
  beam: [
    [15.35, 25.5, 106],
    [15.85, 26, 134],
  ],
} satisfies Record<string, [Vec3, Vec3]>;

/** The x of Midtown's three ledges against the Spire (map.ts ladder(33, 209, 7, ...)) and of the plaza's two (ladder(36, 135, 18, ...)). */
export const MIDTOWN_X = [33, 40, 47];
export const PLAZA_X = [36, 54];
/** The roof under the Lowline's sign (map.ts roof(76, 138, 100, 181, 14.5)), and the x of the sign's columns. */
export const LOWLINE_ROOF = 14.5;
export const SIGN_COLUMNS = [80.65, 95.35];

// --- Surfaces (surface/) ---

/** Metres a tile of the surfaces spans, both ways (ids.ts). */
export const TILE = 4;
/** The curtain wall: a mullion's half width, and the transoms' heights in the storey (under the band, the fanlight's foot, over it). */
export const MULLION = 0.025;
export const TRANSOMS = [0.4, 3, 3.6];
/** The pale aluminium of its frames. */
export const FRAME_RGB = [176, 182, 190];
/** The casing's paint, a light warm grey (the roofs' plant boxes, roof.ts, are the same white under the tint). */
export const CASING_PAINT = [228, 229, 225];
/** The granite's grains: black mica, white quartz, pink feldspar, grey. */
export const GRANITE = [58, 58, 60, 214, 210, 204, 176, 150, 142, 138, 136, 134];

// --- Drawn strokes in the surfaces (src/client/drawn/, the user, 2026-12-19: hand-drawn detail after a painted-comic reference) ---

/** How far each surface mixes toward the ink (drawn/data.ts INK_RGB) where its strokes are full: the walls' form joints and cracks, the roofs' chips and cracks, the painted plates' seams and rivets, the casing's seams. */
export const DRAWN_INK = { wall: 0.75, crack: 0.6, roof: 0.45, paint: 0.62, casing: 0.6 };
/** Hairline cracks a 4 m tile of wall (each 45 to 100 texels long, one branch), of roof (shorter, no branch), and chips at the form joints' crossings and the slabs' corners (the share of them that is chipped). */
export const WALL_CRACKS = 4;
export const ROOF_CRACKS = 2;
export const WALL_CHIPS = 0.35;
export const ROOF_CHIPS = 0.12;
/**
 * The walls' painted band at the foot of each storey (the tile holds one, ids.ts): its top in
 * metres up the tile, the pale stripe over it, how far its edge sways (metres, over 8 waves a
 * tile), and the two paints' scales of the concrete's colour: a darker warm grey, a cream.
 */
export const BAND_TOP = 1.25;
export const BAND_STRIPE = 0.06;
export const BAND_SWAY = 0.01;
export const BAND_RGB = [0.8, 0.78, 0.7];
export const STRIPE_RGB = [1.07, 1.05, 0.96];
/** The painted plates' rivets: a row each side of a seam, this far off it, this far apart, this radius (metres). */
export const PLATE_RIVETS = [0.04, 0.12, 0.013];

// --- Who holds a base (crest.ts, the user, 2026-12-23: one banner and one statue a base) ---

/**
 * The share of its colours a banner glows at here: more than on the moon (LAMPED, 0.5), whose sky is
 * black. The sun runs across the map on every palette, so the faces toward the other base are in
 * the shade of a bright day.
 */
export const CREST_LAMP = 0.7;
/** The banners' cloth, red's and blue's (Tranquility's, moonbase/data.ts CLOTHS). */
export const CREST_CLOTHS = [
  [0.8, 0.08, 0.06],
  [0.05, 0.12, 0.5],
];
/** A painted slab of the tower's face a banner may hang on: this high and no thicker than that, metres. */
export const SLAB_FACE = { high: 5, thick: 1 };
/**
 * The banner on its slab: its width as a share of the slab's (the rod and its knobs stay on it),
 * the widest, its height in widths, how far its top is under the slab's, and how far it stands off it.
 */
export const HANG = { share: 0.81, widest: 3, tall: 1.9, under: 0.3, off: 0.08 };
/** How far in front of a slab a roof as high as it hides its banner, metres. */
export const IN_FRONT = 12;
/** How far under a slab's top the emblem's foot is, metres: a roof lower than that hides nothing of it. */
export const EMBLEM_UNDER = 3.8;
/** Half the statue's width, metres: it is read from the flag, some 70 m away. */
export const COLOSSUS = 9;
/**
 * How far past the map's end the statue's building stands (its near face), metres: no body that
 * leaps off the tower gets there before the kill floor (47.5 m, the xeno's; crest.test.ts).
 * Then the steps by which it moves further, or aside of the tower's middle, off a building of the city.
 */
export const BEHIND = 50;
export const BEHIND_STEPS = [0, 4, 8, 12];
export const ASIDE_STEPS = [0, 4, -4, 8, -8, 12, -12, 16, -16, 20, -20, 24, -24, 28, -28, 32, -32];
/** Metres kept between that building and the city's. */
export const CREST_ROOM = 1;
/** The statue's foot, metres under the tower's deck: its stand shows from the flag over the deck's edge. */
export const FOOT_UNDER = 1;
/**
 * The statue's building, from the foot down: each block's half width and half depth, its height
 * (the last one goes down to the street) and its material; a ledge `lip` proud and `high` over each.
 */
export const PEDESTAL = [
  { w: 5.4, d: 3.3, h: 2.4 },
  { w: 6.6, d: 4.3, h: 3.2 },
  { w: 7.8, d: 5.3, h: Infinity },
];
export const PEDESTAL_LEDGE = { lip: 0.25, high: 0.4 };
