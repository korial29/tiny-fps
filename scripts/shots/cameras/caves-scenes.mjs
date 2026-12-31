// The caves' two scenes (docs/CAVES.md "Scenes", src/client/caves/cast/), each played from its start.
const free = (eye, at, fov = 75) => ({ eye, at, fov });
const latched = { kind: 'latched' };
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
    // `leave`, his faction's ship going with him, from its own camera.
    leave: { ...free([81.5, 36.5, 43.5], [95, 37, 50]), scene: leave, racks: 'marine' },
    'leave-krigare': { ...free([81.5, 36.5, 43.5], [95, 37, 50]), scene: leave, racks: 'hunter' },
    'leave-hyoko': { ...free([81.5, 36.5, 43.5], [95, 37, 50]), scene: leave, racks: 'ninja' },
    ledge: { ...free([-5, 5.4, 22.4], [-17.2, 5.1, 22.4], 24), scene: latched },
  },
};
