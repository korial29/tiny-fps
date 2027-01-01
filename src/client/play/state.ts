import type { PlayerState, Rover, Snapshot, SocketLike } from '../../shared/types';
import type { crowdDriver } from '../boss/crowd';
import type { Intro } from '../boss/intro/intro';
import type { build } from '../../shared/world';
import type { createRot } from '../survival/rot';
import type { createAudio } from '../sfx/audio';
import type { createHud } from '../hud/create';
import type { Controls } from './input';
import type { createPredictor } from './predict';
import type { createPacing } from './pacing';
import type { Lobby } from '../hud/lobby';
import type { Overture } from '../overture/overture';
import type { Fauna } from '../fauna/types';
import type { createTargeting } from '../vehicle/targeting';
import type { GunPost } from '../assault/gunpost';
import type { Shells } from '../assault/shells';
import type { Stage } from '../caves/scene';
import type { Loads } from './loads';
import type { Gauge } from '../auto/gauge';
import type { BargeSound } from '../assault/barge/wake';
import type { Crew } from '../assault/leader/crew';
import type { Den } from '../sfx/caves';
import type { Night } from '../sfx/night';
import type { Storm } from '../sfx/storm';
import type { WeakScene } from '../render/scene';
import type { Renderer } from '../render';
import type { createWatch } from './watch';
import type { createHunter } from './hunter';
import type { ctfOf } from './ctf';
import type { createMind } from './mind';
import type { NetState } from './net';
import type { createLungs } from '../water/lungs';
import type { createParts } from './parts';
import type { createPreview } from './preview';
import type { createTags } from './tags';
import type { createVision } from './vision';

/** The match's parts made by createParts() (parts.ts). */
export type Parts = ReturnType<typeof createParts>;

/**
 * One match on the client (match.ts play()): the parts made once at its start, and the state its
 * frame, its keys and the host's messages read and change. Made once; every stage of the frame takes it.
 */
export interface Match extends NetState {
  ws: SocketLike;
  canvas: HTMLCanvasElement;
  progress: (step: number) => void;
  /** What the loading bar still waits for (loads.ts). */
  loads: Loads;
  /** The render mode's chunk, which the pictures drawn at load wait for. */
  style: Loads;
  /** Auto's measure of this machine (auto/gauge.ts); absent where the page does not ask for it. */
  gauge: Gauge | undefined;
  /** The world was drawn once with all that loads in: Auto may measure. */
  painted: boolean;
  overture: Overture | undefined;
  world: ReturnType<typeof build>;
  rd: Renderer | undefined;
  predictor: ReturnType<typeof createPredictor>;
  audio: ReturnType<typeof createAudio>;
  hud: ReturnType<typeof createHud>;
  ctl: Controls;
  parts: Parts;
  /** The bases, racks and weapons of the teams, for ctfOf() (ctf.ts). */
  lists: Parameters<typeof ctfOf>[3];
  bases: Match['lists']['bases'];
  drawTags: ReturnType<typeof createTags>['frame'];
  /** The caves' call to the ship, looked at each frame (caves/call.ts), and their scenes (caves/scene.ts); absent on every other map. */
  radioed?: (t: number, down: boolean) => void;
  stage?: Stage;
  /** The Jarl's cinematic (boss/intro/); in his fight alone. */
  intro?: Intro;
  /** A player's team, from the roster. */
  team: (id: number) => number | undefined;
  /** The palace crowd's driver (boss/crowd.ts): its excitement and wave, each frame drawn there. */
  crowd: ReturnType<typeof crowdDriver>;
  /** Survival: a fallen xeno's body goes after a while. */
  rot: ReturnType<typeof createRot>;
  /** The bot view (watch.ts): B looks through a bot's eyes, the next one, then the own again. */
  botcam: ReturnType<typeof createWatch>;
  mind: ReturnType<typeof createMind>;
  /** The own breath under the water, and its gauge (water/lungs.ts). */
  lungs: ReturnType<typeof createLungs>;
  pacing: ReturnType<typeof createPacing>;
  /** The menu's pictures (preview.ts). */
  preview: ReturnType<typeof createPreview>;
  /** The Hunter's shoulder cannon lock (hunter.ts). */
  hunt: ReturnType<typeof createHunter>;
  /** The Hunter's visions and scope (vision.ts). */
  vision: ReturnType<typeof createVision>;
  /** The rovers' and ships' aim, once its chunk is in (maps with vehicles only). */
  targeting: ReturnType<typeof createTargeting> | undefined;
  /** The map's animals (fauna/), once their chunk is in: absent with Details at Low, or on a map with none. */
  fauna?: Fauna;
  /** The landing's bunker guns, once their chunk is in (maps with the landing's places only). */
  guns: GunPost | undefined;
  /** The landing's shell fire, once its chunk is in (maps with the landing's places only). */
  shells: Shells | undefined;
  /** The landing barges' engines and ramps heard, once their chunk is in (the landing's maps only). */
  wake: BargeSound | undefined;
  /** Who sees and hears the leader on the round's first barge (assault/leader/), once his chunk is in (the landing's maps only). */
  crew: Crew | undefined;
  /** The storm over the landing heard, once its chunk is in (the landing's maps only). */
  storm: Storm | undefined;
  /** The night infiltration heard, once its chunk is in (a fort's assassination only). */
  night: Night | undefined;
  /** The caves heard (caves/kit.ts): on their map only. */
  den: Den | undefined;
  /** The fort's weak spots for the scenery (client/fort/weak/): the predictor's own list, and the host's word of their blows. None elsewhere. */
  weak: WeakScene | undefined;
  /** The character screen while it is open in the match. */
  recast: Lobby | undefined;
  /**
   * The player has been in the game: Escape then opens the pause menu. Coming from the character
   * screen he has picked already: the title screen is the pause menu, its first button Play.
   */
  started: boolean;
  played: boolean;
  open: boolean;
  /** The own player is known, and the look angles start from where the host spawned it. */
  ready: boolean;
  /** When the own player last landed hard enough to hurt (ms): that hurt comes from no foe. */
  thud: number;
  /** The rover last driven (its index), whether the own player is seated, and since when (ms). */
  wheel: number;
  seated: boolean;
  since: number;
  last: number | undefined;
  rendered: number | undefined;
  /** When the station's klaxon last sounded: again every KLAXON ms in it while a strike counts down. */
  blared: number;
  displayed: number | undefined;
  acc: number;
  raf: number;
  dead: boolean;
  /** The loading step under way (STEPS): the map is built, the room is being joined. */
  step: number;
}

/**
 * What one stage of the frame works out for the next ones: the frame's own values, written over in
 * place each frame (made once in play(), so the frame allocates nothing more for them).
 */
export interface Frame {
  dt: number;
  width: number;
  height: number;
  me: PlayerState | undefined;
  others: PlayerState[];
  st: Snapshot['station'] | undefined;
  bunker: boolean;
  flashed: (id: number) => boolean;
  unnamed: (id: number) => boolean;
  visible: PlayerState[];
  eye: [number, number, number];
  rovers: Rover[];
  seat: { rover: number; seat: 0 | 1 } | undefined;
  driving: boolean;
  who: (id: number) => PlayerState | undefined;
  ctf: ReturnType<typeof ctfOf> | undefined;
  hit: { ev: number; fall: number };
  car: Rover | undefined;
  cam: [number, number, number];
  k: number;
  spy: PlayerState | undefined;
  third: boolean;
  pov: [number, number, number];
  view: number;
  pitch: number;
  lens: Parameters<Renderer['frame']>[5];
  shown: ReturnType<Parts['wrecks']['frame']>;
}

/** The frame's values before the first frame: each stage writes its own before the next reads them. */
export const createFrame = (fx: Frame['lens']): Frame => ({
  dt: 0,
  width: 0,
  height: 0,
  me: undefined,
  others: [],
  st: undefined,
  bunker: false,
  flashed: () => false,
  unnamed: () => false,
  visible: [],
  eye: [0, 0, 0],
  rovers: [],
  seat: undefined,
  driving: false,
  who: () => undefined,
  ctf: undefined,
  hit: { ev: 0, fall: 0 },
  car: undefined,
  cam: [0, 0, 0],
  k: 0,
  spy: undefined,
  third: false,
  pov: [0, 0, 0],
  view: 0,
  pitch: 0,
  lens: fx,
  shown: [],
});
