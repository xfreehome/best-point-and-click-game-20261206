// Marlowe & the Midnight Library — headless logic tests (no browser).
// Run: node test/test.mjs   (exit 0 only when every test passes)

import {
  BIT, CONTROL_MASK, DIGIT_MASK, digitBitToHotspot, keyEventToBits,
} from '../game/src/input.js';
import { HOTSPOTS, ITEMS, LINES } from '../game/src/config.js';
import { stageShot } from '../game/src/shots.js';
import {
  applyBits, clickAt, clueCount, createWorld, fmtTime, hotspotAt, objective,
  resetWorld, selectSlot, slotAt, step, useHotspot,
} from '../game/src/world.js';

let passed = 0;
let failed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  PASS ${name}`);
  } catch (err) {
    failed += 1;
    failures.push(name);
    console.log(`  FAIL ${name}: ${err.message}`);
  }
}

function eq(actual, expected, what) {
  if (actual !== expected) {
    throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function ok(value, what) {
  if (!value) throw new Error(`${what}: expected truthy, got ${JSON.stringify(value)}`);
}

function near(actual, expected, tolerance, what) {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(`${what}: expected ${expected} ± ${tolerance}, got ${actual}`);
  }
}

// A fresh play world: title clicked, intro showing.
function playWorld(seed = 1) {
  const w = createWorld(seed);
  clickAt(w, 640, 360);
  return w;
}

console.log('Marlowe & the Midnight Library — logic tests');

// ---- fresh world defaults ----------------------------------------------

test('fresh world: title screen, empty inventory, no clues', () => {
  const w = createWorld(1);
  eq(w.screen, 'title', 'screen');
  eq(w.inventory.join(','), ',,', 'inventory');
  eq(clueCount(w), 0, 'clues');
  eq(objective(w), 'Find the Midnight Ledger before midnight.', 'objective');
  eq(w.clicks, 0, 'clicks');
  eq(w.playTime, 0, 'playTime');
  eq(w.selected, null, 'selected');
  eq(w.marlowe.x, 400, 'Marlowe start x');
});

test('title click starts play and speaks the intro', () => {
  const w = createWorld(1);
  const events = clickAt(w, 640, 360);
  eq(w.screen, 'play', 'screen after title click');
  eq(events[0], 'begin', 'begin event');
  eq(w.dialog.text, LINES.intro.text, 'intro dialogue');
  eq(w.dialog.speaker, 'Marlowe', 'intro speaker');
});

test('click on the win screen does nothing', () => {
  const w = playWorld();
  w.screen = 'win';
  const before = w.clicks;
  eq(clickAt(w, 640, 360).length, 0, 'win click events');
  eq(w.clicks, before, 'win click does not count');
});

// ---- the drawer: the Brass Key, once only -------------------------------

test('drawer gives the Brass Key once, then is empty', () => {
  const w = playWorld();
  const events = useHotspot(w, 'drawer');
  eq(events[0], 'pickup', 'drawer event');
  eq(w.inventory[0], 'key', 'key in slot 0');
  eq(w.flags.keyTaken, true, 'keyTaken');
  eq(clueCount(w), 1, 'clues after key');
  eq(w.dialog.text, LINES.drawerFirst.text, 'drawer first line');
  useHotspot(w, 'drawer');
  eq(w.inventory.filter(Boolean).length, 1, 'no second key');
  eq(w.dialog.text, LINES.drawerAgain.text, 'drawer again line');
  eq(w.flags.drawerOpened, true, 'drawer stays open');
});

// ---- the torn page: clue + objective ------------------------------------

test('torn page gives the clue and moves the objective', () => {
  const w = playWorld();
  useHotspot(w, 'page');
  eq(w.inventory[1], 'page', 'page in slot 1');
  eq(clueCount(w), 1, 'clues after page');
  eq(w.dialog.text, LINES.pageFirst.text, 'page first line');
  eq(objective(w), 'The painted eyes watch something. Look at the portrait.', 'objective after page');
  useHotspot(w, 'page');
  eq(w.dialog.text, LINES.pageAgain.text, 'page again line');
  eq(w.inventory.filter(Boolean).length, 1, 'no second page');
});

// ---- the portrait: blind vs clue ----------------------------------------

test('portrait without the page is blind', () => {
  const w = playWorld();
  useHotspot(w, 'portrait');
  eq(w.dialog.text, LINES.portraitBlind.text, 'blind line');
  eq(w.flags.portraitRead, false, 'not read');
  eq(clueCount(w), 0, 'no clue yet');
});

test('portrait with the page gives the cabinet clue, once', () => {
  const w = playWorld();
  useHotspot(w, 'page');
  useHotspot(w, 'portrait');
  eq(w.dialog.text, LINES.portraitClue.text, 'clue line');
  eq(w.flags.portraitRead, true, 'read');
  eq(clueCount(w), 2, 'clues after portrait');
  eq(objective(w), 'The painted eyes watch the cabinet.', 'objective after portrait');
  useHotspot(w, 'portrait');
  eq(w.dialog.text, LINES.portraitDone.text, 'done line');
});

// ---- the cabinet: locked vs unlocked ------------------------------------

test('cabinet stays locked without the key selected', () => {
  const w = playWorld();
  useHotspot(w, 'cabinet');
  eq(w.dialog.text, LINES.cabinetLocked.text, 'locked line');
  eq(w.flags.cabinetUnlocked, false, 'still locked');
  useHotspot(w, 'drawer');
  useHotspot(w, 'cabinet');
  eq(w.dialog.text, LINES.cabinetLocked.text, 'locked even holding the key');
  eq(w.flags.cabinetUnlocked, false, 'still locked without selecting');
});

test('cabinet opens with the selected key, and the key is deselected', () => {
  const w = playWorld();
  useHotspot(w, 'drawer');
  selectSlot(w, 0);
  eq(w.selected, 'key', 'key selected');
  const events = useHotspot(w, 'cabinet');
  eq(events[0], 'unlock', 'unlock event');
  eq(w.flags.cabinetUnlocked, true, 'unlocked');
  eq(w.selected, null, 'key deselected after use');
  eq(w.dialog.text, LINES.cabinetUnlocked.text, 'unlocked line');
  eq(objective(w), 'Take the Midnight Ledger.', 'objective after unlock');
});

// ---- full playthrough -> win, including the win timer -------------------

function fullPlaythrough() {
  const w = playWorld();
  useHotspot(w, 'drawer');
  useHotspot(w, 'page');
  useHotspot(w, 'portrait');
  selectSlot(w, 0);
  useHotspot(w, 'cabinet');
  useHotspot(w, 'cabinet');
  return w;
}

test('full playthrough: Ledger taken, win timer lands CASE CLOSED', () => {
  const w = fullPlaythrough();
  eq(w.inventory.join(','), 'key,page,ledger', 'all three items');
  eq(clueCount(w), 3, '3 of 3 clues');
  eq(w.flags.ledgerTaken, true, 'ledger taken');
  eq(w.screen, 'play', 'still play during the win delay');
  ok(w.winTimer !== null && w.winTimer > 0 && w.winTimer <= 1.4, 'win timer running');
  step(w, 1.0);
  eq(w.screen, 'play', 'not won yet at 1.0 s');
  step(w, 0.5);
  eq(w.screen, 'win', 'win screen after ~1.4 s');
  eq(objective(w), 'Case closed.', 'win objective');
});

test('win screen numbers: play time and clicks are tracked', () => {
  const w = fullPlaythrough();
  step(w, 1.5);
  eq(w.screen, 'win', 'won');
  ok(w.playTime > 0, 'playTime tracked');
  ok(w.clicks === 0, 'hotspot calls do not count as clicks; clicks come from clickAt');
  eq(fmtTime(192), '03:12', 'fmtTime 03:12');
  eq(fmtTime(65), '01:05', 'fmtTime 01:05');
  eq(fmtTime(9), '00:09', 'fmtTime 00:09');
});

test('cabinet after the Ledger is taken is empty velvet', () => {
  const w = fullPlaythrough();
  // The win timer is running; hold it: the cabinet is open but empty now.
  w.winTimer = null;
  useHotspot(w, 'cabinet');
  eq(w.dialog.text, LINES.cabinetEmpty.text, 'empty velvet line');
});

// ---- cat, fireplace, window: dialogue only, no state change -------------

test('cat: first pet then purr, no inventory change', () => {
  const w = playWorld();
  const events = useHotspot(w, 'cat');
  eq(events[0], 'purr', 'purr event');
  eq(w.dialog.text, LINES.catFirst.text, 'first cat line');
  eq(w.dialog.speaker, 'Mischief', 'cat speaks');
  eq(w.flags.catPetted, true, 'petted');
  eq(w.inventory.filter(Boolean).length, 0, 'no items from the cat');
  useHotspot(w, 'cat');
  eq(w.dialog.text, LINES.catAgain.text, 'second cat line');
});

test('fireplace and window speak and change nothing', () => {
  const w = playWorld();
  useHotspot(w, 'fireplace');
  eq(w.dialog.text, LINES.fireplace.text, 'fireplace line');
  useHotspot(w, 'window');
  eq(w.dialog.text, LINES.window.text, 'window line');
  eq(clueCount(w), 0, 'no clues');
  eq(w.inventory.filter(Boolean).length, 0, 'no items');
  eq(w.flags.cabinetUnlocked, false, 'cabinet untouched');
});

// ---- wrong item use is refused ------------------------------------------

test('key used on the wrong hotspot is refused, key stays selected', () => {
  const w = playWorld();
  useHotspot(w, 'drawer');
  selectSlot(w, 0);
  const events = useHotspot(w, 'window');
  eq(events[0], 'deny', 'deny event');
  eq(w.dialog.text, LINES.wrongKey.text, 'wrong key line');
  eq(w.selected, 'key', 'key still selected');
  eq(w.inventory[0], 'key', 'key not lost');
  eq(w.flags.cabinetUnlocked, false, 'nothing unlocked');
});

test('key used on the cat is refused too', () => {
  const w = playWorld();
  useHotspot(w, 'drawer');
  selectSlot(w, 0);
  useHotspot(w, 'cat');
  eq(w.dialog.text, LINES.wrongKey.text, 'wrong key line on cat');
  eq(w.flags.catPetted, false, 'cat not petted by a refused key');
});

// ---- page on the portrait: the alternate path ----------------------------

test('page offered to the portrait reads the clue (alternate path)', () => {
  const w = playWorld();
  useHotspot(w, 'drawer');
  useHotspot(w, 'page');
  selectSlot(w, 1);
  eq(w.selected, 'page', 'page selected');
  const events = useHotspot(w, 'portrait');
  eq(events[0], 'rustle', 'rustle event');
  eq(w.flags.portraitRead, true, 'read via the page');
  eq(w.dialog.text, LINES.pageOnPortrait.text, 'page-on-portrait line');
  eq(clueCount(w), 3, 'key + page + portrait = 3 clues');
});

// ---- inventory: select, examine, deselect, empty slot -------------------

test('inventory: select examines, click again deselects, empty slot is inert', () => {
  const w = playWorld();
  eq(selectSlot(w, 0).length, 0, 'empty slot does nothing');
  useHotspot(w, 'drawer');
  selectSlot(w, 0);
  eq(w.selected, 'key', 'selected');
  eq(w.dialog.text, LINES.examineKey.text, 'examine key line');
  selectSlot(w, 0);
  eq(w.selected, null, 'deselected on second click');
  useHotspot(w, 'page');
  selectSlot(w, 1);
  eq(w.dialog.text, LINES.examinePage.text, 'examine page line');
});

test('examine the Ledger quotes the whole library', () => {
  const w = fullPlaythrough();
  w.screen = 'play';
  w.winTimer = null;
  selectSlot(w, 2);
  eq(w.dialog.text, LINES.examineLedger.text, 'examine ledger line');
});

test('item catalogue matches the three inventory slots', () => {
  eq(ITEMS.length, 3, 'three items');
  ITEMS.forEach((item, i) => eq(item.slot, i, `${item.id} slot`));
  eq(ITEMS.map((i) => i.id).join(','), 'key,page,ledger', 'catalogue order');
  eq(slotAt(1020, 674), 0, 'slot 0 hit area');
  eq(slotAt(1092, 674), 1, 'slot 1 hit area');
  eq(slotAt(1164, 674), 2, 'slot 2 hit area');
  eq(slotAt(640, 360), -1, 'middle of the room is no slot');
});

// ---- seed determinism ----------------------------------------------------

test('same seed builds the same room', () => {
  const a = createWorld(1);
  const b = createWorld(1);
  eq(JSON.stringify(a.decor), JSON.stringify(b.decor), 'decor identical');
  const c = createWorld(2);
  ok(JSON.stringify(c.decor) !== JSON.stringify(a.decor), 'another seed differs');
});

test('same seed steps the same way', () => {
  const a = playWorld(1);
  const b = playWorld(1);
  clickAt(a, 900, 620);
  clickAt(b, 900, 620);
  for (let i = 0; i < 120; i++) {
    step(a);
    step(b);
  }
  near(a.marlowe.x, b.marlowe.x, 0.001, 'Marlowe x');
  near(a.marlowe.y, b.marlowe.y, 0.001, 'Marlowe y');
  eq(JSON.stringify(a.decor.rain), JSON.stringify(b.decor.rain), 'rain identical');
});

// ---- Marlowe walks toward the click --------------------------------------

test('Marlowe walks toward a floor click and stops there', () => {
  const w = playWorld();
  clickAt(w, 700, 600);
  eq(w.marlowe.walking, true, 'walking');
  eq(w.marlowe.facing, 1, 'facing right');
  const x0 = w.marlowe.x;
  step(w, 1);
  ok(w.marlowe.x > x0, 'moved right');
  for (let i = 0; i < 600 && w.marlowe.walking; i++) step(w);
  eq(w.marlowe.walking, false, 'arrived');
  near(w.marlowe.x, 700, 2, 'arrived x');
  near(w.marlowe.y, 600, 2, 'arrived y');
});

test('Marlowe faces left when walking left', () => {
  const w = playWorld();
  w.marlowe.x = 900;
  clickAt(w, 200, 620);
  eq(w.marlowe.facing, -1, 'facing left');
});

test('floor click walks without dialogue', () => {
  const w = playWorld();
  w.dialog = null;
  clickAt(w, 700, 600);
  eq(w.dialog, null, 'no dialogue from a floor click');
  eq(w.clicks, 1, 'floor click counts');
});

// ---- dialogue expiry ------------------------------------------------------

test('dialogue expires after about five seconds', () => {
  const w = playWorld();
  useHotspot(w, 'drawer');
  ok(w.dialog !== null, 'dialogue showing');
  step(w, 4.9);
  ok(w.dialog !== null, 'still showing at 4.9 s');
  step(w, 0.2);
  eq(w.dialog, null, 'gone after 5 s');
});

// ---- keyboard: bits, Tab, digits ------------------------------------------

test('digit bits live on 7-13, clean of the control bits 0-6', () => {
  for (let n = 1; n <= 7; n++) {
    const bits = keyEventToBits(`Digit${n}`);
    eq(bits & CONTROL_MASK, 0, `Digit${n} touches no control bit`);
    ok(bits & DIGIT_MASK, `Digit${n} is in the digit range`);
    eq(digitBitToHotspot(bits), n - 1, `Digit${n} names hotspot ${n - 1}`);
  }
  eq(keyEventToBits('Tab'), BIT.TAB_NEXT, 'Tab is TAB_NEXT');
  eq(keyEventToBits('Tab', true), BIT.TAB_PREV, 'Shift+Tab is TAB_PREV');
  eq(keyEventToBits('KeyR'), BIT.RESTART, 'R is RESTART');
  eq(keyEventToBits('Digit1') & BIT.RESTART, 0, 'Digit1 is not RESTART');
});

test('Tab only cycles: no hotspot is used, no restart, labels show', () => {
  const w = playWorld();
  const before = JSON.stringify(w.flags);
  applyBits(w, keyEventToBits('Tab'));
  eq(w.focus, 0, 'focus on hotspot 0');
  eq(w.hover, 0, 'hover follows focus');
  eq(w.showLabels, true, 'labels shown');
  eq(JSON.stringify(w.flags), before, 'no flag changed');
  eq(w.screen, 'play', 'still playing');
  applyBits(w, keyEventToBits('Tab'));
  eq(w.focus, 1, 'focus advances');
  applyBits(w, keyEventToBits('Tab', true));
  eq(w.focus, 0, 'Shift+Tab goes back');
});

test('digit 1 uses the drawer without restarting', () => {
  const w = playWorld();
  applyBits(w, keyEventToBits('Digit1'));
  eq(w.flags.keyTaken, true, 'drawer used by Digit1');
  eq(w.screen, 'play', 'no restart');
  eq(w.inventory[0], 'key', 'key taken');
});

test('Enter uses the focused hotspot', () => {
  const w = playWorld();
  applyBits(w, keyEventToBits('Tab'));
  applyBits(w, keyEventToBits('Enter'));
  eq(w.flags.keyTaken, true, 'focused drawer used by Enter');
});

test('H toggles labels, M toggles mute, Esc cancels selection and dialogue', () => {
  const w = playWorld();
  applyBits(w, keyEventToBits('KeyH'));
  eq(w.showLabels, true, 'labels on');
  applyBits(w, keyEventToBits('KeyH'));
  eq(w.showLabels, false, 'labels off');
  applyBits(w, keyEventToBits('KeyM'));
  eq(w.muted, true, 'muted');
  applyBits(w, keyEventToBits('KeyM'));
  eq(w.muted, false, 'unmuted');
  useHotspot(w, 'drawer');
  selectSlot(w, 0);
  eq(w.selected, 'key', 'selected before Esc');
  applyBits(w, keyEventToBits('Escape'));
  eq(w.selected, null, 'deselected by Esc');
  eq(w.dialog, null, 'dialogue dismissed by Esc');
});

test('R restarts to a fresh title screen', () => {
  const w = playWorld();
  useHotspot(w, 'drawer');
  applyBits(w, keyEventToBits('KeyR'));
  eq(w.screen, 'title', 'back to title');
  eq(w.flags.keyTaken, false, 'flags reset');
  eq(w.inventory.filter(Boolean).length, 0, 'inventory reset');
  eq(w.clicks, 0, 'clicks reset');
});

test('hotspot hit areas match the config', () => {
  const w = playWorld();
  HOTSPOTS.forEach((h, i) => eq(hotspotAt(w, h.x, h.y), i, `${h.id} hit`));
  eq(hotspotAt(w, 640, 700), -1, 'empty floor is no hotspot');
});

// ---- staging: the four screenshot scenes play the real rules --------------

test('shot start: title over the room, idle six seconds, labels off', () => {
  const w = stageShot('start', 1);
  eq(w.screen, 'title', 'title screen');
  eq(w.showLabels, false, 'labels off');
  near(w.time, 6, 0.01, 'idle ~6 s');
});

test('shot play: key + page held, portrait clue showing, Marlowe at the portrait', () => {
  const w = stageShot('play', 1);
  eq(w.screen, 'play', 'playing');
  eq(w.inventory.join(','), 'key,page,', 'key + page in inventory');
  eq(w.dialog.text, LINES.portraitClue.text, 'clue dialogue showing');
  eq(w.showLabels, true, 'labels on');
  eq(w.hover, 3, 'hovering the cabinet');
  near(w.marlowe.x, 770, 2, 'Marlowe by the portrait');
  eq(clueCount(w), 3, '3 of 3 clues: key + page + portrait read');
});

test('shot clue: cabinet open, Ledger glowing, not yet taken', () => {
  const w = stageShot('clue', 1);
  eq(w.flags.cabinetUnlocked, true, 'cabinet open');
  eq(w.flags.ledgerTaken, false, 'Ledger still inside');
  eq(w.inventory.join(','), 'key,page,', 'no Ledger yet');
  near(w.marlowe.x, 1042, 2, 'Marlowe by the cabinet');
  eq(w.selected, null, 'key deselected after unlocking');
});

test('shot end: win screen, all three items, forced 03:12 and 14 clicks', () => {
  const w = stageShot('end', 1);
  eq(w.screen, 'win', 'win screen');
  eq(w.inventory.join(','), 'key,page,ledger', 'all three items');
  eq(fmtTime(w.playTime), '03:12', 'forced play time');
  eq(w.clicks, 14, 'forced clicks');
  eq(clueCount(w), 3, '3 of 3 clues');
});

test('resetWorld keeps the seed and the mute setting', () => {
  const w = playWorld();
  w.muted = true;
  useHotspot(w, 'drawer');
  resetWorld(w);
  eq(w.screen, 'title', 'title again');
  eq(w.muted, true, 'mute kept');
  eq(w.seed, 1, 'seed kept');
});

console.log(`\n${passed} passed, ${failed} failed${failures.length ? ` (${failures.join(', ')})` : ''}`);
process.exit(failed ? 1 : 0);
