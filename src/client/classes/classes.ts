// The classes' models, the chunk loaded on demand (kit.ts loadClasses()): each class's pieces
// built once, and the code that poses them each frame, gathered from the files that declare them.
// Nothing in the entry imports this file but as a type: whatever it reaches only through here
// stays out of the entry. What the simulation, the prediction or combat/ use stays in the entry.
import {
  dyed,
  garb,
  garbCut,
  garbCutting,
  garbMade,
  garbTrunk,
  garbTrunking,
  garbUnder,
  garbed,
} from '../ninja/garb/garb';
import {
  dye,
  fatigued,
  fatigues,
  fatiguesCut,
  fatiguesCutting,
  fatiguesMade,
  fatiguesTrunk,
  fatiguesTrunking,
} from '../fatigues/fatigues';
import { shuriken } from '../ninja/arms';
import { newWind, windOn } from '../ninja/clock';
import { BALL } from '../ninja/bomb/motions';
import { balance, effort, throwBody, weigh } from '../ninja/bomb/trunk';
import { AHEAD } from '../ninja/data/throw';
import { OPEN_CURL, OPEN_SPREAD } from '../ninja/data/grip';
import { OWN, gripArm, gripOf, openOf } from '../ninja/grip';
import { CHAIN_CURL, TIED } from '../ninja/kusarigama/data';
import { guardLeft, looseOf } from '../ninja/guard';
import { heldNinja } from '../ninja/held';
import { newReel, reelOn } from '../ninja/kusarigama/beat';
import { hookRunner, hookView } from '../ninja/kusarigama/view';
import { streak, whirling } from '../ninja/kusarigama/whirl';
import { releaseOf } from '../ninja/motion';
import { archer, drawn, raise } from '../ninja/pose';
import { counterOf, freeLeft, letGo, throwArm, throwOf, thrownOf } from '../ninja/throw';
import { DRAW, bowIn, bowView } from '../ninja/view';
import { bomb, smokeBomb } from '../ninja/bomb/model';
import { arrow, bowSight, rested, yumi } from '../ninja/bow';
import { crossbowMouth, crossbowWhole, heldCrossbow } from '../ninja/crossbow/held';
import { quarrel } from '../ninja/crossbow/model';
import { buckle } from '../ninja/buckle';
import { kote } from '../ninja/kote';
import { chain } from '../ninja/kusarigama/chain';
import { drawHook, plumb } from '../ninja/kusarigama/draw';
import { sickle, weight } from '../ninja/kusarigama/model';
import { dress, dressedOf, mask } from '../ninja/mask';
import { pads } from '../ninja/pads';
import { blades, drape } from '../ninja/sash';
import { scarf } from '../ninja/scarf';
import { tekko } from '../ninja/tekko';
import { slideBlades } from '../hunter/rest';
import {
  blendHunter,
  folded,
  handsFree,
  hunterPose,
  hunterRig,
  rigging,
  unfold,
} from '../hunter/animation';
import { kneeCap } from '../hunter/knee';
import { inv } from '../body/constants';
import { across, arc, ik, twist } from '../body/reach';
import { hinged } from '../body/wield';
import { drift as wander } from '../ready/life';
import { MARGIN, RADII } from '../ragdoll/footing';
import { wristComputer } from '../hunter/computer';
import { discOpen, discReach, discVertices, drawDisc } from '../hunter/disc';
import { drawHarpoon, harpoonFeed, hunterHarpoon } from '../hunter/harpoon/draw';
import { stubs } from '../hunter/marine';
import { stripSwing, stripTurns } from '../hunter/strip';
import { hunter, hunting } from '../hunter/model';
import { bareHead, bareLife, bareSpikes } from '../hunter/model/bare';
import { drawHair, swung } from '../hunter/hair';
import { lids, regard } from '../hunter/regard';
import { bust } from '../hunter/model/bust';
import { neckShare } from '../hunter/model/neck';
import { settle, supple, swing } from '../hunter/motion';
import {
  repeaterAll,
  repeaterMuzzle,
  repeaterPieces,
  repeaterWhole,
} from '../hunter/repeater/draw';
import { FOLD } from '../hunter/repeater/data';
import { createLift, foldOf, lift } from '../hunter/repeater/lift';
import {
  aimArm,
  aimRunner,
  foldArm,
  foldRunner,
  raise as raiseLaser,
} from '../hunter/repeater/view';
import { absOf } from '../xeno/abs';
import { backOf } from '../xeno/back';
import { ankleOf } from '../xeno/ankle';
import { deltoidOf } from '../xeno/deltoid';
import { bent, straightOf } from '../xeno/bend';
import { spine } from '../xeno/feast/back';
import { drift, fateOf, ring, swell, tremble } from '../xeno/feast/flex';
import { glare, glaring, shaking } from '../xeno/feast/glare';
import { follow, lunge } from '../xeno/feast/lunge';
import { maul, trailing } from '../xeno/feast/maul';
import { off, seized } from '../xeno/feast/helpers';
import { kneel, knelt, raised, topple } from '../xeno/feast/prey';
import { pummel, pummeling } from '../xeno/feast/pummel';
import { breathing } from '../xeno/feast/suffer';
import { throes } from '../xeno/feast/throes';
import { strength } from '../xeno/feast/wrestle';
import {
  chew,
  clutched,
  crouch,
  eating,
  intent,
  mounted,
  seize,
  swaying,
} from '../xeno/feast/xeno';
import { FOOT_TIP } from '../xeno/data/limbs';
import { createFours } from '../xeno/fours';
import { armTones, forearmed } from '../xeno/forearm';
import { partsOf } from '../xeno/parts';
import { nape } from '../xeno/nape';
import { swimHand } from '../xeno/swim/hand';
import { createSwiping, spreadCurl, swiped, swipeOn } from '../xeno/swipe/swipe';
import { FOLD_ELBOW } from '../xeno/swipe/charge/data';
import { chargeHand, loaded, spent } from '../xeno/swipe/charge/view';
import { rakeAt, rakeHands } from '../xeno/swipe/view';
import { guardAt, guardHand } from '../xeno/swipe/guard';
import { LOPE_CURL } from '../xeno/swipe/data';
import { flap, lope } from '../xeno/swipe/lope';
import { createSwim } from '../xeno/swim/swim';
import { lashOf, tail } from '../xeno/tail';

export const classes = {
  ninja: {
    arrow,
    blades,
    bomb,
    bowSight,
    buckle,
    chain,
    crossbowMouth,
    crossbowWhole,
    drape,
    drawHook,
    dress,
    dressedOf,
    // His trousers and sleeves, on his skin.
    garb: {
      body: garb,
      made: garbMade,
      cut: garbCut,
      trunk: garbTrunk,
      under: garbUnder,
      dye: dyed,
      slices: { body: garbed, cut: garbCutting, trunk: garbTrunking },
    },
    kote,
    mask,
    pads,
    plumb,
    quarrel,
    rested,
    scarf,
    shuriken,
    sickle,
    smokeBomb,
    tekko,
    weight,
    yumi,
    // Posed each frame: his throws and their clock, his grips and guard, the bow drawn, the
    // kusarigama's beat and whirl, the bomb's trunk; the few numbers of theirs that the entry reads
    // come with them, as their data files would otherwise stay in the entry whole.
    AHEAD,
    BALL,
    CHAIN_CURL,
    DRAW,
    OPEN_CURL,
    OPEN_SPREAD,
    OWN,
    TIED,
    archer,
    balance,
    bowIn,
    bowView,
    counterOf,
    drawn,
    effort,
    freeLeft,
    gripArm,
    gripOf,
    guardLeft,
    heldCrossbow,
    heldNinja,
    hookRunner,
    hookView,
    letGo,
    looseOf,
    newReel,
    newWind,
    openOf,
    raise,
    reelOn,
    releaseOf,
    streak,
    throwArm,
    throwBody,
    throwOf,
    thrownOf,
    weigh,
    whirling,
    windOn,
  },
  xeno: {
    absOf,
    ankleOf,
    backOf,
    armTones,
    deltoidOf,
    bent,
    lashOf,
    partsOf,
    straightOf,
    tail,
    // Posed each frame: the xeno's gallop and swim, and its glory kill (feast/). Its view on a
    // wall (crawl.ts) is play/'s, and stays in the entry.
    breathing,
    chew,
    nape,
    clutched,
    createFours,
    createSwim,
    crouch,
    eating,
    fateOf,
    follow,
    forearmed,
    glare,
    glaring,
    intent,
    kneel,
    lunge,
    maul,
    mounted,
    pummel,
    pummeling,
    raised,
    seize,
    shaking,
    strength,
    swaying,
    swell,
    swimHand,
    createSwiping,
    spreadCurl,
    swiped,
    swipeOn,
    rakeAt,
    chargeHand,
    FOLD_ELBOW,
    loaded,
    spent,
    rakeHands,
    guardAt,
    guardHand,
    lope,
    flap,
    LOPE_CURL,
    throes,
    topple,
    trailing,
  },
  hunter: {
    // His own head, for the conquest's character picture.
    bareHead,
    bareLife,
    bareSpikes,
    drawHair,
    swung,
    regard,
    lids,
    bust,
    neckShare,
    discOpen,
    discReach,
    discVertices,
    drawDisc,
    drawHarpoon,
    harpoonFeed,
    hunter,
    hunting,
    hunterHarpoon,
    repeaterAll,
    repeaterMuzzle,
    repeaterPieces,
    repeaterWhole,
    wristComputer,
    slideBlades,
    // Posed each frame: his rig and its guard, the cannon folded and unfolded, the repeater's
    // barrels slid out and the arm raised to fire it.
    lift,
    aimArm,
    aimRunner,
    foldArm,
    foldRunner,
    foldOf,
    createLift,
    FOLD_CURL: FOLD.curl,
    blendHunter,
    folded,
    handsFree,
    hunterPose,
    kneeCap,
    hunterRig,
    rigging,
    stubs,
    raise: raiseLaser,
    settle,
    stripSwing,
    stripTurns,
    supple,
    swing,
    unfold,
  },
  // The marine's combat uniform, where he has no plates.
  fatigues: {
    body: fatigues,
    made: fatiguesMade,
    cut: fatiguesCut,
    trunk: fatiguesTrunk,
    dye,
    slices: { body: fatigued, cut: fatiguesCutting, trunk: fatiguesTrunking },
  },
  // What survival's chunk (survival/survival.ts) builds its own poses on, the crawler's victim and
  // the zombie's rise: through here, or the files they come from would be counted in it too. The caves'
  // brood under a ceiling (xeno/hang/), in the caves' chunk, the same.
  poses: {
    FOOT_TIP,
    MARGIN,
    RADII,
    across,
    arc,
    drift,
    hinged,
    ik,
    inv,
    knelt,
    off,
    ring,
    seized,
    spine,
    swell,
    tremble,
    twist,
    wander,
  },
};

export type Classes = typeof classes;
