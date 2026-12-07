// Marlowe & the Midnight Library — pure world rules.
// No canvas, no DOM, no audio in here: every function is testable headlessly.
// Screens: 'title' -> 'play' -> 'win'. One source of truth: world.screen.

import {
  DIALOG_SECONDS, FLOOR_X_MAX, FLOOR_X_MIN, FLOOR_Y_MAX, FLOOR_Y_MIN,
  HOTSPOTS, INVENTORY, ITEMS, LINES, OBJECTIVES, STEP, WALK_SPEED, WIN_DELAY,
} from './config.js';
import { intRange, makeRng, pick, range } from './random.js';
import { BIT } from './input.js';

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const world = {
    seed,
    screen: 'title',
    time: 0,
    playTime: 0,
    clicks: 0,
    dialog: null,
    flags: {
      drawerOpened: false,
      keyTaken: false,
      pageTaken: false,
      portraitRead: false,
      cabinetUnlocked: false,
      ledgerTaken: false,
      catPetted: false,
    },
    inventory: [null, null, null],
    selected: null,
    hover: -1,
    focus: -1,
    showLabels: false,
    muted: false,
    marlowe: { x: 400, y: 600, tx: 400, ty: 600, facing: 1, walking: false, phase: 0 },
    winTimer: null,
    decor: buildDecor(rng),
  };
  return world;
}

function buildDecor(rng) {
  // Book spines: two shelves, four rows each, colours from the seeded RNG.
  const shelves = [];
  for (const shelf of ['left', 'right']) {
    const rows = [];
    for (let row = 0; row < 4; row++) {
      const books = [];
      let count = intRange(rng, 9, 13);
      for (let i = 0; i < count; i++) {
        books.push({
          w: range(rng, 13, 24),
          h: range(rng, 52, 66),
          color: pick(rng, ['#7a2e2e', '#2e4a6b', '#5d6b2e', '#6b4a2e', '#54406b', '#2e6b5d', '#8a6b2e', '#3e3a5e']),
          lean: range(rng, -0.06, 0.06),
        });
      }
      rows.push(books);
    }
    shelves.push({ shelf, rows });
  }
  // Rain inside the window rect, slanted, looping from the top.
  const rain = [];
  for (let i = 0; i < 70; i++) {
    rain.push({
      x: range(rng, 332, 588), y: range(rng, 70, 310),
      len: range(rng, 10, 22), speed: range(rng, 260, 420),
    });
  }
  // Dust motes drifting in the lamplight and by the fire.
  const dust = [];
  for (let i = 0; i < 26; i++) {
    dust.push({
      x: range(rng, 360, 580), y: range(rng, 400, 560),
      r: range(rng, 0.8, 2.2), phase: range(rng, 0, Math.PI * 2),
      speed: range(rng, 0.2, 0.7),
    });
  }
  // Embers rising from the fire.
  const embers = [];
  for (let i = 0; i < 10; i++) {
    embers.push({
      x: range(rng, 726, 814), y: range(rng, 520, 580),
      speed: range(rng, 18, 42), phase: range(rng, 0, Math.PI * 2),
    });
  }
  return { shelves, rain, dust, embers };
}

export function clueCount(w) {
  const f = w.flags;
  return (f.keyTaken ? 1 : 0) + (f.pageTaken ? 1 : 0) + (f.portraitRead ? 1 : 0);
}

export function objective(w) {
  const f = w.flags;
  if (w.screen === 'win') return OBJECTIVES.won;
  if (f.cabinetUnlocked && !f.ledgerTaken) return OBJECTIVES.cabinet;
  if (f.portraitRead) return OBJECTIVES.portrait;
  if (f.pageTaken) return OBJECTIVES.page;
  if (f.keyTaken) return OBJECTIVES.key;
  return OBJECTIVES.start;
}

export function fmtTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function hotspotAt(w, x, y) {
  for (let i = 0; i < HOTSPOTS.length; i++) {
    const h = HOTSPOTS[i];
    const dx = x - h.x;
    const dy = y - h.y;
    if (dx * dx + dy * dy <= h.r * h.r) return i;
  }
  return -1;
}

export function slotAt(x, y) {
  for (let i = 0; i < 3; i++) {
    const r = slotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

function slotRect(index) {
  return {
    x: INVENTORY.x + index * (INVENTORY.slot + INVENTORY.gap),
    y: INVENTORY.y,
    w: INVENTORY.slot,
    h: INVENTORY.slot,
  };
}

function setDialog(w, line) {
  w.dialog = { speaker: line.speaker, text: line.text, until: w.time + DIALOG_SECONDS };
}

function walkTo(w, x, y) {
  const m = w.marlowe;
  m.tx = Math.max(FLOOR_X_MIN, Math.min(FLOOR_X_MAX, x));
  m.ty = Math.max(FLOOR_Y_MIN, Math.min(FLOOR_Y_MAX, y));
  if (Math.abs(m.tx - m.x) > 4) m.facing = m.tx > m.x ? 1 : -1;
  m.walking = Math.hypot(m.tx - m.x, m.ty - m.y) > 4;
}

export function startGame(w) {
  w.screen = 'play';
  w.playTime = 0;
  setDialog(w, LINES.intro);
}

export function resetWorld(w) {
  const muted = w.muted;
  const fresh = createWorld(w.seed);
  fresh.muted = muted;
  for (const key of Object.keys(fresh)) w[key] = fresh[key];
}

// ---- the fixed step: animation, walking, timers, dialogue expiry ----

export function step(w, dt = STEP) {
  w.time += dt;
  if (w.screen === 'play') w.playTime += dt;
  if (w.dialog && w.time >= w.dialog.until) w.dialog = null;

  // Marlowe walks toward his target at ~230 px/s, bobbing as he goes.
  const m = w.marlowe;
  if (m.walking) {
    const dx = m.tx - m.x;
    const dy = m.ty - m.y;
    const dist = Math.hypot(dx, dy);
    const move = WALK_SPEED * dt;
    if (dist <= move) {
      m.x = m.tx;
      m.y = m.ty;
      m.walking = false;
    } else {
      m.x += (dx / dist) * move;
      m.y += (dy / dist) * move;
      m.phase += dt * 11;
    }
  }

  // Rain falls and loops back to the top of the window.
  for (const drop of w.decor.rain) {
    drop.y += drop.speed * dt;
    if (drop.y > 312) {
      drop.y = 68;
      drop.x = 332 + ((drop.x - 332 + 37) % 256);
    }
  }
  // Dust drifts slowly in the lamplight.
  for (const mote of w.decor.dust) {
    mote.x += Math.sin(w.time * mote.speed + mote.phase) * 0.12;
    mote.y += Math.cos(w.time * mote.speed * 0.7 + mote.phase) * 0.08;
  }
  // Embers rise from the fire and start again at the grate.
  for (const ember of w.decor.embers) {
    ember.y -= ember.speed * dt;
    if (ember.y < 512) {
      ember.y = 580;
      ember.x = 726 + ((ember.x - 726 + 13) % 88);
    }
  }

  // Taking the Ledger starts the ~1.4 s walk to CASE CLOSED.
  if (w.winTimer !== null) {
    w.winTimer -= dt;
    if (w.winTimer <= 0) {
      w.winTimer = null;
      w.dialog = null;
      w.screen = 'win';
    }
  }
}

// ---- clicks ----

export function clickAt(w, x, y) {
  if (w.screen === 'title') {
    startGame(w);
    return ['begin'];
  }
  if (w.screen !== 'play') return [];
  w.clicks += 1;
  const slot = slotAt(x, y);
  if (slot >= 0) return selectSlot(w, slot);
  const hot = hotspotAt(w, x, y);
  if (hot >= 0) return useHotspot(w, HOTSPOTS[hot].id);
  // Empty floor: walk there, no dialogue.
  walkTo(w, x, y);
  return ['click'];
}

export function selectSlot(w, index) {
  const item = w.inventory[index];
  if (!item) return [];
  if (w.selected === item) {
    w.selected = null;
    return ['click'];
  }
  w.selected = item;
  const line = { key: LINES.examineKey, page: LINES.examinePage, ledger: LINES.examineLedger }[item];
  setDialog(w, line);
  return ['click'];
}

// ---- hotspot rules ----

export function useHotspot(w, id) {
  if (w.screen !== 'play') return [];
  const hot = HOTSPOTS.find((h) => h.id === id);
  if (!hot) return [];
  walkTo(w, hot.standX, hot.standY);
  w.hover = HOTSPOTS.indexOf(hot);
  const f = w.flags;

  // An item in hand is offered to the hotspot first.
  if (w.selected) {
    if (id === 'cabinet' && w.selected === 'key' && !f.cabinetUnlocked && !f.ledgerTaken) {
      f.cabinetUnlocked = true;
      w.selected = null;
      setDialog(w, LINES.cabinetUnlocked);
      return ['unlock'];
    }
    if (id === 'portrait' && w.selected === 'page' && !f.portraitRead) {
      f.portraitRead = true;
      setDialog(w, LINES.pageOnPortrait);
      return ['rustle'];
    }
    if (w.selected === 'key') {
      setDialog(w, LINES.wrongKey);
      return ['deny'];
    }
    // Any other item: the hotspot behaves as usual.
  }

  switch (id) {
    case 'drawer': {
      if (!f.keyTaken) {
        f.keyTaken = true;
        f.drawerOpened = true;
        w.inventory[ITEMS[0].slot] = 'key';
        setDialog(w, LINES.drawerFirst);
        return ['pickup'];
      }
      setDialog(w, LINES.drawerAgain);
      return ['click'];
    }
    case 'page': {
      if (!f.pageTaken) {
        f.pageTaken = true;
        w.inventory[ITEMS[1].slot] = 'page';
        setDialog(w, LINES.pageFirst);
        return ['rustle'];
      }
      setDialog(w, LINES.pageAgain);
      return ['click'];
    }
    case 'portrait': {
      if (!f.pageTaken) {
        setDialog(w, LINES.portraitBlind);
        return ['click'];
      }
      if (!f.portraitRead) {
        f.portraitRead = true;
        setDialog(w, LINES.portraitClue);
        return ['rustle'];
      }
      setDialog(w, LINES.portraitDone);
      return ['click'];
    }
    case 'cabinet': {
      if (f.ledgerTaken) {
        setDialog(w, LINES.cabinetEmpty);
        return ['click'];
      }
      if (f.cabinetUnlocked) {
        f.ledgerTaken = true;
        w.inventory[ITEMS[2].slot] = 'ledger';
        w.winTimer = WIN_DELAY;
        setDialog(w, LINES.cabinetOpen);
        return ['pickup'];
      }
      setDialog(w, LINES.cabinetLocked);
      return ['click'];
    }
    case 'cat': {
      if (!f.catPetted) {
        f.catPetted = true;
        setDialog(w, LINES.catFirst);
        return ['purr'];
      }
      setDialog(w, LINES.catAgain);
      return ['purr'];
    }
    case 'fireplace': {
      setDialog(w, LINES.fireplace);
      return ['click'];
    }
    case 'window': {
      setDialog(w, LINES.window);
      return ['click'];
    }
    default:
      return [];
  }
}

// ---- keyboard action bits (see input.js for the bit layout) ----

export function applyBits(w, bits) {
  const events = [];
  if (bits & BIT.RESTART) {
    if (w.screen !== 'title') {
      resetWorld(w);
      events.push('click');
    }
    return events;
  }
  if (w.screen !== 'play') return events;
  if (bits & BIT.MUTE) {
    w.muted = !w.muted;
    events.push('click');
  }
  if (bits & BIT.LABELS) {
    w.showLabels = !w.showLabels;
    events.push('click');
  }
  if (bits & BIT.CANCEL) {
    w.selected = null;
    w.dialog = null;
    events.push('click');
  }
  if (bits & BIT.TAB_NEXT) {
    w.focus = (w.focus + 1) % HOTSPOTS.length;
    w.hover = w.focus;
    w.showLabels = true;
    events.push('click');
  }
  if (bits & BIT.TAB_PREV) {
    w.focus = (w.focus - 1 + HOTSPOTS.length) % HOTSPOTS.length;
    w.hover = w.focus;
    w.showLabels = true;
    events.push('click');
  }
  if (bits & BIT.ACTIVATE) {
    if (w.focus >= 0) events.push(...useHotspot(w, HOTSPOTS[w.focus].id));
  }
  for (let n = 0; n < 7; n++) {
    if (bits & (1 << (BIT.DIGIT_BASE + n))) {
      events.push(...useHotspot(w, HOTSPOTS[n].id));
    }
  }
  return events;
}
