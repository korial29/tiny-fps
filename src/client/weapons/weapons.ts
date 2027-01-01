// The weapons' and vehicles' drawing code, the chunk loaded on demand (kit.ts loadWeapons()),
// gathered from the files that declare it. Nothing in the entry imports this file but as a type:
// whatever it reaches only through here stays out of the entry. What the simulation, the
// prediction or combat/ use stays in the entry.
import { createTracer } from '../beams';
import { createBody } from '../body/create';
import { craft } from '../craft/assembly';
import { ahead } from '../duel/clinch';
import { cues } from '../duel/cues';
import { sizeOf } from '../duel/near';
import { drawDrops, fall } from '../gun/drops';
import { FLAK_CUES, flakShut } from '../gun/flak';
import { FLAK_MUZZLES } from '../gun/flak/constants';
import { aimed, focus, tip } from '../gun/held';
import { hunterGun, kindOf } from '../gun/kinds';
import { railgun } from '../gun/railgun';
import { CUES, GUN_CUES, charge, firsts, handOf, pressAt, swapOf } from '../gun/reload';
import { NADE_MUZZLE, RIFLE_MUZZLE, rifle } from '../gun/rifle';
import { LOAD_STEPS } from '../gun/rocket/cycle';
import { launcherWhole } from '../gun/rocket/launcher';
import { gun } from '../gun/sidearm';
import { rebuffed, shielded } from '../gladius/motion/state';
import { sabreAt } from '../gladius/sword';
import { PARRY_IN } from '../katana/poses';
import { sword } from '../katana/sword';
import { bankGuns } from '../sfx/guns/bank';
import { sabreAhead } from '../sfx/sabre/index';
import { createSabreHeard } from '../gladius/heard';
import { createMelee } from '../melee';
import { createPuffPass } from '../rocket/pass';
import { grips, headlights, rolled, rover } from '../rover/draw';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import {
  hunterAt,
  hunterPictureSteps,
  hunterSteps,
  warmHunter,
  warmHunterPicture,
} from '../soldier/hunter';
import { PACK } from '../soldier/pack';
import { fitting, rehearse, tornSteps } from '../soldier/rehearse';
import { armsSteps } from '../gun/warm';
import { suits } from '../soldier/suits';
import { gloves, warmXenoHands } from '../soldier/hands';
import { warmClaws } from '../body/claws';
import { ownFitting } from '../body/rehearse';
import { keepHands } from '../body/glove';
import { createRunner } from '../soldier/runner';
import { stance } from '../soldier/stance';
import { blob } from '../survival/acid';
import { electrocute } from '../tesla/shock';
import { createBurns } from '../soldier/ember/burns';
import { dissolve } from '../soldier/grasp';
import { placeHunterPart } from '../soldier/hunter';
import { ofLimb } from '../soldier/maimed';
import { placed } from '../ragdoll/limbs';
import { victims } from '../tesla/victims';
import { chasePitch, createChase } from '../vehicle/chase';
import { createDust } from '../vehicle/dust';
import { createWrecks } from '../vehicle/wreck';

export const weapons = {
  // The own player's body in first person: its gait, arms, hands and what they hold (body/)
  // (play/parts.ts).
  createBody,
  // The runners in third person (soldier/, katana/, duel/, ...): each one's state made and animated
  // each frame and its body drawn (render/fill.ts), with the backpack's size (soldier/pack.ts) the
  // helmets' map lays its lamp by; a portrait's runner (render/portrait.ts); the Hunter's pieces and
  // the runners' poses built at the renderer's warm-up (render.ts, render/shots.ts); how long a
  // blade takes to its block on a parry (katana/poses.ts, render.ts). Their numbers the entry reads
  // stay in data files there (soldier/data/runner.ts GRIN, soldier/data/hunter.ts HUNTER_GEAR).
  animate,
  createRunner,
  // The Hunter's joints this frame: a crawler latched on him holds his own head (render/fill.ts).
  hunterAt,
  hunterSteps,
  // The Hunter's pieces his pictures draw (render/shots.ts pictureSteps(), render/portrait.ts).
  hunterPictureSteps,
  warmHunterPicture,
  // How many built hands are kept: more in survival (survival/warm.ts), none of them past it (play/entry.ts).
  keepHands,
  PACK,
  PARRY_IN,
  rehearse,
  fitting,
  // What a Hunter's kill leaves of each player of the roster (render/late/).
  tornSteps,
  // The own body's pieces of a class taken in the match, before he wears it (render/late/).
  ownFitting,
  armsSteps,
  soldier,
  // A map's space suits dressed at the renderer's warm-up (render/shots.ts warmSteps()).
  suits,
  warmHunter,
  // The xeno's hands at every step of their curl, at the renderer's warm-up (render/shots.ts).
  warmXenoHands,
  // The hands its own view blends (body/claws.ts), a step of the same warm-up.
  warmClaws,
  // Landfall's dead: the bunker's man, skinned and gloved on his solved skeleton
  // (bunker/corpse.ts), and the airliner's pilot (hulk/pilot.ts, createRunner and soldier above);
  // Landfall's chunk loads with this one (landfall/scenery.ts).
  gloves,
  stance,
  // The guns (gun/, katana/sword.ts): each rack's turning weapon (render/props.ts); the cases and
  // shells they drop (gun/drops.ts, render/fill.ts); what combat/ reads of the gun in a hand, its
  // tip and aim, its reload's and swap's cues, a rail gun's charge, the muzzles, the rocket drum's
  // steps (combat/state.ts, cues.ts, flak.ts, rocket.ts, frame/); the saber locks' cues and the
  // feel of a clinch (duel/, combat/frame/world.ts, play/frame/feel.ts). The gun's colours the
  // shaders read stay in the entry (gun/data/paint.ts, gun/flak/glsl.ts).
  aimed,
  ahead,
  charge,
  CUES,
  cues,
  drawDrops,
  fall,
  firsts,
  FLAK_CUES,
  FLAK_MUZZLES,
  flakShut,
  focus,
  gun,
  GUN_CUES,
  handOf,
  hunterGun,
  kindOf,
  launcherWhole,
  LOAD_STEPS,
  NADE_MUZZLE,
  pressAt,
  railgun,
  rifle,
  RIFLE_MUZZLE,
  sizeOf,
  swapOf,
  sword,
  // The marine's sabre over its rack (render/props.ts), and what his shield and his blade meet (render/who.ts).
  sabreAt,
  shielded,
  rebuffed,
  tip,
  // The tracer (beams/): the shots' beams, sparks and blasts, the rockets' flight and smoke
  // (rocket/), the tesla's bolts and rings (tesla/), the ninja's shuriken, bombs and smoke in
  // flight (ninja/flight.ts, smoke.ts, bomb/fuse.ts) (play/parts.ts).
  createTracer,
  // A flat blob on the floor: the acid's pool (soldier/draw.ts), and the ichor a burst crawler leaves
  // (survival/burst/splash.ts, in a chunk of its own).
  blob,
  // The rockets' smoke drawn as soft puffs (render.ts).
  createPuffPass,
  // A runner held by a tesla bolt, its bones lit (render/fill.ts), and who the bolts hold
  // (combat/frame/frame.ts). The numbers the entry reads (tesla/constants.ts) stay there.
  electrocute,
  victims,
  // What dresses a runner from another chunk (guards/draw.ts, in the caves'): a piece laid at a joint,
  // the limb a joint goes with, where a cut one lies, and a body coming apart.
  dissolve,
  createBurns,
  ofLimb,
  placeHunterPart,
  placed,
  // The marine's guns' sounds rendered as the match loads (play/match.ts); how they are played stays
  // in the entry (combat/gunfire.ts).
  bankGuns,
  // The marine's sabre: its sounds rendered with them, and what plays them (play/parts.ts).
  sabreAhead,
  createSabreHeard,
  // A melee hit's scars, blood, sparks and sounds (play/parts.ts).
  createMelee,
  // The vehicles' damage: arcs, explosions, wrecks and their debris (play/parts.ts).
  createWrecks,
  // The vehicles (rover/, craft/, vehicle/): a rover and its wheels' roll, a ship, the dust off
  // the wheels (render/fill.ts), the headlights (render/lights.ts), the driver's hands on the wheel
  // (gait/reach.ts), the camera chasing a vehicle (play/parts.ts) and its pitch at the wheel
  // (play/frame/scene.ts). The vehicles' aim (vehicle/targeting.ts) keeps its own chunk.
  chasePitch,
  craft,
  createChase,
  createDust,
  grips,
  headlights,
  rolled,
  rover,
};

export type Weapons = typeof weapons;
