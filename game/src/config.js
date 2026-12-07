// Marlowe & the Midnight Library — tuning, palette, hotspots, items, dialogue.
// Every line of dialogue below was written for this game from the brief's
// content requirements; no line is copied from anywhere else.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const STEP = 1 / 60; // fixed world step, seconds
export const WALK_SPEED = 230; // px per second
export const DIALOG_SECONDS = 5; // a line of dialogue fades after this long
export const WIN_DELAY = 1.4; // seconds between taking the Ledger and CASE CLOSED
export const FLOOR_Y_MIN = 578;
export const FLOOR_Y_MAX = 662;
export const FLOOR_X_MIN = 60;
export const FLOOR_X_MAX = 1220;

export const PALETTE = {
  wallTop: '#2a2118',
  wallBottom: '#171008',
  wainscot: '#241a10',
  floorA: '#3a2a18',
  floorB: '#2e2113',
  shelfWood: '#4a3018',
  shelfWoodDark: '#3a2412',
  bookColors: ['#7a2e2e', '#2e4a6b', '#5d6b2e', '#6b4a2e', '#54406b', '#2e6b5d', '#8a6b2e', '#3e3a5e'],
  windowNight: '#0d1626',
  windowNightDeep: '#060a14',
  moon: '#f2ead0',
  rain: '#9db8d6',
  gold: '#d8a94e',
  goldBright: '#f2cd7e',
  goldDim: '#8a6a2e',
  parchment: '#e8d9b0',
  parchmentEdge: '#b89a5e',
  ink: '#2e2113',
  speakerRed: '#7a1f1f',
  hudBar: 'rgba(12, 8, 4, 0.82)',
  carpet: '#6b1f1f',
  carpetGold: '#c8a24e',
  fireplaceStone: '#4a4440',
  fireplaceStoneDark: '#38322e',
  cabinetWood: '#5a3a1c',
  cabinetWoodDark: '#452a12',
  velvet: '#24365e',
  teal: '#2e6b6b',
  tealDark: '#1f4a4a',
  lanternGlow: 'rgba(242, 205, 126, 0.28)',
  lampGreen: '#2e6b3a',
};

export const TITLE = 'Marlowe & the Midnight Library';
export const SUBTITLE = 'A Point-and-Click Mystery';
export const TAGLINE = 'One rainy night. One missing ledger. One librarian who refuses to sleep.';
export const CONTROLS_LINE = 'Click to explore · Tab to browse · 1–7 to jump · H labels · R restart · M sound';
export const BEGIN_LINE = 'Click anywhere to begin';

// Hotspots, in the order the 1–7 keys address them. x/y is the ring centre,
// r the ring radius; stand is where Marlowe walks to when the hotspot is used.
export const HOTSPOTS = [
  { id: 'drawer', label: 'Desk Drawer', x: 465, y: 545, r: 52, standX: 465, standY: 622 },
  { id: 'page', label: 'Torn Page', x: 662, y: 646, r: 38, standX: 620, standY: 658 },
  { id: 'portrait', label: "Founder's Portrait", x: 770, y: 190, r: 68, standX: 770, standY: 600 },
  { id: 'cabinet', label: 'Oak Cabinet', x: 1110, y: 520, r: 68, standX: 1042, standY: 632 },
  { id: 'cat', label: 'Mischief the Cat', x: 928, y: 628, r: 44, standX: 898, standY: 656 },
  { id: 'fireplace', label: 'Fireplace', x: 770, y: 540, r: 62, standX: 770, standY: 640 },
  { id: 'window', label: 'Rainy Window', x: 460, y: 190, r: 78, standX: 460, standY: 600 },
];

export const ITEMS = [
  { id: 'key', name: 'Brass Key', slot: 0 },
  { id: 'page', name: 'Torn Page', slot: 1 },
  { id: 'ledger', name: 'Midnight Ledger', slot: 2 },
];

// Inventory strip, bottom right. Three slots, 64 px wide, 8 px apart.
export const INVENTORY = {
  x: 988, y: 642, slot: 64, gap: 8, label: 'INVENTORY',
};

export function slotRect(index) {
  return {
    x: INVENTORY.x + index * (INVENTORY.slot + INVENTORY.gap),
    y: INVENTORY.y,
    w: INVENTORY.slot,
    h: INVENTORY.slot,
  };
}

// Dialogue: speaker is 'Marlowe' or 'Mischief'.
export const LINES = {
  intro: {
    speaker: 'Marlowe',
    text: 'Rain needles the glass, the fire burns low, and the Midnight Ledger is gone from its shelf. Well then — if no one else will find it before midnight, I shall.',
  },
  drawerFirst: {
    speaker: 'Marlowe',
    text: 'The drawer sticks — then gives with a squeak. Beneath a bent paper clip, a small brass key.',
  },
  drawerAgain: {
    speaker: 'Marlowe',
    text: 'Empty now. Only dust, and one bent paper clip.',
  },
  pageFirst: {
    speaker: 'Marlowe',
    text: "A torn page, in hurried handwriting: 'It sleeps where the painted eyes watch.' The painting's eyes, then.",
  },
  pageAgain: {
    speaker: 'Marlowe',
    text: 'Only floorboards here. The page is already in my pocket.',
  },
  portraitBlind: {
    speaker: 'Marlowe',
    text: 'E. Whitlock, our founder. Her painted eyes seem to follow me around the room.',
  },
  portraitClue: {
    speaker: 'Marlowe',
    text: 'Her eyes… they rest on the oak cabinet. The painted eyes watch the cabinet.',
  },
  portraitDone: {
    speaker: 'Marlowe',
    text: 'Her gaze has not moved. Still the cabinet.',
  },
  cabinetLocked: {
    speaker: 'Marlowe',
    text: 'Locked. The keyhole is brass, shaped like a tiny open book.',
  },
  cabinetUnlocked: {
    speaker: 'Marlowe',
    text: 'The key turns with a soft brass click. Inside, on blue velvet, lies the Midnight Ledger.',
  },
  cabinetOpen: {
    speaker: 'Marlowe',
    text: 'Blue velvet, and the Ledger waiting. Take it, Marlowe.',
  },
  cabinetEmpty: {
    speaker: 'Marlowe',
    text: 'The velvet is empty. The Ledger has gone home.',
  },
  catFirst: {
    speaker: 'Mischief',
    text: 'Mischief blinks, slow as a closing book. The cat knows everything, and tells nothing.',
  },
  catAgain: {
    speaker: 'Mischief',
    text: 'Mischief purrs, entirely unimpressed by deadlines.',
  },
  fireplace: {
    speaker: 'Marlowe',
    text: 'The fire mutters to itself. Warm, at least.',
  },
  window: {
    speaker: 'Marlowe',
    text: 'Rain needles the glass. Out there, the whole town sleeps.',
  },
  wrongKey: {
    speaker: 'Marlowe',
    text: 'The key will not turn here. Whatever this lock wants, it is not this key.',
  },
  pageOnPortrait: {
    speaker: 'Marlowe',
    text: "I hold the page up to the portrait — 'where the painted eyes watch.' And the painted eyes rest on the cabinet.",
  },
  examineKey: {
    speaker: 'Marlowe',
    text: 'A small brass key. Its bow is curved like an open book.',
  },
  examinePage: {
    speaker: 'Marlowe',
    text: "'It sleeps where the painted eyes watch.' The clue, in hurried ink.",
  },
  examineLedger: {
    speaker: 'Marlowe',
    text: 'The Midnight Ledger. Every book this library ever lent, all in one place.',
  },
  win: {
    speaker: 'Marlowe',
    text: 'Case closed. The Ledger is home, and the clock never struck twelve.',
  },
};

export const EXAMINE_LINES = {
  key: LINES.examineKey,
  page: LINES.examinePage,
  ledger: LINES.examineLedger,
};

export const OBJECTIVES = {
  start: 'Find the Midnight Ledger before midnight.',
  key: 'A brass key in hand — it must fit a lock somewhere.',
  page: 'The painted eyes watch something. Look at the portrait.',
  portrait: 'The painted eyes watch the cabinet.',
  cabinet: 'Take the Midnight Ledger.',
  won: 'Case closed.',
};
