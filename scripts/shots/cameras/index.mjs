// The named targets: a model or a map, its page parameters and its fixed cameras.
import armor from './armor.mjs';
import astro from './astro.mjs';
import buggy from './buggy.mjs';
import { burst, burstZombie } from './burst.mjs';
import crawler from './crawler.mjs';
import { crossbow, crossbowBurst, crossbowReload } from './crossbow.mjs';
import { dictator, dictatorThrone } from './dictator.mjs';
import {
  chief,
  chiefDead,
  chiefHalberd,
  guard,
  guardDead,
  guardFort,
  halberd,
  halberdTwo,
} from './guard.mjs';
import { chiefFight, guardFight } from './guard-fight.mjs';
import chiefSpecials from './chief-specials.mjs';
import { prey, preyClaw, preyGlory, preyHunter, preyRun } from './prey.mjs';
import effects from './effects.mjs';
import { emberBolt, emberHunter, emberMarine, emberNinja, emberWall, emberXeno } from './ember.mjs';
import evac from './evac.mjs';
import { champion6, champion40, championHunter } from './champion.mjs';
import { gladiusAstro, gladiusFight } from './gladius-fight.mjs';
import { saberLocks } from './saber-lock.mjs';
import { gladius, gladiusCave } from './gladius.mjs';
import { farfoe40, farfoe70 } from './farfoe.mjs';
import feast from './feast.mjs';
import { feastEyes, feastEyesHunter, feastEyesNinja } from './feast-eyes.mjs';
import {
  glory,
  gloryNinja,
  gloryHunter,
  gloryXeno,
  gloryTemple,
  gloryTempleNinja,
  gloryTempleHunter,
  gloryTempleXeno,
  glorySkewer,
  glorySabres,
  gloryBosses,
  glorySkewerMarine,
  glorySkewerNinja,
  glorySkewerHunter,
  glorySkewerXeno,
  gloryTrophy,
  gloryTrophyMarine,
  gloryTrophyNinja,
  gloryTrophyHunter,
  gloryTrophyXeno,
  gloryTrophyBlades,
  gloryTrophyBladesNinja,
  gloryTrophyBladesHunter,
  gloryTrophyBladesXeno,
  gloryCrush,
  gloryCrushNinja,
  gloryCrushHunter,
  gloryCrushXeno,
  gloryCrushByHunter,
  gloryStomp,
  gloryStompByHunter,
  gloryStompHunter,
  gloryStompNinja,
  gloryStompXeno,
  gloryTwist,
  gloryTwistNinja,
  gloryTwistHunter,
  gloryTwistXeno,
  gloryTwistByHunter,
  gloryRun,
  gloryRunCrush,
  gloryRunSkewer,
  gloryRunTwist,
} from './glory.mjs';
import highline from './highline.mjs';
import highlineGen from './highline-gen.mjs';
import tranquilityGen from './tranquility-gen.mjs';
import landfallGen from './landfall-gen.mjs';
import seraphGen from './seraph-gen.mjs';
import hunter from './hunter.mjs';
import laserHunter from './laser-hunter.mjs';
import xenoLope from './xeno-lope.mjs';
import {
  itchOg,
  itchTactics,
  itchCover,
  itchHighline,
  itchLandfall,
  itchSeraph,
  itchTranquility,
} from './itch.mjs';
import dread, { dreadScale } from './dread.mjs';
import kaze, { kazeScale } from './kaze.mjs';
import dreadActs from './dread-acts.mjs';
import dreadYard from './dread-yard.mjs';
import jarlDen from './jarl-den.mjs';
import kazeNave from './kaze-nave.mjs';
import kazeActs from './kaze-acts.mjs';
import kazeFight from './kaze-fight.mjs';
import landfall from './landfall.mjs';
import beachhead from './beachhead.mjs';
import barge from './barge.mjs';
import downpour from './downpour.mjs';
import riders from './riders.mjs';
import leader from './leader.mjs';
import gun from './gun.mjs';
import latch from './latch.mjs';
import { latchAstro, latchHunter, latchNinja } from './latch-roles.mjs';
import marine from './marine.mjs';
import caves, { foes as cavesFoes, plain as cavesPlain } from './caves.mjs';
import cavesHang from './caves-hang.mjs';
import cavesScenes from './caves-scenes.mjs';
import xenoHang from './xeno-hang.mjs';
import fort from './fort.mjs';
import revolt, { revoltCtf, revoltHyoko, revoltKrigare, revoltTerran } from './revolt.mjs';
import { hyoko, krigare, terran } from './fort-dress.mjs';
import {
  shadowsCaves,
  shadowsEyes,
  shadowsEyesGun,
  shadowsHighline,
  shadowsLandfall,
  shadowsSeraphfall,
  shadowsTranquility,
} from './shadows.mjs';
import {
  lightCaves,
  lightFoe,
  lightHighline,
  lightLandfall,
  lightSeraphfall,
  lightSeraphGen,
  lightTranquility,
  lightMoonGen,
} from './light.mjs';
import palace from './palace.mjs';
import palaceGuards from './palace-guards.mjs';
import ninja from './ninja.mjs';
import pistol from './pistol.mjs';
import pistolHunter from './pistol-hunter.mjs';
import clawhit from './clawhit.mjs';
import { katanaArc, katanaChain, katanaSlash } from './katana-chain.mjs';
import {
  katanaDuel,
  katanaOpened,
  katanaWard,
  katanaWardNinja,
  katanaBlocked,
  katanaWalk,
  katanaFrom,
  katanaOwnBlocked,
  katanaOwnCuts,
  katanaOwnGuard,
  katanaOwnSlash,
} from './katana-guard.mjs';
import slashhit from './slashhit.mjs';
import reload from './reload.mjs';
import reloadRifle from './reload-rifle.mjs';
import reloadHunter from './reload-hunter.mjs';
import radio, { radioAstro } from './radio.mjs';
import rifle from './rifle.mjs';
import rocket from './rocket.mjs';
import rts from './rts.mjs';
import rtsDrop, { rtsDropFlight } from './rts-drop.mjs';
import rtsGen from './rts-gen.mjs';
import rtsOpen from './rts-open.mjs';
import rtsOpenBeach from './rts-open-beach.mjs';
import rtsOpenMoon from './rts-open-moon.mjs';
import rtsOpenSeraph from './rts-open-seraph.mjs';
import rtsBeach from './rts-beach.mjs';
import { rtsMoon, rtsMoonDrop, rtsMoonGen } from './rts-moon.mjs';
import { rtsLandfall, rtsLandfallGen, rtsSeraph, rtsSeraphGen } from './rts-cut.mjs';
import { rtsSeraphSite, rtsSeraphSiteBare, rtsSeraphSiteGen } from './rts-seraph.mjs';
import shell from './shell.mjs';
import storm from './storm.mjs';
import jarl from './jarl.mjs';
import jarlIntro from './jarl-intro.mjs';
import jarlRaid from './jarl-raid.mjs';
import seraphfall from './seraphfall.mjs';
import tesla from './tesla.mjs';
import tranquility from './tranquility.mjs';
import xeno from './xeno.mjs';
import zombie from './zombie.mjs';
import rise, { riseHunter, riseNinja } from './rise.mjs';
import { zombieHunter } from './zombie-roles.mjs';

export const TARGETS = {
  // The Jarl's den, a closed part of Landfall (docs/JARL.md).
  'jarl-den': jarlDen,
  'dread-yard': dreadYard,
  'kaze-nave': kazeNave,
  // Kazehime's acts in it (demo/shots-goddess.ts).
  'kaze-acts': kazeActs,
  // And what she throws and blows round them (src/client/boss/kaze/).
  'kaze-fight': kazeFight,
  // The Dreadnought's acts in its yard (demo/shots-machine.ts).
  'dread-acts': dreadActs,
  // Marketing pictures for the itch.io page (itch.mjs).
  'itch-cover': itchCover,
  'itch-og': itchOg,
  'itch-highline': itchHighline,
  'itch-tranquility': itchTranquility,
  'itch-landfall': itchLandfall,
  'itch-seraph': itchSeraph,
  'itch-tactics': itchTactics,
  farfoe40,
  farfoe70,
  // The sun's shadows up close (shadows.mjs).
  'shadows-eyes': shadowsEyes,
  'shadows-eyes-gun': shadowsEyesGun,
  'shadows-highline': shadowsHighline,
  'shadows-tranquility': shadowsTranquility,
  'shadows-landfall': shadowsLandfall,
  'shadows-seraphfall': shadowsSeraphfall,
  'shadows-caves': shadowsCaves,
  // The pixel mode's light (light.mjs).
  'light-highline': lightHighline,
  'light-tranquility': lightTranquility,
  'light-landfall': lightLandfall,
  'light-seraphfall': lightSeraphfall,
  'light-caves': lightCaves,
  'light-seraph-gen': lightSeraphGen,
  'light-foe': lightFoe,
  'light-moon-gen': lightMoonGen,
  champion6,
  champion40,
  'champion-hunter': championHunter,
  astro,
  armor,
  dictator,
  // His guards at the caves' way out (src/client/guards/).
  guard,
  'guard-dead': guardDead,
  'guard-fort': guardFort,
  'guard-fight': guardFight,
  'chief-specials': chiefSpecials,
  'chief-fight': chiefFight,
  chief,
  'chief-dead': chiefDead,
  halberd,
  // The marine's gladius and shield of light (src/client/gladius/), not yet in the game.
  gladius,
  'gladius-cave': gladiusCave,
  // Fighting with them (src/client/gladius/motion/).
  'gladius-fight': gladiusFight,
  'gladius-astro': gladiusAstro,
  ...saberLocks,
  ...glorySabres,
  ...gloryBosses,
  'halberd-two': halberdTwo,
  'chief-halberd': chiefHalberd,
  // The boss of the Krigare capital (src/client/jarl/).
  jarl,
  // The boss of the Terran capital (src/client/dread/).
  dread,
  'dread-scale': dreadScale,
  // The boss of the Hyoko capital and her shrines (src/client/kaze/).
  kaze,
  'kaze-scale': kazeScale,
  // What flies and marks the floor in his fight, in his den (src/client/boss/jarl/).
  'jarl-raid': jarlRaid,
  // His cinematic before the fight, from its first tick (src/client/boss/intro/).
  'jarl-intro': jarlIntro,
  'dictator-throne': dictatorThrone,
  ninja,
  marine,
  hunter,
  'laser-hunter': laserHunter,
  'xeno-lope': xenoLope,
  xeno,
  // The radio's speakers, each class's face as its screen shows it (src/client/play/radio.ts).
  radio,
  'radio-astro': radioAstro,
  highline,
  // The tactics demo's buildings on Highline's control points (demo/rts/buildings/).
  rts,
  // The same on a generated Highline, where each variant has room for them (src/shared/tactics/buildings/site/).
  'rts-gen': rtsGen,
  'rts-open': rtsOpen,
  'rts-open-seraph': rtsOpenSeraph,
  'rts-open-beach': rtsOpenBeach,
  'rts-open-moon': rtsOpenMoon,
  // The same on Tranquility, hand-made and generated (`--seed`), on their slabs (src/shared/tactics/buildings/site/relief.ts).
  'rts-moon': rtsMoon,
  'rts-moon-gen': rtsMoonGen,
  'rts-moon-drop': rtsMoonDrop,
  // The same on a generated Landfall (`--seed`), on plinths on dry sand (src/shared/tactics/buildings/site/relief.ts).
  'rts-beach': rtsBeach,
  // The caves' evacuation ships, one a faction (src/client/caves/ship/).
  evac,
  // The dropship that brings the tactics demo's reinforcements (src/client/dropship/).
  'rts-drop': rtsDrop,
  'rts-drop-flight': rtsDropFlight,
  // The tactics view's cut-away over the fighters (render/cut/): Landfall's forest, Seraphfall's chains.
  'rts-landfall': rtsLandfall,
  'rts-landfall-gen': rtsLandfallGen,
  'rts-seraph': rtsSeraph,
  'rts-seraph-gen': rtsSeraphGen,
  // The buildings on Seraphfall, hand-made and generated, A and C in Hell (src/shared/tactics/buildings/site/seraph.ts).
  'rts-seraph-site': rtsSeraphSite,
  'rts-seraph-site-gen': rtsSeraphSiteGen,
  'rts-seraph-site-bare': rtsSeraphSiteBare,
  'highline-gen': highlineGen,
  'tranquility-gen': tranquilityGen,
  // The hand-made Tranquility from the generated one's cameras: the reference beside its seeds.
  'tranquility-hand': { ...tranquilityGen, page: { map: 'tranquility', park: true } },
  'landfall-gen': landfallGen,
  // Landfall's buggy parked on red's camp, round it on foot.
  buggy,
  // The hand-made Landfall from the generated one's cameras: the reference beside its seeds.
  'landfall-hand': { ...landfallGen, page: { map: 'landfall', park: true } },
  'seraph-gen': seraphGen,
  // The hand-made Seraphfall from the generated one's cameras: the reference beside its seeds.
  'seraph-hand': { ...seraphGen, page: { map: 'seraphfall' } },
  landfall,
  // Landfall in the mode 'assault': the landing's own map (docs/ASSAULT.md).
  beachhead,
  // The same at the Low grain, as the demo's other map cards: its `card` camera (demo/maps/landing.png).
  'beachhead-card': {
    ...beachhead,
    page: { ...beachhead.page, art: 2, squad: [0, 1, 4, 0].map(r => [0, 0, 0, 0, 0, r]) },
  },
  // The landing barge on that map at fixed round ticks (src/client/assault/barge/).
  barge,
  // Men in its storm, and its barges in the swell (src/client/weather/).
  downpour,
  // Its riders braced on the deck as it runs in (src/client/gait/deck.ts).
  riders,
  // The leader at the bow of the first barge (src/client/assault/leader/).
  leader,
  // The landing's bunker laser gun, manned and not (src/client/assault/gun/).
  gun,
  tranquility,
  seraphfall,
  // The night fort, the infiltration's arena (docs/INFILTRATION.md).
  fort,
  // The insurgent city, the uprisings' arena (docs/UPRISING.md).
  revolt,
  // Its two bases in capture the flag (src/client/revolt/bases/).
  'revolt-ctf': revoltCtf,
  // The same with each faction's statue on its square (src/client/revolt/statue/).
  'revolt-terran': revoltTerran,
  'revolt-hyoko': revoltHyoko,
  'revolt-krigare': revoltKrigare,
  // The caves, the conquest's first level (docs/CAVES.md).
  caves,
  'caves-foes': cavesFoes,
  'caves-plain': cavesPlain,
  // Its brood under the rock.
  'caves-hang': cavesHang,
  // Its two scenes (src/client/caves/cast/).
  'caves-scenes': cavesScenes,
  'xeno-hang': xenoHang,
  'fort-terran': terran,
  'fort-hyoko': hyoko,
  'fort-krigare': krigare,
  // The Dictator's palace, the boss mode's arena.
  palace,
  'palace-guards': palaceGuards,
  // His lightning and his rise's shock wave there (src/client/boss/storm/).
  storm,
  // His shell of stones and his balls of energy (src/client/boss/shell/).
  shell,
  tesla,
  effects,
  prey,
  'prey-hunter': preyHunter,
  'prey-run': preyRun,
  'prey-claw': preyClaw,
  'prey-glory': preyGlory,
  pistol,
  'pistol-hunter': pistolHunter,
  clawhit,
  slashhit,
  'katana-arc': katanaArc,
  'katana-ward': katanaWard,
  'katana-ward-ninja': katanaWardNinja,
  'katana-duel': katanaDuel,
  'katana-opened': katanaOpened,
  'katana-blocked': katanaBlocked,
  'katana-guard-walk': katanaWalk,
  'katana-guard-cut': katanaFrom,
  'katana-own-blocked': katanaOwnBlocked,
  'katana-own-slash': katanaOwnSlash,
  'katana-own-cuts': katanaOwnCuts,
  'katana-own-guard': katanaOwnGuard,
  'katana-chain': katanaChain,
  'katana-slash': katanaSlash,
  rifle,
  rocket,
  crossbow,
  'crossbow-burst': crossbowBurst,
  'crossbow-reload': crossbowReload,
  reload,
  'reload-rifle': reloadRifle,
  'reload-hunter': reloadHunter,
  crawler,
  latch,
  'latch-ninja': latchNinja,
  'latch-astro': latchAstro,
  'latch-hunter': latchHunter,
  zombie,
  'zombie-hunter': zombieHunter,
  feast,
  // The same from the xeno's own eyes (src/client/xeno/feast/eyes/).
  'feast-eyes': feastEyes,
  'feast-eyes-ninja': feastEyesNinja,
  'feast-eyes-hunter': feastEyesHunter,
  glory,
  'glory-ninja': gloryNinja,
  'glory-hunter': gloryHunter,
  'glory-xeno': gloryXeno,
  'glory-temple': gloryTemple,
  'glory-temple-ninja': gloryTempleNinja,
  'glory-temple-hunter': gloryTempleHunter,
  'glory-temple-xeno': gloryTempleXeno,
  'glory-skewer': glorySkewer,
  'glory-skewer-marine': glorySkewerMarine,
  'glory-skewer-ninja': glorySkewerNinja,
  'glory-skewer-hunter': glorySkewerHunter,
  'glory-skewer-xeno': glorySkewerXeno,
  'glory-trophy': gloryTrophy,
  'glory-trophy-marine': gloryTrophyMarine,
  'glory-trophy-ninja': gloryTrophyNinja,
  'glory-trophy-hunter': gloryTrophyHunter,
  'glory-trophy-xeno': gloryTrophyXeno,
  'glory-trophy-blades': gloryTrophyBlades,
  'glory-trophy-blades-ninja': gloryTrophyBladesNinja,
  'glory-trophy-blades-hunter': gloryTrophyBladesHunter,
  'glory-trophy-blades-xeno': gloryTrophyBladesXeno,
  'glory-crush': gloryCrush,
  'glory-crush-ninja': gloryCrushNinja,
  'glory-crush-hunter': gloryCrushHunter,
  'glory-crush-xeno': gloryCrushXeno,
  'glory-crush-by-hunter': gloryCrushByHunter,
  'glory-stomp': gloryStomp,
  'glory-stomp-ninja': gloryStompNinja,
  'glory-stomp-hunter': gloryStompHunter,
  'glory-stomp-xeno': gloryStompXeno,
  'glory-stomp-by-hunter': gloryStompByHunter,
  'glory-twist': gloryTwist,
  'glory-twist-ninja': gloryTwistNinja,
  'glory-twist-hunter': gloryTwistHunter,
  'glory-twist-xeno': gloryTwistXeno,
  'glory-twist-by-hunter': gloryTwistByHunter,
  'glory-run': gloryRun,
  'glory-run-crush': gloryRunCrush,
  'glory-run-skewer': gloryRunSkewer,
  'glory-run-twist': gloryRunTwist,
  rise,
  'rise-hunter': riseHunter,
  'rise-ninja': riseNinja,
  burst,
  'burst-zombie': burstZombie,
  'ember-bolt': emberBolt,
  'ember-marine': emberMarine,
  'ember-xeno': emberXeno,
  'ember-ninja': emberNinja,
  'ember-hunter': emberHunter,
  'ember-wall': emberWall,
};
