// The caves' scenes on the page (Fly.scene): played from its start by the page's clock, as a match's snapshots
// have it (src/client/caves/cast/). A tree from before them shows the place alone.
import type * as Cast from '../src/client/caves/cast';
import type * as Host from '../src/client/caves/cast/host';
import type { Act, View } from '../src/client/caves/cast/types';
import type { Pieces } from '../src/client/render/store';
import type { Out } from '../src/client/verts';
import type { CavesWire } from '../src/shared/caves/state';
import type { World } from '../src/shared/world';
import type { Fly, Vec3 } from './shots-types';
import { st } from './shots/state';

const [cast] = Object.values(
  import.meta.glob<typeof Cast>('../src/client/caves/cast/index.ts', { eager: true }),
);
const [host] = Object.values(
  import.meta.glob<typeof Host>('../src/client/caves/cast/host.ts', { eager: true }),
);
/** Who boards in his place: no fighter of the page's. */
const HIS = -41;
let on: { kind: string; t: number; act: Act | undefined } | undefined;

/** The scene of `cam` at `elapsed` seconds after the reset: what draws its actors, and its own view. */
export const sceneAt = (cam: Fly, world: World, elapsed: number, dt: number) => {
  const scene = cam.scene && world.def.caves?.scenes.find(s => s.kind === cam.scene!.kind);
  if (!scene || !cast) {
    return undefined;
  }
  const t = elapsed + (cam.scene!.from ?? 0);
  const { act } = (on =
    on?.kind === scene.kind && t >= on.t
      ? { ...on, t }
      : { kind: scene.kind, t, act: cast.castOf(scene, world) });
  return {
    /** The caves as a snapshot of the scene has them, for what the place draws by them (caves/ship/stand.ts). */
    wire: { scene: world.def.caves!.scenes.indexOf(scene) } as CavesWire,
    view: act?.view?.(t) as View | undefined,
    lights: [act?.light?.(t)].filter(l => !!l),
    /** Himself, as the scene has him seen from outside. */
    self: cam.scene!.own && host ? act?.self?.(t, { ...host.UP, id: HIS }) : undefined,
    /** What his own eyes' lens does from `at`, looking there, as he stands: degrees. */
    gaze: (at: Vec3, yaw: number, pitch: number) => act?.lens?.(t, { at, yaw, pitch }, 0) ?? 0,
    draw: (eye: Vec3) => (v: Out, pieces: Pieces) =>
      act?.draw({ v, pieces, eye, t, dt, tracer: st.tracer }),
  };
};

/** The ship's landing as `cam` has it at `elapsed` (Fly.called): the caves as a snapshot has them, and how far the eye has run. */
export const landingAt = (cam: Fly, elapsed: number) => {
  const { called } = cam;
  if (!called || !('eye' in cam)) {
    return undefined;
  }
  const from = cam.eye as Vec3;
  const s = elapsed + (called.from ?? 0);
  const way = (called.run ?? from).map((v, i) => v - from[i]);
  const k = Math.min(1, (9 * s) / (Math.hypot(...way) || 1));
  return {
    wire: { scene: -1, called: true, came: Math.min(600, Math.round(60 * s)) } as CavesWire,
    by: way.map(v => v * k) as Vec3,
  };
};
