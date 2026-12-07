// The classes' models, the chunk loaded on demand (kit.ts loadClasses()): each class's pieces
// built once, gathered from the files that declare them. Nothing in the entry imports this file
// but as a type: whatever it reaches only through here stays out of the entry.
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
import { partsOf } from '../xeno/parts';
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
