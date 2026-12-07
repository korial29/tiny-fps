// The classes' models, the chunk loaded on demand (kit.ts loadClasses()): each class's pieces
// built once, gathered from the files that declare them. Nothing in the entry imports this file
// but as a type: whatever it reaches only through here stays out of the entry.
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

export const classes = {
  ninja: {},
  xeno: {},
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
