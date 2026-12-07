// Marlowe & the Midnight Library — boot + fixed-step loop.
// The world is the single source of truth; this file only wires input, sound
// and the canvas to it. No fetch, no XHR, no WebSocket, no CDN anywhere.

import { STEP, VIEW_H, VIEW_W } from './config.js';
import { clientToGame, keyEventToBits } from './input.js';
import { SoundBank, playEvent } from './audio.js';
import { render } from './render.js';
import { SHOT_NAMES, stageShot } from './shots.js';
import {
  applyBits, clickAt, createWorld, hotspotAt, objective, step,
} from './world.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const sound = new SoundBank();
let world;
let shotStaged = false;

if (shotName && SHOT_NAMES.includes(shotName)) {
  world = stageShot(shotName, seed);
  shotStaged = true;
} else {
  world = createWorld(seed);
}

let lastStatus = '';
function updateStatus() {
  const parts = [`${world.screen}`];
  if (world.screen === 'play') {
    parts.push(world.dialog ? `${world.dialog.speaker}: ${world.dialog.text}` : 'Explore the library.');
  }
  const text = parts.join('. ');
  if (text !== lastStatus) {
    lastStatus = text;
    statusEl.textContent = text;
  }
}

function playEvents(events) {
  for (const event of events) playEvent(sound, event);
}

// -- input ---------------------------------------------------------------

canvas.addEventListener('pointerdown', (event) => {
  sound.ensure();
  const pos = clientToGame(event.clientX, event.clientY, canvas.getBoundingClientRect());
  const events = clickAt(world, pos.x, pos.y);
  playEvents(events);
  updateStatus();
});

canvas.addEventListener('pointermove', (event) => {
  if (world.screen !== 'play') return;
  const pos = clientToGame(event.clientX, event.clientY, canvas.getBoundingClientRect());
  world.hover = hotspotAt(world, pos.x, pos.y);
});

window.addEventListener('keydown', (event) => {
  if (event.code === 'Tab') event.preventDefault();
  if (event.code === 'Space') event.preventDefault();
  sound.ensure();
  const bits = keyEventToBits(event.code, event.shiftKey);
  if (!bits) return;
  const events = applyBits(world, bits);
  sound.setMuted(world.muted);
  playEvents(events);
  updateStatus();
});

// -- loop: fixed 1/60 s steps, render every frame ------------------------

let last = performance.now();
let acc = 0;
let frames = 0;
let prevScreen = world.screen;

function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    step(world, STEP);
    acc -= STEP;
  }
  // The win arpeggio plays once, on the play -> win transition.
  if (prevScreen === 'play' && world.screen === 'win') playEvent(sound, 'win');
  prevScreen = world.screen;
  render(ctx, world);
  updateStatus();
  frames += 1;
  if (shotStaged) {
    // Staging draws twice, then tells the screenshot driver it may shoot.
    if (frames >= 2 && !window.__shotReady) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

// A small read-only view of the world for the headless play-test driver.
window.__game = () => ({
  screen: world.screen,
  dialog: world.dialog ? { speaker: world.dialog.speaker, text: world.dialog.text } : null,
  objective: objective(world),
  clicks: world.clicks,
  playTime: world.playTime,
  inventory: [...world.inventory],
  selected: world.selected,
  flags: { ...world.flags },
  hover: world.hover,
  focus: world.focus,
  showLabels: world.showLabels,
  muted: world.muted,
  marlowe: { x: world.marlowe.x, y: world.marlowe.y, walking: world.marlowe.walking },
});

requestAnimationFrame(frame);
