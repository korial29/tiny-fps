// The caves' brood over him (docs/CAVES.md "Walls and ceiling"; src/client/xeno/hang/): up a wall of the fifth way,
// along its 5 m ceiling, its wait short of him, its warning, its drop on him. He stands at PREY; the page plays it by
// the real rules (demo/shots-hang.ts). About 330 ticks: over at 0.4 s, waits from 2.2, warns at 4.6, drops at 5.1.
const free = (eye, at, fov = 75) => ({ eye, at, fov });
const PREY = [20.4, 14.5, -29.5];
const hang = {
  from: [20.4, 15.8, -19.86],
  yaw: -Math.PI,
  wall: 3,
  prey: PREY,
  beats: [{ climb: 1 }, { cross: [[20.9, -26.9]] }, { wait: 2.4 }, { warn: true }, { drop: 9 }],
};

export default {
  kind: 'map',
  page: { map: 'caves', mode: 'survival', squad: [[...PREY, 1, 180, 3]] },
  defaults: ['his', 'under', 'side'],
  cams: {
    // From over his shoulder, a step behind him: the whole of it, wall to floor.
    his: { ...free([20.2, 16.1, -30.7], [20.8, 18.2, -24], 62), hang },
    // Up the wall and over onto the rock, close, from a place of its own.
    turn: { ...free([19.2, 16.4, -24.6], [20.4, 17.6, -20.4], 70), hang },
    // At ten metres.
    far: { ...free([20.2, 16.1, -36.5], [20.7, 17.9, -27], 50), hang },
    // From right under it, and beside it, going with it.
    under: { ...free([0.9, -2.4, -1.7], [0, 0.25, 0], 60), hang: { ...hang, follow: true } },
    side: { ...free([2.1, -0.5, 0.2], [0, 0.2, 0], 60), hang: { ...hang, follow: true } },
  },
};
