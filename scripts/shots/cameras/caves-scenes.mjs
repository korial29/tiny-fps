// The caves' two scenes (docs/CAVES.md "Scenes", src/client/caves/cast/), each played from its start.
const free = (eye, at, fov = 75) => ({ eye, at, fov });
const latched = { kind: 'latched' };
const flees = (foe, from = 0) => ({ kind: 'escape', own: true, foe, from });
const leave = { kind: 'leave', own: true };

export default {
  kind: 'map',
  page: { map: 'caves', mode: 'survival' },
  defaults: ['far', 'ledge'],
  cams: {
    // `latched` from where he stands as it starts, across the chasm; the same as if he aims there; and from close by.
    far: { ...free([8.4, 4.7, 25.4], [-17, 5, 22]), scene: latched },
    // As he sees it, the lens closing on him (GAZE); `late` from the fall on.
    his: {
      ...free([8.4, 4.7, 25.4], [-16.6, 4.4, 22.8], 70),
      scene: { kind: 'latched', own: true },
    },
    late: {
      ...free([8.4, 4.7, 25.4], [-16.6, 4.4, 22.8], 70),
      scene: { kind: 'latched', own: true, from: 6 },
    },
    aimed: { ...free([8.4, 4.7, 25.4], [-17, 5, 21.8], 25), scene: latched },
    // `ceiling` from its own camera; the eye here is where he stands.
    over: { ...free([6.6, 10.6, -46], [17, 16, -46]), scene: { kind: 'ceiling', own: true } },
    // `threat`, the Dictator's guards, from its own cameras; the eye here is where he comes out.
    threat: { ...free([72, 36.6, 52.5], [81, 36.5, 53]), scene: { kind: 'threat', own: true } },
    // Its rockfall whole, from a fixed eye in the clearing behind its own camera (2026-12-31).
    rockfall: { ...free([78.5, 36.7, 56], [63.5, 38.2, 53], 62), scene: { kind: 'threat' } },
    // What it leaves: from the arena's middle, from where a death puts him back, and a step from its foot.
    shut: { ...free([87.6, 36.6, 52], [63.5, 37.8, 53], 60), fell: true },
    'shut-back': { ...free([69.5, 36.6, 55.5], [63.4, 37.4, 52.6], 80), fell: true },
    'shut-near': { ...free([65.9, 36.5, 51.2], [63, 36.9, 54.6], 80), fell: true },
    // Him stopped at either end of the opening (2026-12-30).
    'threat-north': {
      ...free([72, 36.6, 49], [81, 36.5, 53]),
      scene: { kind: 'threat', own: true },
    },
    'threat-south': {
      ...free([72, 36.6, 58], [81, 36.5, 53]),
      scene: { kind: 'threat', own: true },
    },
    // The same guards seen from 15 m ahead of their chief, two of his men by him: as a player does, and through a scope.
    chief15: { ...free([66, 36.6, 52.6], [81, 36, 53], 75), scene: { kind: 'threat' } },
    chief15zoom: { ...free([66, 36.6, 52.6], [81, 36, 53], 26), scene: { kind: 'threat' } },
    // `escape`, the chief beaten, from its own camera, which is placed from him (`foe`) and from the player (the eye): at the
    // plain's centre; by a tall rock with the player against it; at the plain's north edge under the cliffs; the player behind him.
    escape: { ...free([86, 36.6, 52.6], [89, 36.5, 52]), scene: flees([89, 52]) },
    'escape-rock': { ...free([84.6, 36.6, 59], [87, 36.5, 58.6]), scene: flees([87, 58.6]) },
    'escape-edge': { ...free([91, 36.6, 43.4], [94, 36.5, 41.6]), scene: flees([94, 41.6]) },
    'escape-far': { ...free([76, 36.6, 55], [101, 36.5, 58]), scene: flees([101, 58]) },
    // His going itself: from half a second before it.
    'escape-gone': { ...free([86, 36.6, 52.6], [89, 36.5, 52]), scene: flees([89, 52], 4.8) },
    // His teleport whole, with the end of his line before it (4.5 s to the scene's end: --frames 78 --fps 25).
    'escape-teleport': { ...free([86, 36.6, 52.6], [89, 36.5, 52]), scene: flees([89, 52], 4.5) },
    // `leave`, his faction's ship going with him, from its own camera.
    leave: { ...free([81.5, 36.5, 43.5], [95, 37, 50]), scene: leave, racks: 'marine' },
    'leave-krigare': { ...free([81.5, 36.5, 43.5], [95, 37, 50]), scene: leave, racks: 'hunter' },
    'leave-hyoko': { ...free([81.5, 36.5, 43.5], [95, 37, 50]), scene: leave, racks: 'ninja' },
    ledge: { ...free([-5, 5.4, 22.4], [-17.2, 5.1, 22.4], 24), scene: latched },
  },
};
