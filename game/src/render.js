// Marlowe & the Midnight Library — every pixel drawn on canvas 2D.
// No images, no network, no library. The room is the same on every screen;
// only the overlays (title / win) and the dialogue change.

import {
  BEGIN_LINE, CONTROLS_LINE, HOTSPOTS, INVENTORY, ITEMS, LINES, PALETTE,
  SUBTITLE, TAGLINE, TITLE, VIEW_H, VIEW_W, slotRect,
} from './config.js';
import { clueCount, fmtTime, objective } from './world.js';
import { makeRng } from './random.js';

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Trebuchet MS', Verdana, sans-serif";

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

export function render(ctx, w) {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawRoom(ctx, w);
  drawHotspots(ctx, w);
  if (w.screen !== 'title') {
    drawHUD(ctx, w);
    drawInventory(ctx, w);
    drawDialog(ctx, w);
  }
  if (w.screen === 'title') drawTitle(ctx, w);
  if (w.screen === 'win') drawWin(ctx, w);
  ctx.restore();
}

// ---------------------------------------------------------------- room ----

function drawRoom(ctx, w) {
  const t = w.time;
  // Wall + wainscot + plank floor.
  const wall = ctx.createLinearGradient(0, 0, 0, 575);
  wall.addColorStop(0, PALETTE.wallTop);
  wall.addColorStop(1, PALETTE.wallBottom);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW_W, 575);
  ctx.fillStyle = PALETTE.wainscot;
  ctx.fillRect(0, 540, VIEW_W, 36);
  ctx.fillStyle = '#312412';
  ctx.fillRect(0, 540, VIEW_W, 4);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.floorA : PALETTE.floorB;
    ctx.fillRect(0, 576 + i * 18, VIEW_W, 18);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, 576 + i * 18, VIEW_W, 2);
  }
  // Floorboard seams.
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 10; i++) {
    const x = ((i * 137) % 1280) + 40;
    ctx.beginPath();
    ctx.moveTo(x, 576);
    ctx.lineTo(x - 30, 720);
    ctx.stroke();
  }

  drawCarpet(ctx);
  drawShelves(ctx, w);
  drawWindow(ctx, w);
  drawPortrait(ctx, w);
  drawFireplace(ctx, w, t);
  drawDesk(ctx, w);
  drawCabinet(ctx, w, t);
  drawTornPage(ctx, w);
  drawCat(ctx, w, t);
  drawMarlowe(ctx, w, t);
  drawDust(ctx, w);
  drawVignette(ctx);
}

function drawShelves(ctx, w) {
  const shelves = [
    { x: 30, width: 240 },
    { x: 950, width: 290 },
  ];
  w.decor.shelves.forEach((shelf, si) => {
    const s = shelves[si];
    const rowYs = [96, 186, 276, 366];
    ctx.fillStyle = PALETTE.shelfWood;
    ctx.fillRect(s.x, 50, s.width, 510);
    ctx.fillStyle = PALETTE.shelfWoodDark;
    ctx.fillRect(s.x, 50, 8, 510);
    ctx.fillRect(s.x + s.width - 8, 50, 8, 510);
    shelf.rows.forEach((books, ri) => {
      const baseY = rowYs[ri];
      let bx = s.x + 14;
      for (const book of books) {
        ctx.save();
        ctx.translate(bx + book.w / 2, baseY + 66);
        ctx.rotate(book.lean);
        ctx.fillStyle = book.color;
        ctx.fillRect(-book.w / 2, -book.h, book.w, book.h);
        ctx.fillStyle = 'rgba(242, 205, 126, 0.55)';
        ctx.fillRect(-book.w / 2, -book.h + 8, book.w, 2);
        ctx.fillRect(-book.w / 2, -book.h + book.h - 10, book.w, 2);
        ctx.restore();
        bx += book.w + 2;
      }
      ctx.fillStyle = PALETTE.shelfWoodDark;
      ctx.fillRect(s.x + 8, baseY + 66, s.width - 16, 7);
    });
    ctx.fillStyle = PALETTE.shelfWoodDark;
    ctx.fillRect(s.x, 552, s.width, 8);
  });
}

function windowPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(330, 312);
  ctx.lineTo(330, 158);
  ctx.arc(460, 158, 130, Math.PI, 0);
  ctx.lineTo(590, 312);
  ctx.closePath();
}

function drawWindow(ctx, w) {
  // Frame.
  ctx.fillStyle = '#1c130a';
  windowPath(ctx);
  ctx.fill();
  // Night sky.
  ctx.save();
  windowPath(ctx);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 60, 0, 312);
  sky.addColorStop(0, PALETTE.windowNightDeep);
  sky.addColorStop(1, PALETTE.windowNight);
  ctx.fillStyle = sky;
  ctx.fillRect(320, 50, 280, 270);
  // Stars, deterministic per seed.
  const starRng = makeRng(w.seed * 7 + 3);
  ctx.fillStyle = 'rgba(230, 235, 255, 0.9)';
  for (let i = 0; i < 34; i++) {
    const sx = 335 + starRng() * 250;
    const sy = 70 + starRng() * 170;
    const sr = 0.6 + starRng() * 1.1;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  // Moon + glow.
  const glow = ctx.createRadialGradient(542, 122, 4, 542, 122, 70);
  glow.addColorStop(0, 'rgba(242, 234, 208, 0.5)');
  glow.addColorStop(1, 'rgba(242, 234, 208, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(460, 40, 170, 170);
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(542, 122, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(190, 180, 150, 0.6)';
  ctx.beginPath();
  ctx.arc(534, 114, 5, 0, Math.PI * 2);
  ctx.arc(550, 130, 4, 0, Math.PI * 2);
  ctx.fill();
  // Slanted rain, looping from the top.
  ctx.strokeStyle = 'rgba(157, 184, 214, 0.55)';
  ctx.lineWidth = 1.4;
  for (const drop of w.decor.rain) {
    ctx.beginPath();
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - drop.len * 0.28, drop.y + drop.len);
    ctx.stroke();
  }
  ctx.restore();
  // Mullions + sill.
  ctx.strokeStyle = '#1c130a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(460, 40);
  ctx.lineTo(460, 312);
  ctx.moveTo(330, 190);
  ctx.lineTo(590, 190);
  ctx.moveTo(330, 256);
  ctx.lineTo(590, 256);
  ctx.stroke();
  ctx.fillStyle = '#241a10';
  ctx.fillRect(318, 312, 284, 12);
}

function drawPortrait(ctx, w) {
  // Gold frame.
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(650, 80, 240, 220);
  ctx.fillStyle = '#0f0c08';
  ctx.fillRect(660, 90, 220, 200);
  // Founder: dark gown, pale face, bun hair.
  const cx = 770;
  ctx.fillStyle = '#1a2a33';
  ctx.fillRect(668, 98, 204, 184);
  ctx.fillStyle = '#20262b';
  ctx.beginPath();
  ctx.moveTo(cx - 62, 282);
  ctx.quadraticCurveTo(cx - 58, 210, cx - 26, 196);
  ctx.lineTo(cx + 26, 196);
  ctx.quadraticCurveTo(cx + 58, 210, cx + 62, 282);
  ctx.closePath();
  ctx.fill();
  // Lace collar.
  ctx.fillStyle = '#d8cfb8';
  ctx.beginPath();
  ctx.moveTo(cx - 18, 200);
  ctx.lineTo(cx, 222);
  ctx.lineTo(cx + 18, 200);
  ctx.lineTo(cx + 10, 192);
  ctx.lineTo(cx - 10, 192);
  ctx.closePath();
  ctx.fill();
  // Head + bun.
  ctx.fillStyle = '#d9b596';
  ctx.beginPath();
  ctx.arc(cx, 158, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.arc(cx, 146, 31, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, 118, 12, 0, Math.PI * 2);
  ctx.fill();
  // Eyes that follow Marlowe: pupils drift toward him, clamped.
  const look = Math.max(-3, Math.min(3, (w.marlowe.x - cx) * 0.012));
  ctx.fillStyle = '#f2ead0';
  ctx.beginPath();
  ctx.ellipse(cx - 11, 158, 6, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 11, 158, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1210';
  ctx.beginPath();
  ctx.arc(cx - 11 + look, 158, 2.6, 0, Math.PI * 2);
  ctx.arc(cx + 11 + look, 158, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Mouth, quiet and knowing.
  ctx.strokeStyle = '#6b3a2e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 6, 176);
  ctx.quadraticCurveTo(cx, 178, cx + 6, 176);
  ctx.stroke();
  // Caption inside the frame.
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = `13px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText('E. WHITLOCK', cx, 292);
  ctx.textAlign = 'left';
}

function drawFireplace(ctx, w, t) {
  // Stone surround + mantel.
  ctx.fillStyle = PALETTE.fireplaceStone;
  ctx.fillRect(650, 420, 240, 240);
  ctx.fillStyle = PALETTE.fireplaceStoneDark;
  ctx.fillRect(700, 480, 140, 160);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(650, 460 + i * 50);
    ctx.lineTo(890, 460 + i * 50);
    ctx.stroke();
  }
  ctx.fillStyle = '#2e2113';
  ctx.fillRect(642, 404, 256, 18);
  // Mantel clock: five minutes to midnight.
  ctx.fillStyle = '#c8a24e';
  ctx.beginPath();
  ctx.arc(770, 386, 25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2ead0';
  ctx.beginPath();
  ctx.arc(770, 386, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2e2113';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(770, 386);
  ctx.lineTo(770 + Math.sin(((11 + 55 / 60) / 12) * Math.PI * 2) * 11, 386 - Math.cos(((11 + 55 / 60) / 12) * Math.PI * 2) * 11);
  ctx.moveTo(770, 386);
  ctx.lineTo(770 + Math.sin((55 / 60) * Math.PI * 2) * 16, 386 - Math.cos((55 / 60) * Math.PI * 2) * 16);
  ctx.stroke();
  // Candles on the mantel.
  for (const cx of [684, 856]) {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(cx - 4, 378, 8, 26);
    ctx.fillStyle = '#f2cd7e';
    ctx.beginPath();
    ctx.ellipse(cx, 372 + Math.sin(t * 7 + cx) * 1.2, 3, 6 + Math.sin(t * 11 + cx) * 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fire glow + three flickering tongues + a glowing log bed + rising embers.
  // (Revised after the first screenshots: the fire read as embers only, so
  // the flames are taller and brighter now, with lit logs under them.)
  const fireGlow = ctx.createRadialGradient(770, 580, 6, 770, 580, 130);
  fireGlow.addColorStop(0, 'rgba(242, 160, 60, 0.45)');
  fireGlow.addColorStop(1, 'rgba(242, 160, 60, 0)');
  ctx.fillStyle = fireGlow;
  ctx.fillRect(650, 460, 240, 180);
  // Log bed: two crossed logs with a hot upper edge.
  ctx.save();
  ctx.translate(770, 636);
  ctx.rotate(0.1);
  ctx.fillStyle = '#2e1c0c';
  roundRect(ctx, -52, -7, 104, 14, 7);
  ctx.fill();
  ctx.rotate(-0.2);
  ctx.fillStyle = '#241608';
  roundRect(ctx, -48, -7, 96, 14, 7);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(242, 140, 40, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(722, 630);
  ctx.lineTo(818, 630);
  ctx.stroke();
  const tongues = [
    { x: 740, h: 54, w: 19 },
    { x: 770, h: 74, w: 24 },
    { x: 800, h: 50, w: 17 },
  ];
  tongues.forEach((tongue, i) => {
    const flick = 0.82 + 0.18 * Math.sin(t * 9 + i * 2.1);
    const h = tongue.h * flick;
    const grad = ctx.createLinearGradient(0, 640, 0, 640 - h);
    grad.addColorStop(0, '#c85a17');
    grad.addColorStop(0.45, '#f08c1e');
    grad.addColorStop(0.8, '#f2c94b');
    grad.addColorStop(1, '#fbe98a');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(tongue.x - tongue.w / 2, 640);
    ctx.quadraticCurveTo(tongue.x - tongue.w, 640 - h * 0.6, tongue.x, 640 - h);
    ctx.quadraticCurveTo(tongue.x + tongue.w, 640 - h * 0.6, tongue.x + tongue.w / 2, 640);
    ctx.closePath();
    ctx.fill();
  });
  // Bright core at the base of the middle tongue.
  ctx.fillStyle = 'rgba(251, 233, 138, 0.85)';
  ctx.beginPath();
  ctx.ellipse(770, 628, 10, 8 + Math.sin(t * 8) * 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(242, 160, 60, 0.8)';
  for (const ember of w.decor.embers) {
    ctx.beginPath();
    ctx.arc(ember.x + Math.sin(t * 2 + ember.phase) * 4, ember.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDesk(ctx, w) {
  // Desktop, legs, drawer (pulled open once the key is taken).
  ctx.fillStyle = '#4a3018';
  ctx.fillRect(330, 480, 270, 16);
  ctx.fillStyle = '#3a2412';
  ctx.fillRect(344, 496, 12, 164);
  ctx.fillRect(574, 496, 12, 164);
  if (w.flags.drawerOpened) {
    ctx.fillStyle = '#241608';
    ctx.fillRect(384, 506, 132, 44);
    ctx.fillStyle = '#5a3a1c';
    ctx.fillRect(380, 546, 140, 34);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(450, 563, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#5a3a1c';
    ctx.fillRect(384, 506, 132, 44);
    ctx.strokeStyle = '#2e1c0c';
    ctx.lineWidth = 2;
    ctx.strokeRect(384, 506, 132, 44);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(450, 528, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stack of books + inkwell.
  ctx.fillStyle = '#5d2e2e';
  ctx.fillRect(352, 462, 64, 10);
  ctx.fillStyle = '#2e4a6b';
  ctx.fillRect(356, 452, 56, 10);
  ctx.fillStyle = '#5d6b2e';
  ctx.fillRect(360, 442, 48, 10);
  ctx.fillStyle = '#1a1210';
  ctx.fillRect(528, 464, 18, 16);
  ctx.fillStyle = '#2e2113';
  ctx.fillRect(532, 458, 10, 6);
  // Banker's lamp + its pool of light.
  const lampGlow = ctx.createRadialGradient(560, 440, 4, 560, 440, 130);
  lampGlow.addColorStop(0, 'rgba(120, 220, 130, 0.16)');
  lampGlow.addColorStop(1, 'rgba(120, 220, 130, 0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(420, 300, 280, 260);
  ctx.strokeStyle = '#8a6a2e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(560, 480);
  ctx.lineTo(560, 428);
  ctx.stroke();
  ctx.fillStyle = PALETTE.lampGreen;
  ctx.beginPath();
  ctx.moveTo(528, 430);
  ctx.lineTo(592, 430);
  ctx.lineTo(584, 412);
  ctx.lineTo(536, 412);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(242, 220, 140, 0.85)';
  ctx.fillRect(536, 430, 48, 3);
}

function drawCabinet(ctx, w, t) {
  ctx.fillStyle = PALETTE.cabinetWood;
  ctx.fillRect(980, 380, 260, 280);
  ctx.fillStyle = PALETTE.cabinetWoodDark;
  ctx.fillRect(980, 380, 260, 10);
  ctx.fillRect(980, 380, 10, 280);
  ctx.fillRect(1230, 380, 10, 280);
  if (!w.flags.cabinetUnlocked) {
    // Closed double doors + brass keyhole shaped like a tiny open book.
    ctx.strokeStyle = '#2e1c0c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(1110, 392);
    ctx.lineTo(1110, 648);
    ctx.stroke();
    ctx.strokeRect(996, 396, 100, 240);
    ctx.strokeRect(1124, 396, 100, 240);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(1110, 516, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(1107, 520, 6, 12);
    ctx.fillStyle = '#8a6a2e';
    ctx.font = `11px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText('EST. 1897', 1110, 668);
    ctx.textAlign = 'left';
    return;
  }
  // Open: doors swung wide, blue velvet inside, the Ledger glowing.
  ctx.fillStyle = '#120c06';
  ctx.fillRect(996, 396, 228, 240);
  ctx.fillStyle = PALETTE.velvet;
  ctx.fillRect(1010, 470, 200, 150);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(1010, 470, 200, 10);
  // Open doors, drawn as angled panels.
  ctx.fillStyle = PALETTE.cabinetWoodDark;
  ctx.beginPath();
  ctx.moveTo(996, 396);
  ctx.lineTo(952, 420);
  ctx.lineTo(952, 612);
  ctx.lineTo(996, 636);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1224, 396);
  ctx.lineTo(1268, 420);
  ctx.lineTo(1268, 612);
  ctx.lineTo(1224, 636);
  ctx.closePath();
  ctx.fill();
  if (!w.flags.ledgerTaken) {
    const pulse = 0.5 + 0.3 * Math.sin(t * 3);
    const glow = ctx.createRadialGradient(1110, 545, 4, 1110, 545, 90);
    glow.addColorStop(0, `rgba(242, 205, 126, ${pulse})`);
    glow.addColorStop(1, 'rgba(242, 205, 126, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(1020, 455, 180, 180);
    drawLedgerIcon(ctx, 1110, 545, 1);
  }
}

function drawLedgerIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#1c2a4a';
  ctx.fillRect(-34, -24, 68, 48);
  ctx.fillStyle = '#24365e';
  ctx.fillRect(-34, -24, 68, 48);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(-30, -20, 60, 40);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(-3, -20, 6, 40);
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c2a4a';
  ctx.font = `bold 11px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText('M', 0, 4);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawCarpet(ctx) {
  ctx.fillStyle = PALETTE.carpet;
  ellipse(ctx, 640, 640, 400, 52);
  ctx.fill();
  ctx.strokeStyle = PALETTE.carpetGold;
  ctx.lineWidth = 3;
  ellipse(ctx, 640, 640, 380, 46);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ellipse(ctx, 640, 640, 320, 36);
  ctx.stroke();
  // Small gold diamonds along the middle band.
  ctx.fillStyle = PALETTE.carpetGold;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const dx = 640 + Math.cos(a) * 350;
    const dy = 640 + Math.sin(a) * 41;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(a);
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }
}

function drawTornPage(ctx, w) {
  if (w.flags.pageTaken) return;
  ctx.save();
  ctx.translate(662, 646);
  ctx.rotate(-0.28);
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(-16, -22);
  ctx.lineTo(14, -24);
  ctx.lineTo(20, -10);
  ctx.lineTo(14, -2);
  ctx.lineTo(18, 10);
  ctx.lineTo(10, 22);
  ctx.lineTo(-14, 20);
  ctx.lineTo(-18, 6);
  ctx.lineTo(-12, -8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a4a2e';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-11, -14 + i * 8);
    ctx.lineTo(10, -15 + i * 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCat(ctx, w, t) {
  const breathe = Math.sin(t * 1.2) * 2;
  ctx.save();
  ctx.translate(928, 628);
  // Tail curled around the body.
  ctx.strokeStyle = '#0f0c08';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 4, 30, 0.3, Math.PI * 1.25);
  ctx.stroke();
  // Curled body.
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.ellipse(0, 0 + breathe * 0.4, 34, 20 + breathe, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head + ears.
  ctx.beginPath();
  ctx.arc(24, -12, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, -22);
  ctx.lineTo(17, -34);
  ctx.lineTo(23, -24);
  ctx.closePath();
  ctx.moveTo(28, -24);
  ctx.lineTo(33, -35);
  ctx.lineTo(36, -22);
  ctx.closePath();
  ctx.fill();
  // Amber eyes: wide until petted, then narrowed to slits.
  if (w.flags.catPetted) {
    ctx.strokeStyle = '#e8a83c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, -13);
    ctx.lineTo(26, -13);
    ctx.moveTo(28, -13);
    ctx.lineTo(36, -13);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#e8a83c';
    ctx.beginPath();
    ctx.arc(22, -13, 3, 0, Math.PI * 2);
    ctx.arc(32, -13, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMarlowe(ctx, w, t) {
  const m = w.marlowe;
  const bob = m.walking ? -Math.abs(Math.sin(m.phase)) * 3 : Math.sin(t * 1.4) * 0.8;
  const x = m.x;
  const y = m.y + bob;
  const f = m.facing;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ellipse(ctx, m.x, m.y + 4, 26, 6);
  ctx.fill();
  // Legs, stepping when walking.
  const swing = m.walking ? Math.sin(m.phase) * 7 : 0;
  ctx.strokeStyle = '#1f2a2a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 26);
  ctx.lineTo(x - 8 + swing, y - 2);
  ctx.moveTo(x + 6, y - 26);
  ctx.lineTo(x + 8 - swing, y - 2);
  ctx.stroke();
  // Shoes.
  ctx.fillStyle = '#241608';
  ellipse(ctx, x - 8 + swing, y - 2, 7, 3.5);
  ctx.fill();
  ellipse(ctx, x + 8 - swing, y - 2, 7, 3.5);
  ctx.fill();
  // Teal coat.
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 62);
  ctx.lineTo(x + 14, y - 62);
  ctx.lineTo(x + 20, y - 24);
  ctx.lineTo(x - 20, y - 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.tealDark;
  ctx.fillRect(x - 20, y - 30, 40, 6);
  // Scarf, tail fluttering behind the direction of travel.
  ctx.fillStyle = '#7a2e2e';
  ctx.fillRect(x - 13, y - 62, 26, 8);
  ctx.beginPath();
  ctx.moveTo(x - f * 10, y - 58);
  ctx.quadraticCurveTo(x - f * 24, y - 56 + Math.sin(t * 3) * 2, x - f * 28, y - 48);
  ctx.lineTo(x - f * 20, y - 46);
  ctx.closePath();
  ctx.fill();
  // Head, bun, face.
  ctx.fillStyle = '#d9b596';
  ctx.beginPath();
  ctx.arc(x, y - 74, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.arc(x, y - 80, 13.5, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - f * 3, y - 90, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1210';
  ctx.beginPath();
  ctx.arc(x - 5 + f * 2, y - 75, 1.8, 0, Math.PI * 2);
  ctx.arc(x + 5 + f * 2, y - 75, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b3a2e';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x + f * 2, y - 68, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Arm + lantern on the facing side.
  ctx.strokeStyle = PALETTE.tealDark;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + f * 12, y - 54);
  ctx.lineTo(x + f * 26, y - 40);
  ctx.stroke();
  const lg = ctx.createRadialGradient(x + f * 30, y - 34, 2, x + f * 30, y - 34, 46);
  lg.addColorStop(0, PALETTE.lanternGlow);
  lg.addColorStop(1, 'rgba(242, 205, 126, 0)');
  ctx.fillStyle = lg;
  ctx.fillRect(x + f * 30 - 46, y - 80, 92, 92);
  ctx.fillStyle = '#2e2113';
  ctx.fillRect(x + f * 24, y - 42, 12, 16);
  ctx.fillStyle = '#f2cd7e';
  ctx.fillRect(x + f * 26, y - 40, 8, 12);
  ctx.fillStyle = '#8a6a2e';
  ctx.fillRect(x + f * 23, y - 45, 14, 3);
}

function drawDust(ctx, w) {
  ctx.fillStyle = 'rgba(242, 220, 160, 0.35)';
  for (const mote of w.decor.dust) {
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVignette(ctx) {
  const v = ctx.createRadialGradient(640, 360, 280, 640, 360, 780);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// ------------------------------------------------------------- hotspots ----

function drawHotspots(ctx, w) {
  if (w.screen !== 'play') return;
  const t = w.time;
  HOTSPOTS.forEach((h, i) => {
    const isHover = w.hover === i;
    const isFocus = w.focus === i;
    const pulse = 0.45 + 0.3 * Math.sin(t * 2.5 + i * 0.9);
    ctx.save();
    ctx.strokeStyle = isHover || isFocus ? PALETTE.goldBright : PALETTE.gold;
    ctx.globalAlpha = isHover || isFocus ? 0.95 : pulse;
    ctx.lineWidth = isHover || isFocus ? 4 : 2.5;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = (isHover || isFocus ? 0.5 : pulse * 0.5);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    if (w.showLabels || isHover || isFocus) drawHotspotLabel(ctx, h);
  });
}

function drawHotspotLabel(ctx, h) {
  ctx.font = `600 14px ${SANS}`;
  const text = h.label;
  const tw = ctx.measureText(text).width;
  const pad = 8;
  let lx = h.x - tw / 2 - pad;
  lx = Math.max(8, Math.min(VIEW_W - tw - pad * 2 - 8, lx));
  const ly = Math.max(48, h.y - h.r - 34);
  ctx.fillStyle = 'rgba(12, 8, 4, 0.85)';
  roundRect(ctx, lx, ly, tw + pad * 2, 24, 5);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.goldBright;
  ctx.fillText(text, lx + pad, ly + 17);
}

// ------------------------------------------------------------------ HUD ----

function drawHUD(ctx, w) {
  ctx.fillStyle = 'rgba(12, 8, 4, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, 44);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, 44, VIEW_W, 2);
  ctx.font = `600 15px ${SERIF}`;
  ctx.fillStyle = PALETTE.goldBright;
  ctx.fillText(TITLE, 16, 28);
  // Objective, centred, ellipsised if it ever runs long.
  ctx.font = `15px ${SANS}`;
  ctx.fillStyle = '#e8dcc0';
  ctx.textAlign = 'center';
  let obj = objective(w);
  while (ctx.measureText(obj).width > 520 && obj.length > 4) {
    obj = `${obj.slice(0, -4)}…`;
  }
  ctx.fillText(obj, 640, 28);
  ctx.textAlign = 'left';
  const right = `CLUES ${clueCount(w)}/3  ·  ${fmtTime(w.playTime)}  ·  ${w.clicks} clicks  ·  SOUND ${w.muted ? 'OFF' : 'ON'}`;
  ctx.font = `600 14px ${SANS}`;
  ctx.fillStyle = '#e8dcc0';
  const rw = ctx.measureText(right).width;
  ctx.fillText(right, VIEW_W - rw - 16, 28);
}

function drawInventory(ctx, w) {
  ctx.font = `600 12px ${SANS}`;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(INVENTORY.label, INVENTORY.x, INVENTORY.y - 8);
  ITEMS.forEach((item) => {
    const r = slotRect(item.slot);
    const held = w.inventory[item.slot];
    const isSelected = w.selected === item.id;
    ctx.fillStyle = held ? 'rgba(40, 28, 14, 0.92)' : 'rgba(12, 8, 4, 0.6)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    ctx.strokeStyle = isSelected ? PALETTE.goldBright : held ? PALETTE.gold : 'rgba(138, 106, 46, 0.5)';
    ctx.lineWidth = isSelected ? 3 : 1.5;
    ctx.stroke();
    if (!held) return;
    if (item.id === 'key') drawKeyIcon(ctx, r.x + r.w / 2, r.y + r.h / 2);
    if (item.id === 'page') drawPageIcon(ctx, r.x + r.w / 2, r.y + r.h / 2);
    if (item.id === 'ledger') drawLedgerIcon(ctx, r.x + r.w / 2, r.y + r.h / 2, 0.62);
  });
  if (w.selected) {
    ctx.font = `13px ${SANS}`;
    ctx.fillStyle = PALETTE.goldBright;
    ctx.fillText('Click where it belongs.', INVENTORY.x, INVENTORY.y + INVENTORY.slot + 18);
  }
}

function drawKeyIcon(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.strokeStyle = PALETTE.goldBright;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(-8, 0, 7, 0, Math.PI * 2);
  ctx.moveTo(-1, 0);
  ctx.lineTo(16, 0);
  ctx.moveTo(11, 0);
  ctx.lineTo(11, 7);
  ctx.moveTo(16, 0);
  ctx.lineTo(16, 7);
  ctx.stroke();
  ctx.restore();
}

function drawPageIcon(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.2);
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(-11, -15, 22, 30);
  ctx.strokeStyle = '#5a4a2e';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-7, -8 + i * 8);
    ctx.lineTo(7, -8 + i * 8);
    ctx.stroke();
  }
  ctx.restore();
}

// -------------------------------------------------------------- dialogue ----

function drawDialog(ctx, w) {
  if (!w.dialog || w.screen !== 'play') return;
  ctx.font = `16px ${SANS}`;
  const lines = wrapText(ctx, w.dialog.text, 860);
  const boxH = 34 + lines.length * 21;
  const boxY = 712 - boxH;
  ctx.fillStyle = 'rgba(20, 14, 6, 0.55)';
  roundRect(ctx, 36, boxY - 4, 928, boxH + 8, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.parchment;
  roundRect(ctx, 40, boxY, 920, boxH, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.parchmentEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = `bold 15px ${SERIF}`;
  ctx.fillStyle = PALETTE.speakerRed;
  ctx.fillText(w.dialog.speaker, 60, boxY + 22);
  ctx.font = `16px ${SANS}`;
  ctx.fillStyle = PALETTE.ink;
  lines.forEach((line, i) => ctx.fillText(line, 60, boxY + 22 + (i + 1) * 21));
}

// ----------------------------------------------------------------- title ----

function drawTitle(ctx, w) {
  ctx.fillStyle = 'rgba(8, 6, 3, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Dark panel behind the title block, so shelf edges never cut the text.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  roundRect(ctx, 210, 130, 860, 380, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = `bold 58px ${SERIF}`;
  ctx.fillText('Marlowe & the', 640, 230);
  ctx.fillText('Midnight Library', 640, 296);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = `italic 26px ${SERIF}`;
  ctx.fillText(SUBTITLE, 640, 344);
  ctx.font = `19px ${SANS}`;
  ctx.fillStyle = '#c8b898';
  ctx.fillText(TAGLINE, 640, 384);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  roundRect(ctx, 290, 404, 700, 34, 6);
  ctx.fill();
  ctx.fillStyle = '#d8c9a0';
  ctx.font = `14px ${SANS}`;
  ctx.fillText(CONTROLS_LINE, 640, 426);
  const pulse = 0.6 + 0.4 * Math.sin(w.time * 2.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = `600 21px ${SANS}`;
  ctx.fillText(BEGIN_LINE, 640, 478);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

// ------------------------------------------------------------------- win ----

function drawWin(ctx, w) {
  ctx.fillStyle = 'rgba(8, 6, 3, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const glow = ctx.createRadialGradient(640, 300, 10, 640, 300, 320);
  glow.addColorStop(0, 'rgba(242, 205, 126, 0.22)');
  glow.addColorStop(1, 'rgba(242, 205, 126, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = `bold 56px ${SERIF}`;
  ctx.fillText('CASE CLOSED', 640, 150);
  drawLedgerIcon(ctx, 640, 268, 1.9);
  // Dark panel behind the verdict, so shelf edges never cut the text.
  ctx.font = `19px ${SANS}`;
  const winLines = wrapText(ctx, LINES.win.text, 640);
  const panelH = 40 + winLines.length * 26 + 34 + 30;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, 290, 380, 700, panelH, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#e8dcc0';
  winLines.forEach((line, i) => ctx.fillText(line, 640, 414 + i * 26));
  const stats = `Solved in ${fmtTime(w.playTime)} · ${w.clicks} clicks · 3 of 3 clues found`;
  ctx.font = `600 18px ${SANS}`;
  ctx.fillStyle = PALETTE.goldBright;
  ctx.fillText(stats, 640, 414 + winLines.length * 26 + 30);
  const pulse = 0.6 + 0.4 * Math.sin(w.time * 2.2);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#e8dcc0';
  ctx.font = `16px ${SANS}`;
  ctx.fillText('Press R to play again', 640, 414 + winLines.length * 26 + 62);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}
