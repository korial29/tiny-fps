// Riders on a landing barge (src/client/gait/deck.ts, the user, 2026-12-21: "les soldats courent
// dans le bateau, il doivent rester statique"): the page's fighters (Config.squad) on the middle
// lane's four slots, carried as the room carries them (Fly.riders), braced as it runs in. The lane
// runs from x -60 to its grounding at x 18 in 6 s (360 ticks); at 150 ticks slot 0 is at
// (-30, 0.3, 59.2), the slots 2.5 and 4.1 m behind the bow, 0.8 m either side. Each camera rides
// the barge (Fly.ride), its eye and look as at 150 ticks. Never moved to flatter a result; add a
// camera under a new name instead.
const free = (eye, at, fov) => ({
  eye,
  at,
  fov,
  landing: 150,
  sail: true,
  ride: [1, 0],
  riders: 1,
});

export default {
  kind: 'map',
  // Red, in slot order: a marine, a ninja, a Hunter, a marine (shots-squad.ts spots, placed each frame).
  page: { map: 'landfall', mode: 'assault', squad: [0, 1, 4, 0].map(r => [0, 0, 0, 0, 0, r]) },
  cams: {
    // Close, behind and above the stern deck, looking down the well at their backs and legs.
    close: free([-36.2, 3.5, 62], [-30.8, 1.0, 59.9], 60),
    // At a player's distance off its port quarter, riding with it.
    far: free([-42, 6.5, 74], [-31, 1, 60], 50),
    // Square on their side, over the gunwale: the legs, which ran before.
    legs: free([-30.8, 3.4, 63.4], [-30.8, 0.6, 59.8], 55),
  },
  defaults: ['close', 'far', 'legs'],
};
