// Screenshot staging: each scene plays the real rules from a fresh world —
// real clicks, real inventory, real dialogue — then the page draws it twice
// and sets window.__shotReady. Seed 1, so every run stages the same room.

import { HOTSPOTS, STEP } from './config.js';
import { clickAt, createWorld, selectSlot, step, useHotspot } from './world.js';

export const SHOT_NAMES = ['start', 'play', 'clue', 'end'];

function idle(w, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) step(w);
}

function clickHotspot(w, id) {
  const h = HOTSPOTS.find((s) => s.id === id);
  clickAt(w, h.x, h.y);
}

function walkToHotspot(w, id) {
  const h = HOTSPOTS.find((s) => s.id === id);
  const m = w.marlowe;
  m.tx = h.standX;
  m.ty = h.standY;
  m.x = h.standX;
  m.y = h.standY;
  m.walking = false;
  m.facing = h.standX >= 640 ? -1 : 1;
}

/** Stage one scene on a fresh world. Returns the staged world. */
export function stageShot(name, seed = 1) {
  const w = createWorld(seed);
  if (name === 'start') {
    // Title over the room, idle ~6 s so the fire, rain and dust settle.
    w.showLabels = false;
    idle(w, 6);
    return w;
  }

  // play / clue / end all begin the same way: title click, then the real chain.
  clickAt(w, 640, 360); // title -> play + intro
  clickHotspot(w, 'drawer'); // Brass Key
  clickHotspot(w, 'page'); // Torn Page
  clickHotspot(w, 'portrait'); // the clue: the painted eyes watch the cabinet
  walkToHotspot(w, 'portrait');
  w.hover = HOTSPOTS.findIndex((h) => h.id === 'cabinet');
  w.showLabels = true;
  idle(w, 1.2);
  if (name === 'play') return w;

  // clue: select the key and use it on the cabinet (open, Ledger glowing).
  selectSlot(w, 0);
  useHotspot(w, 'cabinet');
  walkToHotspot(w, 'cabinet');
  idle(w, 1.2);
  if (name === 'clue') return w;

  // end: take the Ledger, wait for the win to land, then force the numbers
  // the win screen shows: 03:12 and 14 clicks.
  useHotspot(w, 'cabinet');
  idle(w, 1.6);
  w.playTime = 3 * 60 + 12;
  w.clicks = 14;
  return w;
}
