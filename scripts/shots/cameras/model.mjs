// The camera set shared by every character model. The cameras are FIXED: never move one to flatter
// a result, and add a camera rather than change one (a new name, so old renders stay comparable).
//
// far, near and close are the turntable's distances (14, 7 and 3.2 m), each inside the band that
// picks its level of detail in a match, the field of view narrowed with it so he fills the picture
// alike. front, side and back are round him at 7 m (0, 90 and 180 degrees from his front, positive
// towards his left). `view` gives a tall model his own eye height, aim and zoom (as the Hunter's).
const DISTANCES = {
  far: { away: 14, fov: 7.8 },
  near: { away: 7, fov: 15.5 },
  close: { away: 3.2, fov: 34 },
};

export const modelCams = (view = {}) => {
  const orbit = (distance, deg) => ({ orbit: { ...distance, deg, ...view } });
  return {
    far: orbit(DISTANCES.far, 0),
    near: orbit(DISTANCES.near, 0),
    close: orbit(DISTANCES.close, 0),
    front: orbit(DISTANCES.near, 0),
    side: orbit(DISTANCES.near, 90),
    back: orbit(DISTANCES.near, 180),
    // His own eyes, looking down to his thighs and knees (a slide, a landing): the first person.
    fpdown: { fp: { pitch: -0.6, fov: 70 } },
    // His own eyes through a fixed mouse script (flicks left, right, up and down, each then still):
    // the weapon's inertia, and the same with none (the look before it, 2026-12-09).
    fpturn: { fp: { pitch: -0.05, fov: 70, turn: true } },
    fpturnstill: { fp: { pitch: -0.05, fov: 70, turn: true, sway: false } },
    // His own eyes, level: the held gun as a player sees it.
    fplevel: { fp: { pitch: 0, fov: 70 } },
    // The whole held gun in three quarters, from ahead on his left: a long gun side on, not end on.
    threeq: { orbit: { away: 4, fov: 30, deg: 55, eye: 1.3, at: 1.1 } },
    // The hands on a held gun, close, from ahead on his left and on his right.
    gripl: { orbit: { away: 1.5, fov: 40, deg: 50, eye: 1.5, at: 1.1 } },
    // The same from straight on his left, level with the hips (a grip at the hip, side on).
    gripside: { orbit: { away: 1.5, fov: 40, deg: 90, eye: 1.1, at: 1.0 } },
    gripr: { orbit: { away: 1.5, fov: 40, deg: -50, eye: 1.5, at: 1.1 } },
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
    // The head and neck close from his left, level with them (the xenomorph's neck, 2026-12-09).
    headside: { orbit: { away: 2.2, fov: 30, deg: 90, eye: 1.55, at: 1.5 } },
    // The whole standing body from his left, level, head to feet with room: its proportions
    // measured against a reference's side view (the xenomorph's, 2026-12-09).
    sidefull: { orbit: { away: 9, fov: 15, deg: 90, eye: 1, at: 1, level: true } },
    // The xenomorph's left forearm and hand close, from ahead on its left, level with them
    // (2026-12-09: its forearm's muscles, its hands and nails).
    forearm: { orbit: { away: 1.3, fov: 30, deg: 60, eye: 1, at: 0.95, level: true } },
    hand: { orbit: { away: 0.8, fov: 30, deg: 50, eye: 0.78, at: 0.75, level: true } },
    // Its left forefoot close, from its left a little ahead, a little over it (2026-12-09: real feet).
    foot: { orbit: { away: 0.8, fov: 30, deg: 70, eye: 0.35, at: 0.1 } },
    // The shoulders and the chest close, level with the shoulders: straight ahead and in three
    // quarters from ahead on his left (the xenomorph's deltoids and rib carapace, 2026-12-10).
    bust: { orbit: { away: 2, fov: 30, deg: 0, eye: 1.5, at: 1.4, level: true } },
    bustq: { orbit: { away: 2, fov: 30, deg: 45, eye: 1.6, at: 1.4 } },
    // The belly close, straight ahead and level with it (the xenomorph's abs under its carapace).
    belly: { orbit: { away: 1.4, fov: 30, deg: 15, eye: 1.1, at: 1.1, level: true } },
    // A downed body on the ground, from above and ahead on his left, wide: the piece a shot severed.
    downed: { orbit: { away: 4.5, fov: 40, deg: 35, eye: 3.2, at: 0.2, level: false } },
  };
};

export const MODEL_DEFAULTS = ['far', 'near', 'close'];

// Named crops (`--crop torso`) of the orbit cameras far, near, front, side and back, which centre him
// at `at` metres over his feet. Each part is a band of a 1.8 m body, in metres over the feet; the
// crop is the box of that band, as wide as it is tall (fractions of the frame, so the crop keeps the
// frame's own shape). `scale` stretches the bands for a taller model. Other cameras (close, the
// first person, the grips) frame the parts differently: crop those with numbers.
const PARTS = {
  head: [1.45, 1.85],
  torso: [0.95, 1.5],
  hands: [0.7, 1.2],
  feet: [0, 0.4],
};
export const modelCrops = ({ at = 1, scale = 1, zoom = 1 } = {}) => {
  const { away, fov } = DISTANCES.near;
  const span = 2 * away * Math.tan((fov / zoom / 2) * (Math.PI / 180));
  const crops = {};
  for (const [name, [lo, hi]] of Object.entries(PARTS)) {
    const top = Math.max(0, (at + span / 2 - hi * scale) / span);
    const bottom = Math.min(1, (at + span / 2 - lo * scale) / span);
    const h = bottom - top;
    crops[name] = [0.5 - h / 2, top, h, h].map(v => +v.toFixed(3));
  }
  return crops;
};
