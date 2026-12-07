// The classes' models, the chunk loaded on demand (kit.ts loadClasses()): each class's pieces
// built once, and the code that poses them each frame, gathered from the files that declare them.
// Nothing in the entry imports this file but as a type: whatever it reaches only through here
// stays out of the entry. What the simulation, the prediction or combat/ use stays in the entry.
import { shuriken } from '../ninja/arms';
import { bomb, smokeBomb } from '../ninja/bomb/model';
import { arrow, bowSight, rested, yumi } from '../ninja/bow';
import { buckle } from '../ninja/buckle';
import { kote } from '../ninja/kote';
import { chain } from '../ninja/kusarigama/chain';
import { drawHook, plumb } from '../ninja/kusarigama/draw';
import { sickle, weight } from '../ninja/kusarigama/model';
import { dress, dressedOf, mask } from '../ninja/mask';
import { pads } from '../ninja/pads';
import { blades, drape } from '../ninja/sash';
import { tekko } from '../ninja/tekko';
import { wristComputer } from '../hunter/computer';
import { discOpen, discReach, discVertices, drawDisc } from '../hunter/disc';
import { drawHarpoon, harpoonFeed, hunterHarpoon } from '../hunter/harpoon/draw';
import { hunter } from '../hunter/model';
import {
  repeaterAll,
  repeaterMuzzle,
  repeaterPieces,
  repeaterWhole,
} from '../hunter/repeater/draw';
import { backOf } from '../xeno/back';
import { bent, straightOf } from '../xeno/bend';
import { fateOf, swell } from '../xeno/feast/flex';
import { glare, glaring, shaking } from '../xeno/feast/glare';
import { follow, lunge } from '../xeno/feast/lunge';
import { maul, trailing } from '../xeno/feast/maul';
import { kneel, raised, topple } from '../xeno/feast/prey';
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
import { createFours } from '../xeno/fours';
import { partsOf } from '../xeno/parts';
import { swimHand } from '../xeno/swim/hand';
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
    drape,
    drawHook,
    dress,
    dressedOf,
    kote,
    mask,
    pads,
    plumb,
    rested,
    shuriken,
    sickle,
    smokeBomb,
    tekko,
    weight,
    yumi,
  },
  xeno: {
    backOf,
    bent,
    lashOf,
    partsOf,
    straightOf,
    tail,
    // Posed each frame: the xenomorph's gallop and swim, and its glory kill (feast/). Its view on a
    // wall (crawl.ts) is play/'s, and stays in the entry.
    breathing,
    chew,
    clutched,
    createFours,
    createSwim,
    crouch,
    eating,
    fateOf,
    follow,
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
    throes,
    topple,
    trailing,
  },
  hunter: {
    discOpen,
    discReach,
    discVertices,
    drawDisc,
    drawHarpoon,
    harpoonFeed,
    hunter,
    hunterHarpoon,
    repeaterAll,
    repeaterMuzzle,
    repeaterPieces,
    repeaterWhole,
    wristComputer,
  },
};

export type Classes = typeof classes;
