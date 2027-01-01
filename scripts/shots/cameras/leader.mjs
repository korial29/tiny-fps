// The leader at the bow of the landing's first barge (src/client/assault/leader/; the user, 2026-12-31), carried by the hull: `eye` and
// `at` are across, up and back of the bow, metres. `seat-` a rider's own eyes from his slot, on the hill; `close-` on the figure at two
// metres; `hand-` his hand on the rail; `strong-` at 8.6 s, the Krigare's fist up; `port-` the lane whose leader stands on the other side; `deck-` (from its first second at --fps 20 --warmup 20) the round from its first second, a rider looking at him, `film-` the same up close.
// Never moved to flatter a result; add a camera under a new name instead.
const FACTIONS = ['terran', 'krigare', 'hyoko'];
const RIFLE = 1.62;
const cam = (faction, lane, landing, eye, at, fov, seat) => ({
  // Settled past the barges' drawer's ease (barge/draw.ts LEAD), which a clock set back by less is eased through.
  ...{ eye, at, fov, landing, sail: true, settle: 90 },
  leader: { faction, lane, from: 90, seat },
});
const each = make => Object.fromEntries(FACTIONS.flatMap(f => Object.entries(make(f))));

export default {
  kind: 'map',
  page: { map: 'landfall', mode: 'assault', squad: [0, 1, 4].map(r => [0, 0, 0, 0, 0, r]) },
  cams: each(f => ({
    [`seat-${f}`]: cam(f, 1, 130, [-0.8, RIFLE, 4.1], [-0.4, 2.3, -10], 70, 2),
    [`near-${f}`]: cam(f, 1, 130, [0.8, RIFLE, 4.1], [0.8, 1.9, -10], 70, 3),
    [`front-${f}`]: cam(f, 1, 130, [-0.8, RIFLE, 2.5], [0.6, 1.5, 0], 70, 0),
    [`close-${f}`]: cam(f, 1, 130, [-0.35, 1.6, 2.7], [1.35, 1.2, 1.0], 55, 1),
    [`hand-${f}`]: cam(f, 1, 130, [1.45, 1.35, 0.28], [1.72, 0.98, 1.0], 60, 1),
    [`grip-${f}`]: cam(f, 1, 130, [1.5, 1.45, 2.0], [1.7, 0.98, 1.0], 50, 1),
    [`strong-${f}`]: cam(f, 1, 426, [-0.35, 1.6, 2.7], [1.35, 1.5, 1.0], 62, 1),
    [`turn-${f}`]: cam(f, 1, 665, [-0.35, 1.6, 2.7], [1.35, 1.1, 1.0], 58, 1),
    [`ground-${f}`]: cam(f, 1, 805, [-0.35, 1.6, 2.7], [1.35, 1.1, 1.0], 58, 1),
    [`film-${f}`]: cam(f, 1, 1, [-0.35, 1.6, 2.7], [1.35, 1.2, 1.0], 62, 1),
    [`port-${f}`]: cam(f, 0, 130, [0.35, 1.6, 2.7], [-1.35, 1.2, 1.0], 55, 1),
    // His face close, from a rider's place before him, from his other side and from under his chin; a second number the
    // tick, his head turned another way at each (2027-01-01: the jaw and the neck under a twist). `facefilm-` from the first second.
    ...Object.fromEntries(
      [130, 250, 330, 426, 540, 665].flatMap(t => [
        [`face${t}-${f}`, cam(f, 1, t, [0.72, 1.72, 2.1], [1.42, 1.62, 1.0], 24, 1)],
        [`jaw${t}-${f}`, cam(f, 1, t, [0.55, 1.5, 0.75], [1.42, 1.6, 1.0], 30, 1)],
      ]),
    ),
    // His mouth close: shut at 540, shouting at 426 (2027-01-01: the lips).
    [`mouth540-${f}`]: cam(f, 1, 540, [0.72, 1.72, 2.1], [1.473, 1.578, 1.034], 5, 1),
    [`mouth426-${f}`]: cam(f, 1, 426, [0.72, 1.72, 2.1], [1.525, 1.493, 1.016], 5, 1),
    // His cheek close, from the mouth's corner to the ear, as he speaks (2027-01-01: the line across it).
    ...Object.fromEntries(
      [250, 330, 426].map(t => [
        `cheek${t}-${f}`,
        cam(f, 1, t, [0.72, 1.72, 2.1], [1.45, 1.55, 1.02], 11, 1),
      ]),
    ),
    // The same with his mouth held shut and open (`says`): what of his cheek's shade is the jaw's.
    ...Object.fromEntries(
      ['shut', 'open'].map(says => [
        `cheek${says}-${f}`,
        { ...cam(f, 1, 330, [0.72, 1.72, 2.1], [1.45, 1.55, 1.02], 11, 1), says },
      ]),
    ),
    [`facefilm-${f}`]: cam(f, 1, 1, [0.72, 1.72, 2.1], [1.42, 1.62, 1.0], 24, 1),
    [`deck-${f}`]: cam(f, 1, 1, [-0.8, RIFLE, 4.1], [0.5, 1.55, 0], 62, 2),
  })),
  defaults: FACTIONS.map(f => `seat-${f}`),
};
