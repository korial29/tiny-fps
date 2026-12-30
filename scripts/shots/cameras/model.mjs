// The camera set shared by every character model. The cameras are FIXED: never move one to flatter
// a result, and add a camera rather than change one (a new name, so old renders stay comparable).
//
// far, near and close are the turntable's distances (14, 7 and 3.2 m), each inside the band that
// picks its level of detail in a match, the field of view narrowed with it so he fills the picture
// alike. front, side and back are round him at 7 m (0, 90 and 180 degrees from his front, positive
// towards his left). `tile` moves the tile cameras alone (a taller head). `view` gives a tall model his own eye height, aim and zoom (as the Hunter's).
const DISTANCES = {
  far: { away: 14, fov: 7.8 },
  near: { away: 7, fov: 15.5 },
  close: { away: 3.2, fov: 34 },
};

export const modelCams = (view = {}, tile = {}) => {
  const orbit = (distance, deg) => ({ orbit: { ...distance, deg, ...view } });
  return {
    far: orbit(DISTANCES.far, 0),
    near: orbit(DISTANCES.near, 0),
    close: orbit(DISTANCES.close, 0),
    front: orbit(DISTANCES.near, 0),
    side: orbit(DISTANCES.near, 90),
    back: orbit(DISTANCES.near, 180),
    // Head to soles from behind, level with his waist: the conquest intro's marine seen from the
    // back, traced for the 960 x 360 picture (2026-12-19). Not moved by `view`.
    backfull: { orbit: { away: 9, fov: 15.5, deg: 180, eye: 1.0, at: 0.92 } },
    // The same head to soles from ahead on his left, three quarters: the conquest intro's swordsman
    // standing with his blade drawn (2026-12-19).
    fullq: { orbit: { away: 9, fov: 15.5, deg: 35, eye: 1.0, at: 0.92 } },
    // Head to soles with room for a held weapon, from ahead on his left and on his right, the eye at
    // his waist: the opening screen's heroes (scripts/art/title.py, 2026-12-21). Not moved by `view`.
    posterl: { orbit: { away: 6, fov: 27, deg: 25, eye: 1, at: 1.05 } },
    posterr: { orbit: { away: 6, fov: 27, deg: -25, eye: 1, at: 1.05 } },
    // The posterr view from low down, the eye as high over his ground as the opening picture's horizon
    // is: its marine in his combat-ready idle, legs apart (scripts/art/title.py, 2026-12-23).
    posterlow: { orbit: { away: 6, fov: 27, deg: -25, eye: 0.45, at: 0.95 } },
    // The same head to soles from behind on his right, so the rifle he aims shows past his shoulder:
    // a man at a wall, holding it (2026-12-21, for the conquest's first defence briefing).
    backq150: { orbit: { away: 9, fov: 15.5, deg: -150, eye: 1.0, at: 0.92 } },
    backq135: { orbit: { away: 9, fov: 15.5, deg: -135, eye: 1.0, at: 0.92 } },
    // Head to soles from straight on his right, the rifle's length ahead of him in the frame: the run
    // cycle's poses traced for the animated conquest assault (--frames, --speed 7, 2026-12-21).
    runr: { orbit: { away: 9, fov: 15.5, deg: -90, eye: 1.0, at: 0.92 } },
    // Head to soles from ahead on his right, three quarters: the xeno's run, traced for the
    // animated conquest raid (--frames, --speed 7, 2026-12-21).
    runq: { orbit: { away: 7, fov: 18.9, deg: -50, eye: 1.2, at: 1.0 } },
    // The character screen's own picture of the class (hud/lobby.ts), its weapon in hand, and the
    // whole body as a foe 8 m off sees it, from ahead on his left: the idles (2026-12-21).
    menu: { portrait: true },
    foe8: { orbit: { away: 8, fov: 24, deg: 30, eye: 1.6, at: 0.95 } },
    // The soles and the ground, 0.7 m of frame low at 7 m, from ahead and from his left (--crop feet
    // only takes the lowest band of the other cameras, which cut the soles). Not moved by `view`.
    feet: { orbit: { away: 7, fov: 5.8, deg: 0, eye: 0.3, at: 0.3 } },
    'feet-side': { orbit: { away: 7, fov: 5.8, deg: 90, eye: 0.3, at: 0.3 } },
    // His own eyes, looking down to his thighs and knees (a slide, a landing): the first person.
    fpdown: { fp: { pitch: -0.6, fov: 70 } },
    // His own eyes through a fixed mouse script (flicks left, right, up and down, each then still):
    // the weapon's inertia, and the same with none (the look before it, 2026-12-09).
    fpturn: { fp: { pitch: -0.05, fov: 70, turn: true } },
    fpturnstill: { fp: { pitch: -0.05, fov: 70, turn: true, sway: false } },
    // The same turns with his own body left out: the world alone, and where the hands are drawn on
    // fpturn (the pixel mode's popping, scripts/shots/pops.mjs, 2026-12-16).
    fpturnbare: { fp: { pitch: -0.05, fov: 70, turn: true, bare: true } },
    // His own eyes, level: the held gun as a player sees it.
    fplevel: { fp: { pitch: 0, fov: 70 } },
    // The whole held gun in three quarters, from ahead on his left: a long gun side on, not end on.
    threeq: { orbit: { away: 4, fov: 30, deg: 55, eye: 1.3, at: 1.1 } },
    // The hands on a held gun, close, from ahead on his left and on his right.
    gripl: { orbit: { away: 1.5, fov: 40, deg: 50, eye: 1.5, at: 1.1 } },
    // The same from straight on his left, level with the hips (a grip at the hip, side on).
    gripside: { orbit: { away: 1.5, fov: 40, deg: 90, eye: 1.1, at: 1.0 } },
    gripr: { orbit: { away: 1.5, fov: 40, deg: -50, eye: 1.5, at: 1.1 } },
    // The fists' wrists close, from ahead on his left on the left one and on his right on the right
    // one, held up before him or on a grip (2026-12-30: the wrist's line from the forearm to the hand).
    wristl: { orbit: { away: 1.5, fov: 17, deg: 50, eye: 1.4, at: 1.05, aside: 0.5 } },
    wristr: { orbit: { away: 1.5, fov: 17, deg: -50, eye: 1.4, at: 1.05, aside: -0.5 } },
    // The same in his own eyes, looking down: the eye turned onto the right hand's wrist (a pistol's),
    // or onto both (a katana's two hands).
    fpwristr: { fp: { pitch: -0.6, fov: 26, aim: [-32, -26] } },
    fpwrists: { fp: { pitch: -0.6, fov: 36, aim: [0, -22] } },
    // The draw hand at the cheek, close, from ahead on his right and level with the head: a bow's
    // string and arrow in the fingers at full draw (the ninja's yumi, set charge to draw it).
    drawr: { orbit: { away: 1.3, fov: 34, deg: -60, eye: 1.6, at: 1.5 } },
    // The same from behind on his right: the back of the draw hand and the nock against the cheek.
    drawback: { orbit: { away: 1.3, fov: 34, deg: -150, eye: 1.6, at: 1.5 } },
    // From ahead on his right, high, down onto the hands before the hips: a bow held low, the draw
    // hand on the string at the nock.
    nockr: { orbit: { away: 1.1, fov: 40, deg: -35, eye: 1.9, at: 0.95 } },
    // A played move (--move) from his left, level with its start, the floor in the picture: low
    // for a vault, a slide or a jump; over the 2 m ledge's top for a climb onto it.
    yard: { orbit: { away: 7, fov: 24, deg: 90, eye: 1, at: 0.85, level: true } },
    // A played move close from his right, level with its start: the right hand's plant on a vault.
    yardr: { orbit: { away: 3, fov: 32, deg: -90, eye: 1.2, at: 0.9, level: true } },
    yardtop: { orbit: { away: 7, fov: 30, deg: 90, eye: 3.2, at: 1.9, level: true } },
    // A wall-run (the wall on his right) followed at his height: from his left, the lean out and
    // the legs against the wall; and from behind on his left, the far foot and the hand on the wall.
    wallside: { orbit: { away: 4.5, fov: 30, deg: 90, eye: 1.1, at: 0.9 } },
    wallback: { orbit: { away: 3.5, fov: 34, deg: 150, eye: 1.4, at: 0.7 } },
    // From ahead on his left, low: the wall-side foot's sole on the wall's face.
    wallfront: { orbit: { away: 3, fov: 34, deg: 30, eye: 0.6, at: 0.6 } },
    // A landing followed at his height, from ahead on his left: the crouch, the planted hand, the
    // free arm against the face and the sky.
    landside: { orbit: { away: 3.5, fov: 34, deg: 40, eye: 1.1, at: 0.7 } },
    // The head and neck close from his left, level with them (the xeno's neck, 2026-12-09).
    headside: { orbit: { away: 2.2, fov: 30, deg: 90, eye: 1.55, at: 1.5 } },
    // The jaw and neck large (the xeno's tubes, 2026-12-13): from his left, from ahead on his
    // left below the jaw, and from behind on his left below the skull.
    neckside: { orbit: { away: 1.3, fov: 30, deg: 90, eye: 1.55, at: 1.62 } },
    neckunder: { orbit: { away: 1.1, fov: 32, deg: 55, eye: 1.1, at: 1.55 } },
    neckback: { orbit: { away: 1.3, fov: 34, deg: 125, eye: 1.3, at: 1.62 } },
    // The whole standing body from his left, level, head to feet with room: its proportions
    // measured against a reference's side view (the xeno's, 2026-12-09).
    sidefull: { orbit: { away: 9, fov: 15, deg: 90, eye: 1, at: 1, level: true } },
    // The xeno's left forearm and hand close, from ahead on its left, level with them
    // (2026-12-09: its forearm's muscles, its hands and nails).
    forearm: { orbit: { away: 1.3, fov: 30, deg: 60, eye: 1, at: 0.95, level: true } },
    hand: { orbit: { away: 0.8, fov: 30, deg: 50, eye: 0.78, at: 0.75, level: true } },
    // Its left forefoot close, from its left a little ahead, a little over it (2026-12-09: real feet).
    foot: { orbit: { away: 0.8, fov: 30, deg: 70, eye: 0.35, at: 0.1 } },
    // Both feet close and low, from ahead on his left, a little over the floor: the right foot's
    // inner side, its arch lifted off the floor (the xeno's foot, 2026-12-12).
    'feet-inner': { orbit: { away: 1.1, fov: 24, deg: 35, eye: 0.07, at: 0.04 } },
    // The shoulders and the chest close, level with the shoulders: straight ahead and in three
    // quarters from ahead on his left (the xeno's deltoids and rib carapace, 2026-12-10).
    bust: { orbit: { away: 2, fov: 30, deg: 0, eye: 1.5, at: 1.4, level: true } },
    bustq: { orbit: { away: 2, fov: 30, deg: 45, eye: 1.6, at: 1.4 } },
    // The belly close, straight ahead and level with it (the xeno's abs under its carapace).
    belly: { orbit: { away: 1.4, fov: 30, deg: 15, eye: 1.1, at: 1.1, level: true } },
    // The belly on all fours (--speed 16, over the sky, 2026-12-14), straight under the body,
    // looking up between its limbs.
    bellyfours: { orbit: { away: 0.35, fov: 50, deg: 90, eye: -0.9, at: 0.7 } },
    // A bump (--move bump: thrown to his right; bumpback: thrown ahead), followed at his height: in
    // three quarters from ahead on his left, and from his left (2026-12-11: the stagger on his feet).
    bumpq: { orbit: { away: 4.5, fov: 32, deg: 45, eye: 1.3, at: 0.95 } },
    bumpside: { orbit: { away: 4.5, fov: 32, deg: 90, eye: 1.1, at: 0.95 } },
    // His own eyes, level, the camera's feel on (play/effects.ts): the jolt and the weapon's dip.
    bumpfp: { fp: { pitch: 0, fov: 70, feel: true } },
    // The bust in three quarters from ahead on his left and on his right, head to chest filling a
    // square picture: the models of the character screen's pixel-art tiles (scripts/art/, 2026-12-13).
    tilel: { orbit: { away: 2.2, fov: 21, deg: 28, eye: 1.5, at: 1.42, level: true, ...tile } },
    tiler: { orbit: { away: 2.2, fov: 21, deg: -28, eye: 1.5, at: 1.42, level: true, ...tile } },
    // The tilel bust seen from further, down to the hands: the conquest's Terran and Hyoko advisors
    // (scripts/art/conquest/, 2026-12-16), their near arm pinned to a fist on the war table.
    advisor: { orbit: { away: 3.2, fov: 21, deg: 28, eye: 1.5, at: 1.42, level: true, ...tile } },
    // A downed body on the ground, from above and ahead on his left, wide: the piece a shot severed.
    downed: { orbit: { away: 4.5, fov: 40, deg: 35, eye: 3.2, at: 0.2, level: false } },
  };
};

export const MODEL_DEFAULTS = ['far', 'near', 'close'];

// Named crops (`--crop torso`) of the orbit cameras far, near, front, side and back, as boxes
// [x, y, w, h] in fractions of the frame, w = h so a crop keeps the frame's shape. Measured on the
// front render of each model (2026-12-10): all four cameras frame him alike (1.9 m tall at 7 m,
// centred at 1 m, 2.4 m for the Hunter's view), so the soles of a 1.7 m model fall just below the
// bottom edge: `feet` is the lowest band of the frame (boots, no ground), not a band of metres.
// Other cameras (close, the first person, the grips) frame the parts differently: crop with numbers.
const box = (cx, y, h) => [+(cx - h / 2).toFixed(3), y, h, h];
const CROPS = {
  // Marine and ninja (1.7 m): crown at 0.15, chin at 0.29, hands at 0.4-0.5, boots from 0.78.
  human: {
    head: box(0.5, 0.09, 0.26),
    torso: box(0.5, 0.24, 0.3),
    hands: box(0.5, 0.37, 0.26),
    feet: box(0.5, 0.76, 0.24),
  },
  // Hunter's view (zoom 0.8, centred at 1.2 m): helmet 0.08-0.28, feet touch the bottom edge.
  hunter: {
    head: box(0.5, 0.04, 0.3),
    torso: box(0.5, 0.28, 0.27),
    hands: box(0.5, 0.42, 0.24),
    feet: box(0.5, 0.72, 0.28),
  },
  // Xeno: dome and jaw 0.03-0.3, claws on the soles at the bottom edge from 0.8.
  xeno: {
    head: box(0.5, 0, 0.34),
    torso: box(0.5, 0.24, 0.3),
    hands: box(0.5, 0.4, 0.26),
    feet: box(0.5, 0.76, 0.24),
    // Its right wrist and hand hanging at its side (front, near), 0.49-0.65 (2026-12-15).
    wrist: box(0.44, 0.49, 0.16),
  },
};
// The cameras the named crops fit: `--crop torso` on any other camera exits (see namedCropFits).
export const CROP_CAMS = ['far', 'near', 'front', 'side', 'back'];

export const modelCrops = kind => CROPS[kind];

// The scenes of a model (`--scene <name>`, scene.mjs): flags as on the command line, which the
// command line's own override. A target adds its own beside its cameras. `fp` is the set that puts a
// weapon in his hands (he holds none without ammo: -1 at the reset), or false when his own view shows
// none (the xeno's claws are not drawn by these cameras); `climbs` is false for a model that cannot
// hang from a ledge (the xeno's climb never raises its arms) or whose camera crops the raised arms (the Hunter's).
export const modelScenes = ({ fp = 'ammo:30', climbs = true } = {}) => ({
  // Standing still, held weapon at rest: from ahead, his left and behind.
  idle: { cams: 'front,side,back' },
  // His own eyes: level on the held weapon, and down onto his thighs and knees.
  ...(fp !== false && { fp: { cams: 'fplevel,fpdown', ...(fp && { set: fp }) } }),
  // Arms raised with the kit on (pads, scale chest, collar): the climb's ledge hang, from ahead.
  ...(climbs && { overhead: { move: 'climb', cams: 'front', frames: '120', warmup: '1' } }),
});
