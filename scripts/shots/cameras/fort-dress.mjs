// The night fort in each faction's dress (src/client/fort/dress/; the user, 2026-12-28): the fort's own cameras, the
// holder told to the page (a ROLE: 1 the Hyoko's, 4 the Krigare's), and four views to set the three side by side.
import fort from './fort.mjs';

const free = (eye, at, fov = 75) => ({ eye, at, fov });
const views = {
  // The officer's building from the yard; the watchtower over the cracked wall; that wall from outside, its
  // weak spot at its pulse's height; the east yard, the towers and the hall from over the barracks' roof.
  dressHall: free([10.5, 1.6, 0], [20, 5.2, -17], 85),
  dressTower: free([21, 1.6, 10], [32, 5.2, 14.6], 75),
  dressWall: { ...free([40.4, 1.6, 1.2], [34, 2.3, -1.6], 85), weak: { pulse: 0.5 } },
  dressWide: free([-3, 10, 17], [22, 3.4, -8], 78),
  // The lorry's and the crate's boxes, close.
  dressProps: free([19.5, 1.6, 12.5], [14.2, 1.1, 6.5], 75),
  dressCrate: free([27.5, 1.6, 4], [31.4, 0.8, 0], 75),
  // The drum by the hall and what stands on it; the container before the hall; the hall's west gable from the bridge.
  dressMast: free([14, 1.6, 2], [34.5, 12, -6.5], 60),
  dressCage: free([20.5, 1.6, -1.5], [26, 1.2, -6.4], 65),
  dressGable: free([-4, 5.6, -10], [9, 8.5, -21], 65),
  dressLamp: free([19, 1.7, -9.5], [19, 3.6, -13], 60),
};
const held = holder => ({
  ...fort,
  page: { ...fort.page, ...(holder !== undefined && { holder }) },
  defaults: Object.keys(views),
  cams: { ...fort.cams, ...views },
});
export const [terran, hyoko, krigare] = [held(0), held(1), held(4)];
