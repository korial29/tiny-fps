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
    // A played move (--move) from his left, level with its start, the floor in the picture: low
    // for a vault, a slide or a jump; over the 2 m ledge's top for a climb onto it.
    yard: { orbit: { away: 7, fov: 24, deg: 90, eye: 1, at: 0.85, level: true } },
    yardtop: { orbit: { away: 7, fov: 30, deg: 90, eye: 3.2, at: 1.9, level: true } },
  };
};

export const MODEL_DEFAULTS = ['far', 'near', 'close'];
