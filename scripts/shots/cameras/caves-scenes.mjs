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
