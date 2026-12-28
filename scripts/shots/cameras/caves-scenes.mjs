// The caves' two scenes (docs/CAVES.md "Scenes", src/client/caves/cast/), each played from its start.
const free = (eye, at, fov = 75) => ({ eye, at, fov });
const latched = { kind: 'latched' };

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
    ledge: { ...free([-5, 5.4, 22.4], [-17.2, 5.1, 22.4], 24), scene: latched },
  },
};
