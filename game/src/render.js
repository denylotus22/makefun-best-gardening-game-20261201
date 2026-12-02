// Thistledown Garden — drawing.
// One clear job: turn the state into pixels on the canvas — beds, crops at
// every stage, the watering can, the inventories, the season calendar and
// the overlays. It never changes the state, except for particle motion.

import {
  CROPS,
  CROP_ORDER,
  DAYS_PER_SEASON,
  GRID_COLS,
  GRID_ROWS,
  MAX_ENERGY,
  PALETTE,
  SEASONS,
  VIEW_H,
  VIEW_W,
  YEAR_DAYS,
  dayInSeason,
  seasonOf,
  starBonus,
} from './config.js';
import { growthStage, isMature, seasonIndex, totalHarvested } from './state.js';

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: VIEW_W, h: 58 },
  calendar: { x: 8, y: 62, w: VIEW_W - 16, h: 38 },
  left: { x: 8, y: 108, w: 188, h: 684 },
  garden: { x: 204, y: 108, w: 868, h: 592 },
  right: { x: 1080, y: 108, w: 192, h: 684 },
  bottom: { x: 204, y: 708, w: 868, h: 84 },
};

const GAP = 8;

export function plotRect(index) {
  const g = LAYOUT.garden;
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  const w = (g.w - GAP * (GRID_COLS - 1)) / GRID_COLS;
  const h = (g.h - GAP * (GRID_ROWS - 1)) / GRID_ROWS;
  return { x: g.x + col * (w + GAP), y: g.y + row * (h + GAP), w, h };
}

export function plotCenter(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function plotAtPoint(game, px, py) {
  const g = LAYOUT.garden;
  if (px < g.x || px > g.x + g.w || py < g.y || py > g.y + g.h) return -1;
  const w = (g.w - GAP * (GRID_COLS - 1)) / GRID_COLS;
  const h = (g.h - GAP * (GRID_ROWS - 1)) / GRID_ROWS;
  const col = Math.floor((px - g.x) / (w + GAP));
  const row = Math.floor((py - g.y) / (h + GAP));
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return -1;
  const r = plotRect(row * GRID_COLS + col);
  if (px > r.x + r.w || py > r.y + r.h) return -1;
  return row * GRID_COLS + col;
}

// --- small drawing helpers ------------------------------------------------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function serif(ctx, str, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size * 0.32, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-8, -3, -4, -9, 0, -4);
  ctx.bezierCurveTo(4, -9, 8, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#d64545' : '#d8cfc0';
  ctx.fill();
  ctx.strokeStyle = '#8c2f2f';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawWateringCan(ctx, x, y, s, color = '#4a90c2') {
  // A small watering can, drawn from shapes: body, spout, handle, drops.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  roundRect(ctx, -9, -6, 18, 13, 4);
  ctx.fill();
  ctx.strokeStyle = '#2f6a94';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(9, -2);
  ctx.lineTo(19, -9);
  ctx.lineTo(21, -6);
  ctx.lineTo(10, 3);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-9, 0, 5, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7ec8f2';
  ctx.beginPath();
  ctx.arc(23, -3, 1.6, 0, Math.PI * 2);
  ctx.arc(25, 2, 1.4, 0, Math.PI * 2);
  ctx.arc(21, 5, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSeedPacket(ctx, x, y, w, h, crop) {
  ctx.fillStyle = '#fdf6e3';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = crop.color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = crop.color;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 0.38, Math.min(w, h) * 0.24, 0, Math.PI * 2);
  ctx.fill();
  leaf(ctx, x + w / 2 - 4, y + h * 0.38 + 4, 9, -0.7, crop.leaf);
  leaf(ctx, x + w / 2 + 4, y + h * 0.38 + 4, 9, 0.7, crop.leaf);
  // The crop name is printed beside the packet; nothing is written inside it.
}

// --- crops -----------------------------------------------------------------

function drawCrop(ctx, plot, rect) {
  const crop = CROPS[plot.crop];
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 14;
  const stage = growthStage(plot);

  if (plot.withered) {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx - 8, base - 18, cx - 16, base - 12);
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx + 6, base - 16, cx + 14, base - 8);
    ctx.stroke();
    text(ctx, 'withered', cx, rect.y + 16, 11, '#8a6d3b', 'center');
    return;
  }

  if (stage === 0) {
    ctx.fillStyle = '#3d2c1a';
    for (const [dx, dy] of [[-8, 0], [0, -3], [8, 1]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base - 4 + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  const h = [0, 16, 30, 44, 54][stage];
  const sway = Math.sin(Date.now() / 900 + rect.x) * (stage >= 3 ? 1.5 : 0.5);
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = stage >= 3 ? 4 : 3;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + sway, base - h / 2, cx + sway * 1.4, base - h);
  ctx.stroke();

  if (stage === 1) {
    leaf(ctx, cx - 5, base - 10, 12, -0.6, crop.leaf);
    leaf(ctx, cx + 5, base - 10, 12, 0.6, crop.leaf);
  } else if (stage === 2) {
    leaf(ctx, cx - 7, base - 14, 16, -0.7, crop.leaf);
    leaf(ctx, cx + 7, base - 14, 16, 0.7, crop.leaf);
    leaf(ctx, cx - 5, base - 26, 13, -0.5, crop.leaf);
    leaf(ctx, cx + 5, base - 26, 13, 0.5, crop.leaf);
  } else if (stage === 3) {
    leaf(ctx, cx - 9, base - 18, 18, -0.7, crop.leaf);
    leaf(ctx, cx + 9, base - 18, 18, 0.7, crop.leaf);
    leaf(ctx, cx - 6, base - 34, 15, -0.5, crop.leaf);
    leaf(ctx, cx + 6, base - 34, 15, 0.5, crop.leaf);
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-6, -40], [5, -44], [0, -36]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base + dy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Mature: the fruit is the star, drawn per crop.
    leaf(ctx, cx - 11, base - 22, 20, -0.7, crop.leaf);
    leaf(ctx, cx + 11, base - 22, 20, 0.7, crop.leaf);
    leaf(ctx, cx - 8, base - 40, 17, -0.5, crop.leaf);
    leaf(ctx, cx + 8, base - 40, 17, 0.5, crop.leaf);
    ctx.fillStyle = crop.fruit;
    if (plot.crop === 'radish') {
      ctx.beginPath();
      ctx.ellipse(cx, base - 8, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b23a1d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 6, base - 14);
      ctx.lineTo(cx + 6, base - 2);
      ctx.stroke();
    } else if (plot.crop === 'sunberry') {
      for (const [dx, dy] of [[-10, -46], [2, -50], [10, -42], [-2, -38], [8, -52]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, base + dy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.arc(cx + 2, base - 50, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (plot.crop === 'moonmelon') {
      ctx.beginPath();
      ctx.ellipse(cx, base - 12, 17, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5b3fa8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, base - 12, 10, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Aurelia Gourd: a golden ribbed gourd.
      ctx.beginPath();
      ctx.ellipse(cx, base - 14, 13, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a86e00';
      ctx.lineWidth = 1.5;
      for (const off of [-5, 0, 5]) {
        ctx.beginPath();
        ctx.ellipse(cx + off, base - 14, 4, 15, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Ripe sparkle.
    const tw = 0.5 + 0.5 * Math.sin(Date.now() / 300 + rect.x);
    ctx.fillStyle = `rgba(255, 240, 170, ${0.35 + tw * 0.5})`;
    ctx.beginPath();
    ctx.arc(cx + 16, base - 52, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (plot.weed) {
    ctx.strokeStyle = '#4e7a2e';
    ctx.lineWidth = 2.5;
    for (const dx of [-16, -8, 14, 20]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, base);
      ctx.quadraticCurveTo(cx + dx - 3, base - 16, cx + dx - 8, base - 22);
      ctx.stroke();
    }
    text(ctx, 'WEEDS!', rect.x + 10, rect.y + 16, 11, '#4e7a2e', 'left', '800');
  }
}

// --- panels ----------------------------------------------------------------

function drawTopBar(ctx, game) {
  const b = LAYOUT.topBar;
  ctx.fillStyle = '#2f5233';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = '#24401f';
  ctx.fillRect(b.x, b.y + b.h - 4, b.w, 4);
  serif(ctx, 'Thistledown Garden', 16, 38, 26, '#fdf6e3');
  text(ctx, 'an original gardening game', 268, 38, 13, '#bcd8a8', 'left', '400');

  text(ctx, 'SCORE', 560, 24, 12, '#bcd8a8', 'center', '700');
  serif(ctx, String(game.score), 560, 50, 30, '#ffd23f', 'center');
  text(ctx, `🪙 ${game.coins} coins`, 700, 38, 17, '#fdf6e3', 'center');
  text(ctx, `Day ${Math.min(game.day, YEAR_DAYS)} / ${YEAR_DAYS}`, 840, 38, 17, '#fdf6e3', 'center');

  text(ctx, 'Lives', 1150, 24, 12, '#bcd8a8', 'right', '700');
  for (let i = 0; i < 3; i += 1) {
    drawHeart(ctx, 1170 + i * 26, 38, 20, i < game.hearts);
  }
}

function drawCalendar(ctx, game) {
  const c = LAYOUT.calendar;
  const shownDay = Math.min(game.day, YEAR_DAYS);
  const season = SEASONS[seasonOf(shownDay)];
  text(ctx, `${season.name} · Day ${dayInSeason(shownDay)} of ${DAYS_PER_SEASON}`, c.x, c.y + 13, 12, PALETTE.ink, 'left', '700');
  text(ctx, 'Season calendar', c.x, c.y + 30, 11, PALETTE.inkSoft, 'left', '400');
  const calX = c.x + 202;
  const cellW = (c.w - 202 - 158) / YEAR_DAYS;
  const cellH = 20;
  const y = c.y + 14;
  // Season names above each 7-day band.
  for (let s = 0; s < 4; s += 1) {
    const x = calX + s * DAYS_PER_SEASON * cellW;
    text(ctx, SEASONS[s].name, x + (DAYS_PER_SEASON * cellW) / 2, y - 2, 10, PALETTE.inkSoft, 'center', '700');
  }
  for (let d = 1; d <= YEAR_DAYS; d += 1) {
    const s = SEASONS[seasonOf(d)];
    const x = calX + (d - 1) * cellW;
    ctx.fillStyle = s.color;
    ctx.globalAlpha = d === shownDay ? 1 : 0.45;
    roundRect(ctx, x + 1, y, cellW - 2, cellH, 3);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (d === shownDay) {
      ctx.strokeStyle = '#e9a319';
      ctx.lineWidth = 2.5;
      roundRect(ctx, x, y - 1, cellW, cellH + 2, 4);
      ctx.stroke();
    }
  }
  text(ctx, `★ ${CROPS[season.star].name} pays ×2`, calX + YEAR_DAYS * cellW + 10, c.y + 28, 12, PALETTE.ink, 'left', '700');
}

function drawToolCard(ctx, game, label, key, y, toolId, drawIcon) {
  const p = LAYOUT.left;
  const selected = game.tool === toolId;
  const h = 44;
  ctx.fillStyle = selected ? '#ffe9a8' : '#fffdf6';
  roundRect(ctx, p.x + 8, y, p.w - 16, h, 8);
  ctx.fill();
  ctx.strokeStyle = selected ? '#e9a319' : PALETTE.panelEdge;
  ctx.lineWidth = selected ? 2.5 : 1.5;
  ctx.stroke();
  drawIcon(p.x + 28, y + h / 2);
  text(ctx, label, p.x + 58, y + 19, 14, PALETTE.ink, 'left', selected ? '800' : '600');
  text(ctx, key, p.x + p.w - 18, y + 19, 12, PALETTE.inkSoft, 'right', '700');
}

function drawLeftPanel(ctx, game) {
  const p = LAYOUT.left;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  text(ctx, 'TOOLS — in hand', p.x + 12, p.y + 22, 12, PALETTE.inkSoft, 'left', '800');
  let y = p.y + 30;
  drawToolCard(ctx, game, 'Watering Can', '5 / W', y, 'water', (x, cy) => drawWateringCan(ctx, x, cy, 1.1));
  y += 50;
  drawToolCard(ctx, game, 'Harvest', '6 / H', y, 'harvest', (x, cy) => {
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.arc(x, cy - 2, 7, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, x - 4, cy - 8, 10, -0.6, '#4c9a4c');
    leaf(ctx, x + 4, cy - 8, 10, 0.6, '#4c9a4c');
  });
  y += 50;
  drawToolCard(ctx, game, 'Shovel (clear)', 'X', y, 'shovel', (x, cy) => {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 6, cy + 8);
    ctx.lineTo(x + 6, cy - 8);
    ctx.stroke();
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.moveTo(x + 6, cy - 8);
    ctx.lineTo(x + 12, cy - 2);
    ctx.lineTo(x + 10, cy + 6);
    ctx.lineTo(x + 2, cy - 2);
    ctx.closePath();
    ctx.fill();
  });
  y += 50;
  drawToolCard(ctx, game, `Compost ×${game.compost}`, 'C', y, 'compost', (x, cy) => {
    ctx.fillStyle = '#7a5230';
    ctx.beginPath();
    ctx.arc(x, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a9713f';
    ctx.beginPath();
    ctx.arc(x - 3, cy - 2, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 3, cy + 1, 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  y += 62;
  text(ctx, 'SEED INVENTORY', p.x + 12, y, 12, PALETTE.inkSoft, 'left', '800');
  y += 10;
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const selected = game.tool === `seed:${id}`;
    const sy = y + i * 62;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fffdf6';
    roundRect(ctx, p.x + 8, sy, p.w - 16, 54, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e9a319' : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();
    drawSeedPacket(ctx, p.x + 16, sy + 7, 34, 40, crop);
    text(ctx, crop.name, p.x + 58, sy + 21, 13, PALETTE.ink, 'left', selected ? '800' : '600');
    text(ctx, `×${game.seeds[id]}  ·  ${crop.need / 2}d  ·  ${crop.sell}c`, p.x + 58, sy + 39, 11, PALETTE.inkSoft, 'left', '400');
    text(ctx, `${i + 1}`, p.x + p.w - 18, sy + 21, 12, PALETTE.inkSoft, 'right', '700');
  });

  const footY = p.y + p.h - 96;
  text(ctx, 'Buy seeds: B', p.x + 12, footY, 12, PALETTE.inkSoft, 'left', '600');
  text(ctx, 'End day: Space', p.x + 12, footY + 18, 12, PALETTE.inkSoft, 'left', '600');
  text(ctx, 'Mute: M · Again: R', p.x + 12, footY + 36, 12, PALETTE.inkSoft, 'left', '600');
  const toolName = game.tool === 'water' ? 'Watering Can'
    : game.tool === 'harvest' ? 'Harvest'
    : game.tool === 'shovel' ? 'Shovel'
    : game.tool === 'compost' ? 'Compost'
    : `${CROPS[game.selectedSeed].name} seeds`;
  text(ctx, `In hand: ${toolName}`, p.x + 12, footY + 62, 13, PALETTE.ink, 'left', '800');
}

function drawRightPanel(ctx, game) {
  const p = LAYOUT.right;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  text(ctx, 'HARVEST INVENTORY', p.x + 12, p.y + 22, 12, PALETTE.inkSoft, 'left', '800');
  let y = p.y + 34;
  CROP_ORDER.forEach((id) => {
    const crop = CROPS[id];
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(p.x + 22, y, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, p.x + 36, y + 4, 13, PALETTE.ink, 'left', '600');
    text(ctx, `×${game.harvest[id]}`, p.x + p.w - 14, y + 4, 14, PALETTE.ink, 'right', '800');
    y += 30;
  });
  text(ctx, `Total harvested: ${totalHarvested(game)}`, p.x + 12, y + 6, 12, PALETTE.inkSoft, 'left', '600');
  y += 34;
  text(ctx, `Coins earned: ${game.stats.earned}`, p.x + 12, y, 12, PALETTE.inkSoft, 'left', '600');
  y += 18;
  text(ctx, `Compost: ×${game.compost}`, p.x + 12, y, 12, PALETTE.inkSoft, 'left', '600');

  y += 40;
  const season = SEASONS[seasonIndex(game)];
  text(ctx, 'SEASON', p.x + 12, y, 12, PALETTE.inkSoft, 'left', '800');
  y += 22;
  ctx.fillStyle = season.color;
  roundRect(ctx, p.x + 12, y - 14, p.w - 24, 30, 8);
  ctx.fill();
  text(ctx, season.name, p.x + p.w / 2, y + 7, 15, PALETTE.ink, 'center', '800');
  y += 28;
  text(ctx, season.note, p.x + 12, y, 11, PALETTE.inkSoft, 'left', '400');
  y += 20;
  text(ctx, `★ Star: ${CROPS[season.star].name} ×2`, p.x + 12, y, 12, PALETTE.ink, 'left', '700');

  y += 44;
  text(ctx, `ENERGY  ${game.energy}/${MAX_ENERGY}`, p.x + 12, y, 12, PALETTE.inkSoft, 'left', '800');
  y += 10;
  ctx.fillStyle = '#e8dcc4';
  roundRect(ctx, p.x + 12, y, p.w - 24, 14, 7);
  ctx.fill();
  ctx.fillStyle = game.energy > 5 ? '#5da244' : '#c0392b';
  const frac = Math.min(1, Math.max(0, game.energy / MAX_ENERGY));
  if (frac > 0) {
    roundRect(ctx, p.x + 12, y, (p.w - 24) * frac, 14, 7);
    ctx.fill();
  }

  // End Day button.
  const btnY = p.y + p.h - 108;
  ctx.fillStyle = '#2f5233';
  roundRect(ctx, p.x + 12, btnY, p.w - 24, 44, 10);
  ctx.fill();
  text(ctx, '☀  End Day', p.x + p.w / 2, btnY + 28, 17, '#fdf6e3', 'center', '800');
  text(ctx, 'Best score', p.x + 12, btnY + 66, 12, PALETTE.inkSoft, 'left', '600');
  text(ctx, String(Math.max(game.best, game.score)), p.x + p.w - 14, btnY + 66, 13, PALETTE.ink, 'right', '800');
}

function drawGarden(ctx, game) {
  const g = LAYOUT.garden;
  ctx.fillStyle = PALETTE.grass;
  roundRect(ctx, g.x - 6, g.y - 6, g.w + 12, g.h + 12, 14);
  ctx.fill();
  ctx.fillStyle = PALETTE.grassDark;
  for (let i = 0; i < 26; i += 1) {
    const x = g.x + ((i * 97) % (g.w - 20));
    const y = g.y + ((i * 61) % (g.h - 20));
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  game.plots.forEach((plot, i) => {
    const r = plotRect(i);
    const wet = plot.moisture > 0;
    ctx.fillStyle = plot.withered ? '#7a5a38' : wet ? PALETTE.soilWet : PALETTE.soil;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.soilLine;
    ctx.lineWidth = 1;
    for (let f = 1; f <= 2; f += 1) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, r.y + (r.h / 3) * f);
      ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 3) * f);
      ctx.stroke();
    }
    // Moisture drops, top-left of the bed.
    for (let d = 0; d < 3; d += 1) {
      ctx.fillStyle = d < plot.moisture ? '#5aa9e6' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(r.x + 14 + d * 12, r.y + 13, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (plot.crop) drawCrop(ctx, plot, r);

    if (i === game.hover || i === game.cursor) {
      ctx.strokeStyle = i === game.hover ? 'rgba(255,210,63,0.95)' : 'rgba(255,255,255,0.8)';
      ctx.lineWidth = i === game.hover ? 3 : 2;
      ctx.setLineDash(i === game.hover ? [] : [6, 4]);
      roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (plot.crop && isMature(plot)) {
      text(ctx, 'RIPE!', r.x + r.w - 10, r.y + 20, 12, '#ffd23f', 'right', '800');
    }
  });
}

function drawBottomBar(ctx, game) {
  const b = LAYOUT.bottom;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const age = Date.now() - game.messageAt;
  ctx.globalAlpha = age > 9000 ? 0.55 : 1;
  text(ctx, game.message, b.x + 16, b.y + 30, 15, PALETTE.ink, 'left', '600');
  ctx.globalAlpha = 1;
  text(ctx, 'Click a bed to use the tool in hand · 1–4 seeds · 5 water · 6 harvest · X shovel · C compost · B buy seeds · Space end day', b.x + 16, b.y + 58, 12, PALETTE.inkSoft, 'left', '400');
}

function drawOverlay(ctx, title, lines, foot, accent = '#2f5233') {
  ctx.fillStyle = 'rgba(20, 30, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 640;
  const h = 120 + lines.length * 30 + 70;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#e9a319';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = accent;
  roundRect(ctx, x, y, w, 58, 16);
  ctx.fill();
  ctx.fillRect(x, y + 40, w, 18);
  serif(ctx, title, x + w / 2, y + 38, 28, '#fdf6e3', 'center');
  lines.forEach((line, i) => {
    text(ctx, line, x + w / 2, y + 92 + i * 30, 16, PALETTE.ink, 'center', line.startsWith('★') || line.startsWith('Final') ? '800' : '400');
  });
  text(ctx, foot, x + w / 2, y + h - 24, 14, PALETTE.inkSoft, 'center', '700');
}

function drawTitle(ctx, game) {
  drawOverlay(ctx, 'Thistledown Garden', [
    'Plant seeds, water the soil, and harvest before the year ends.',
    'Water carries between days — a dry crop withers after two days.',
    'Each season crowns a star crop that pays double.',
    'Weeds choke your crops. Clear them with the shovel.',
    `Best score so far: ${game.best}`,
  ], 'Click anywhere or press Enter to start  ·  28 days, 4 seasons, 3 hearts');
}

function drawDayEnd(ctx, game) {
  const r = game.dayReport || { grown: 0, matured: [], withered: [], weeds: 0, stalled: 0 };
  const season = SEASONS[seasonIndex(game)];
  const lines = [
    `Day ${game.day - 1} is done — ${season.name} continues.`,
    `${r.grown} crops grew overnight${r.matured.length ? ` · ripe now: ${[...new Set(r.matured)].join(', ')}` : ''}.`,
    r.withered.length ? `💔 ${[...new Set(r.withered)].join(', ')} withered — a heart was lost!` : 'No crops withered. The garden is happy.',
    r.weeds ? `${r.weeds} weed${r.weeds > 1 ? 's' : ''} sprouted overnight — clear them!` : 'No new weeds overnight.',
    r.stalled ? `${r.stalled} tender crop${r.stalled > 1 ? 's' : ''} stalled in the cold.` : 'Every watered crop grew.',
    `A packet of ${CROPS[season.star].name} seeds arrived (+1).`,
  ];
  drawOverlay(ctx, `Night falls — Day ${game.day}`, lines, 'Press Space or click to start the new day');
}

function drawGameOver(ctx, game) {
  const b = game.finalBreakdown || { reason: '', coinsEarned: 0, harvestBonus: 0, dayBonus: 0, finalScore: game.score };
  const lines = [
    b.reason,
    `Final score: ${b.finalScore}`,
    `Coins earned: ${b.coinsEarned}  ·  Harvest bonus: +${b.harvestBonus}  ·  Days bonus: +${b.dayBonus}`,
    `Harvested ${totalHarvested(game)} crops · planted ${game.stats.planted} · watered ${game.stats.watered} times`,
    game.finalBreakdown && b.finalScore >= game.best ? '★ A new best score! ★' : `Best score: ${game.best}`,
  ];
  drawOverlay(ctx, 'Game Over', lines, 'Press R to plant a new garden', '#7a3b2e');
}

function drawWateringCanCursor(ctx, game, mouse) {
  if (game.tool !== 'water' || game.phase !== 'play') return;
  if (mouse.x < 0 || mouse.y < 0) return;
  drawWateringCan(ctx, mouse.x + 14, mouse.y - 6, 1.25);
}

export function updateEffects(game, dt) {
  for (const p of game.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
  }
  game.particles = game.particles.filter((p) => p.age < p.life);
  for (const f of game.floaters) f.age += dt;
  game.floaters = game.floaters.filter((f) => f.age < f.life);
}

function drawEffects(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    serif(ctx, f.text, f.x, f.y - f.age * 40, 22, f.color, 'center');
  }
  ctx.globalAlpha = 1;
}

export function drawGame(ctx, game, mouse) {
  // Sky-ish backdrop behind the panels.
  const season = SEASONS[seasonIndex(game)];
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawTopBar(ctx, game);
  drawCalendar(ctx, game);
  drawLeftPanel(ctx, game);
  drawGarden(ctx, game);
  drawRightPanel(ctx, game);
  drawBottomBar(ctx, game);
  drawEffects(ctx, game);
  drawWateringCanCursor(ctx, game, mouse);

  if (game.phase === 'title') drawTitle(ctx, game);
  else if (game.phase === 'dayend') drawDayEnd(ctx, game);
  else if (game.phase === 'over') drawGameOver(ctx, game);
}
