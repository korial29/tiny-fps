// The marine's gladius and shield of light (src/client/gladius/), not yet a weapon of the game: laid on the page's runner in a
// still display pose (Config.gladius), in others' eyes and in his own, each deployed as far as the camera says (Fly.gladius).
import { fightOwn, fightSeen } from './shots-gladius-motion';
import { gladiusPose, ownGladiusPose } from './shots-gladius-pose';
import type { Bout } from '../src/client/gladius/motion/state';
import type * as Bracelet from '../src/client/gladius/bracelet';
import type * as Shield from '../src/client/gladius/shield';
import type * as Sword from '../src/client/gladius/sword';
import type * as Data from '../src/client/gladius/data';
import { COVER } from '../src/client/armor/regions/types';
import { rankedOf } from '../src/client/armor/rank/pieces';
import { JOINT as J, solve } from '../src/client/rig';
import type { Pose } from '../src/client/rig';
import type { Out } from '../src/client/verts';
import type { Body } from '../src/client/body/types';
import { had } from './had';
import type { Config, Fly, Vec3 } from './shots-types';

const { heldGladius } = had(
  import.meta.glob<typeof Sword>('../src/client/gladius/sword.ts', { eager: true }),
);
const { wornBracelet } = had(
  import.meta.glob<typeof Bracelet>('../src/client/gladius/bracelet.ts', { eager: true }),
);
const { raisedShield } = had(
  import.meta.glob<typeof Shield>('../src/client/gladius/shield.ts', { eager: true }),
);

const { SEAT = { curl: 0.72 } } = had(
  import.meta.glob<typeof Data>('../src/client/gladius/data.ts', { eager: true }),
);

type Lod = 0 | 1 | 2;
/** How closed his hands are: the left a loose fist, the right round the grip. */
const CURLS: [number, number] = [0.8, SEAT.curl];

/** What the camera shows, `away` metres off (0: his own eyes): [the blade, the shield], and whether the forearm wears a plate. */
const arms = (
  out: Out,
  s: ReturnType<typeof solve>,
  away: number,
  { gladius: [blade, shield] = [1, 1], rank }: Fly,
  armour: boolean,
  b?: Bout,
) => {
  if (b) {
    [blade, shield] = [b.blade, b.shield];
  }
  const lod: Lod = away < 5 ? 2 : away < 10 ? 1 : 0;
  const cover = rankedOf(rank)?.cover ?? COVER.ALL;
  const over = armour && cover & COVER.ARMS ? 'plate' : 'sleeve';
  if (!b || b.hilt) {
    heldGladius?.(out, s.pos[J.HAND_R], s.rot[J.HAND_R], lod, blade, away);
  }
  wornBracelet?.(out, s.pos[J.HAND_L], s.rot[J.FOREARM_L], lod, over);
  raisedShield?.(out, s.pos[J.HAND_L], s.rot[J.FOREARM_L], lod, over, shield, away);
};

/** His pose as last drawn: the frame's own pieces are appended before he is posed, so what he holds follows a frame behind. */
let laid: Pose | undefined;
/** The runner as others see him: the pose for Renderer.pin(), its curls, and what is drawn with him, `away` metres off. */
export const gladiusSeen = (cfg: Config, cam: Fly, armour: boolean, away: number) => {
  if (!cfg.gladius || !heldGladius) {
    return undefined;
  }
  const f = fightSeen();
  if (f) {
    return {
      pose: f.pose,
      curls: f.b.curls,
      draw: (out: Out) => {
        if (f.now) {
          arms(out, solve(f.now), away, cam, armour, f.b);
        }
      },
    };
  }
  return {
    pose: (from: Pose) => (laid = gladiusPose(from)),
    curls: CURLS,
    draw: (out: Out) => {
      if (laid) {
        arms(out, solve(laid), away, cam, armour);
      }
    },
  };
};

/** His own body `own` in the pose, both in its hands. */
export const gladiusOwn = <B extends Body>(
  cfg: Config,
  own: B,
  cam: Fly,
  armour: boolean,
  eye: Vec3,
  yaw: number,
  pitch: number,
): B => {
  if (!cfg.gladius || !heldGladius) {
    return own;
  }
  const f = fightOwn(eye, yaw, pitch);
  own.lay({
    w: 1,
    curls: f?.b.curls ?? CURLS,
    pose: f?.pose ?? (from => ownGladiusPose(from, eye, yaw, pitch)),
  });
  return Object.assign(Object.create(own) as B, {
    draw: (...[out, at, y, p, r, ...rest]: Parameters<Body['draw']>) => {
      own.draw(out, at, y, p, r, ...rest);
      const s = own.pose(at, y, p, r);
      if (s) {
        arms(out, s, 0, cam, armour, f?.b);
      }
    },
  });
};
