import { ROLE, roleOf } from '../../shared/kit';
import type { PlayerInfo } from '../../shared/types';
import type { Decor, Renderer } from '../render';
import type { build } from '../../shared/world';
import { createAnnouncer } from './announce';
import { createBack } from './back';
import { db } from '../sfx/audio';
import type { createAudio } from '../sfx/audio';
import { createBalls } from '../combat/balls';
import { createCombat, voiceOf } from '../combat';
import { createCrawl } from '../xeno/crawl';
import { createDoors } from '../doors/doors';
import { createEffects } from './effects';
import { createFoley } from '../sfx/foley';
import { glory as kills } from '../glory/kit';
import { createGloryFx } from '../sfx/gloryfx';
import type { createHud } from '../hud/create';
import type { Controls } from './input';
import { createKillCam } from './killcam';
import { createSuffering } from './victim/victim';
import { createHeldView } from './held/view';
import { createFollowCam } from './victim/follow';
import { brood, landed } from '../survival/kit';
import { createTaunts, speakerOf } from './taunt';
import { arms } from '../weapons/kit';
import { createRadio } from './radio';
import type { RadioCall } from './types';

/** What the match's parts are made from. */
export interface PartsDeps {
  world: ReturnType<typeof build>;
  audio: ReturnType<typeof createAudio>;
  /** What the sounds of movement are played on, where a map answers them (sfx/caves/feet.ts); `audio` if unset. */
  feet?: ReturnType<typeof createAudio>;
  hud: ReturnType<typeof createHud>;
  ctl: Controls;
  /** The room's roster as last told. */
  roster: () => PlayerInfo[];
  /** Where the renderer has last drawn what a kill strikes of a boss (glory/boss/marks.ts). */
  struck: Renderer['struck'];
  /** The renderer's muzzle flash of a player. */
  muzzle: (id: number) => ReturnType<NonNullable<Renderer['muzzle']>>;
  /** The map's scenery (decor()): its station's button and lamps come with its chunk (Decor.station). */
  look: Decor;
  /** The guards' footfalls in an infiltration (sfx/night/), in place of the foley's. */
  tread?: Parameters<typeof createFoley>[4];
  /** Who calls on the radio without being in the match (RadioCall.look). */
  guest?: RadioCall['look'];
}

/** The match's effects, bodies, sounds and radio: made once, each reading the roster when asked. */
export const createParts = ({
  world,
  audio,
  feet,
  hud,
  ctl,
  roster,
  muzzle,
  struck,
  look,
  tread,
  guest,
}: PartsDeps) => {
  const fx = createEffects();
  const announcer = createAnnouncer();
  /** The landing's count of the seconds down (back.ts). */
  const back = createBack(world.def.assault);
  /** Whether a player of the roster is a xeno: its own sounds (foley, combat, taunts). */
  const beast = (id: number) =>
    roleOf(roster().find(p => p.id == id)?.role, world.def) == ROLE.XENO;
  /** Whether a player fires the Hunter's harpoon. */
  const hunter = (id: number) =>
    roleOf(roster().find(p => p.id == id)?.role, world.def) == ROLE.HUNTER;
  /** Whether a player is a ninja: his own weapons throw steel and wood (the user, 2026-11-30). */
  const ninja = (id: number) =>
    roleOf(roster().find(p => p.id == id)?.role, world.def) == ROLE.NINJA;
  const foley = createFoley(feet ?? audio, beast, world.def.water, world, tread);
  /** A player's voice: his body's, a ninja's in Japanese. */
  const speaker = (id: number) => {
    const p = roster().find(q => q.id == id);
    return speakerOf(id, p?.body, roleOf(p?.role, world.def) == ROLE.NINJA);
  };
  const body = arms.createBody(world);
  const crawl = createCrawl();
  const chase = arms.createChase(world);
  const killcam = createKillCam(world);
  // His own glory kill in his eyes; none without its chunk (glory/kit.ts): he keeps his own view.
  const glory = landed(() =>
    kills.createGlory?.(hunter, kills.roomIn?.(world), p => !!sabre.of(p), struck),
  );
  // The xeno's own glory kill in its eyes (xeno/feast/eyes/).
  const eyes = landed(() =>
    kills.createEyes?.(
      world,
      id => roleOf(roster().find(p => p.id == id)?.role, world.def),
      struck,
    ),
  );
  const suffering = createSuffering(
    (by, me) => !!kills.moveOf?.(by, me, hunter(by.id), !!sabre.of(by)),
  );
  const grasped = createHeldView();
  const followcam = createFollowCam(world);
  const deathcam = landed(() => brood.createDeathCam?.(world));
  const tracer = arms.createTracer();
  const balls = createBalls(world);
  const doors = createDoors(world);
  const button = world.def.station && look.station?.button(world.def.station);
  /** The station's lamps, lit each frame (station/lamps.ts). */
  const lamps = look.station?.lamps;
  // The marine's sabre, in place of the katana's sounds (gladius/heard.ts).
  const sabre = arms.createSabreHeard(audio, id =>
    roleOf(roster().find(p => p.id == id)?.role, world.def),
  );
  const combat = createCombat(
    world,
    audio,
    hud,
    fx,
    tracer,
    ctl,
    balls,
    muzzle,
    id => voiceOf(id, roster().find(p => p.id == id)?.body),
    id => roster().find(p => p.id == id)?.body,
    beast,
    hunter,
    ninja,
    id => roster().find(p => p.id == id)?.team,
    // His own fists' glory kill in his eyes: nothing on the crosshair before its end.
    mark => {
      const seen = glory();
      if (seen) {
        seen.after(undefined, mark);
      } else {
        mark();
      }
    },
    sabre,
  );
  // A melee hit's scars, blood, sparks and sounds, and the own one's hit-stop, shake and zoom.
  const melee = arms.createMelee(
    world,
    audio,
    tracer,
    fx,
    beast,
    t => body.halt(t),
    hunter,
    sabre.of,
  );
  const taunts = createTaunts(
    audio,
    speaker,
    id => roster().find(p => p.id == id)?.team,
    beast,
    hunter,
  );
  const gloryfx = createGloryFx(
    (id, at, gain, rate) => audio.play(id, at, db(gain), rate),
    id => voiceOf(id, roster().find(p => p.id == id)?.body),
    beast,
    undefined,
    (by, foe) => kills.moveOf?.(by, foe, hunter(by.id), !!sabre.of(by)),
    sabre.of,
  );
  /** The radio's faces (radio.ts). */
  const radio = createRadio({ world, hud, taunts, guest });
  const wrecks = arms.createWrecks(world, { tracer, audio, fx });
  return {
    fx,
    announcer,
    back,
    beast,
    hunter,
    ninja,
    foley,
    speaker,
    body,
    crawl,
    chase,
    killcam,
    glory,
    eyes,
    suffering,
    grasped,
    followcam,
    deathcam,
    tracer,
    balls,
    doors,
    button,
    lamps,
    combat,
    sabre,
    melee,
    taunts,
    gloryfx,
    radio,
    wrecks,
  };
};
