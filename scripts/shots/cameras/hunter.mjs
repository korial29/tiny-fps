// The hunter model's fixed cameras (see model.mjs): never moved to flatter a result.
import { MODEL_DEFAULTS, modelCams, modelCrops, modelScenes } from './model.mjs';

const VIEW = { eye: 1.2, at: 1.2, zoom: 0.8 };
// His head close, level with it: his own face without the helmet, as the conquest's character
// picture shows him (2026-12-23). A ref from before `bare` draws the helmet at the same rank.
const HEAD = { away: 2.4, fov: 17, eye: 1.95, at: 1.95 };
const BARE = { rank: 5, bare: true };

export default {
  kind: 'model',
  page: { role: 'hunter', body: 0, set: { wield: 1 } },
  cams: {
    ...modelCams(VIEW, { eye: 1.85, at: 1.72, fov: 26 }),
    // His own eyes, a little lower than fpdown: where the forearm on the harpoon turned over at
    // each stride (issue #797).
    fplow: { fp: { pitch: -0.7, fov: 70 } },
    // Square on, waist to over his head: the posed Krigare advisor (scene wartable, 2026-12-16).
    wartable: { orbit: { away: 4, fov: 17, deg: 0, eye: 1.75, at: 1.75 } },
    // Head to boots and the raised fist over him, seated (pin seated): the Krigare chief on the
    // throne of the conquest's victory (scripts/art/conquest/victory_krigare.py, 2026-12-20).
    throne: { orbit: { away: 8, fov: 22, deg: 0, eye: 1.4, at: 1.25 } },
    // Without the helmet: the head from ahead, in three quarters, from his left and from behind, then
    // front, side and threeq's frames and the conquest's character picture.
    bare: { orbit: { ...HEAD, deg: 0 }, ...BARE },
    bareq: { orbit: { ...HEAD, deg: 38 }, ...BARE },
    bareside: { orbit: { ...HEAD, deg: 90 }, ...BARE },
    bareback: { orbit: { ...HEAD, deg: 160 }, ...BARE },
    // The same frames with the helmet on, to lay one over the other (--overlay).
    helm: { orbit: { ...HEAD, deg: 0 }, rank: BARE.rank },
    helmside: { orbit: { ...HEAD, deg: 90 }, rank: BARE.rank },
    // bareq's, bareback's and baretop's frames with the helmet on (2026-12-25: its back round the skull).
    helmq: { orbit: { ...HEAD, deg: 38 }, rank: BARE.rank },
    helmback: { orbit: { ...HEAD, deg: 160 }, rank: BARE.rank },
    helmtop: { orbit: { ...HEAD, deg: 150, eye: 3.7 }, rank: BARE.rank },
    // Down on the scalp, from behind on his left and over the brow.
    baretop: { orbit: { ...HEAD, deg: 150, eye: 3.7 }, ...BARE },
    barebrow: { orbit: { ...HEAD, deg: 20, eye: 3.4 }, ...BARE },
    barefront: { orbit: { away: 7, fov: 15.5, deg: 0, ...VIEW }, ...BARE },
    bareleft: { orbit: { away: 7, fov: 15.5, deg: 90, ...VIEW }, ...BARE },
    barethreeq: { orbit: { away: 4, fov: 30, deg: 55, eye: 1.3, at: 1.1 }, ...BARE },
    baremenu: { portrait: true, ...BARE },
    // The same picture as the ranks go (2026-12-24): his face at 1, the helmet from 2.
    rankmenu1: { portrait: true, rank: 1, bare: true },
    rankmenu2: { portrait: true, rank: 2 },
    rankmenu5: { portrait: true, rank: 5 },
    rankmenu9: { portrait: true, rank: 9 },
  },
  // No overhead scene: his camera is framed on a standing hunter (eye 1.2 m), so a ledge hang's raised
  // arms leave the frame (rendered 2026-12-11: elbows bent beside the head).
  scenes: {
    ...modelScenes({ fp: '', climbs: false }),
    // The conquest's Krigare advisor (a given picture since 2026-12-24, given.py): pinned square to the
    // camera, a forearm laid on a table and the claw raised beside his head (demo/shots-pins.ts).
    wartable: { cams: 'wartable', pin: 'wartable' },
  },
  defaults: MODEL_DEFAULTS,
  crops: modelCrops('hunter'),
};
