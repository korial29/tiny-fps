// The landing barge (src/client/assault/barge/, docs/ASSAULT.md "The barges") on the landing's map,
// at fixed round ticks (`landing`): the middle lane (z 60) runs from x -60 to its grounding at x 18
// in 6 s (360 ticks), the well deck 0.3 m over the water, the slots 2.5 and 4.1 m behind the bow,
// 0.8 m either side. Never moved to flatter a result; add a camera under a new name instead.
const free = (eye, at, fov = 60, landing = 150) => ({ eye, at, fov, landing });

export default {
  kind: 'map',
  page: { map: 'landfall', mode: 'assault' },
  cams: {
    // At sea, 2.5 s into the run (bow at x -27.5, its middle at -33.3): from off its starboard bow, a little above.
    sea3q: free([-24, 3.2, 65.5], [-32.5, 0.9, 60], 60),
    // Grounded, a second after (ramp down, bow at x 18): from the wet sand ahead of its bow.
    bow: free([25.5, 1.9, 63.5], [16, 0.5, 60], 60, 420),
    // A carried runner's eye on slot 0 (x -19.2, z 59.2), 200 ticks in, looking at the ramp.
    inside: free([-19.2, 1.95, 59.2], [-8, 1.5, 60], 75, 200),
    // At sea, 2.5 s into the run: square on its starboard side.
    side: free([-33.3, 2, 69], [-33.3, 1.0, 60], 60),
    // Grounded, ramp down: from over the stern deck, down the well to the beach.
    deck: free([7.4, 3.1, 60.6], [17, 0.7, 60], 70, 420),
    // Grounded, ramp down: from behind and above its stern, the helm, the gun tubs, the stack.
    stern: free([0.5, 4.6, 64.5], [8.5, 1.5, 60], 60, 420),
    // Motion (--frames): the run in seen from the sea beside the lane, the clock running from 60 ticks.
    runby: { ...free([-12, 2.6, 70], [-28, 1, 60], 65, 60), sail: true },
    // Motion: the grounding and the ramp's drop, from the wet sand, the clock running from 330 ticks.
    landfall: { ...free([25.5, 1.9, 63.5], [16, 0.5, 60], 60, 330), sail: true },
    // Motion, first person: a carried runner's eye on slot 0, riding it from 150 ticks.
    ride: { ...free([-30, 1.95, 59.2], [-18.8, 1.5, 60], 75, 150), sail: true, ride: [1, 0] },
    // Motion: the first wave backing off and turning out to sea, the second coming in, from 640 ticks.
    backoff: { ...free([24, 9, 80], [-8, 0, 62], 60, 640), sail: true },
    // The second wave running in while the first backs off and turns out to sea: from over the shallows.
    turn: free([24, 9, 80], [-8, 0, 62], 60, 828),
  },
  defaults: ['sea3q', 'bow', 'inside', 'side', 'deck', 'stern', 'turn'],
};
