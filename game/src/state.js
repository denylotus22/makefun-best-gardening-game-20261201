// Thistledown Garden — game state.
// One clear job: create a fresh garden, describe a plot, and answer the
// questions the renderer and the rules ask about the state.

import {
  CROPS,
  CROP_ORDER,
  GRID_COLS,
  GRID_ROWS,
  MAX_ENERGY,
  PLOT_COUNT,
  START_HEARTS,
  START_SEEDS,
  YEAR_DAYS,
  seasonOf,
} from './config.js';

export function emptyPlot() {
  return {
    crop: null, // crop id or null
    growth: 0, // growth points earned
    moisture: 0, // 0..3, water carries between days
    weed: false,
    withered: false,
    dryDays: 0,
    justPlanted: false,
  };
}

export function createGame(seed = 20261201) {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) plots.push(emptyPlot());
  return {
    seed,
    phase: 'title', // title | play | dayend | over
    day: 1,
    score: 0,
    coins: 0,
    hearts: START_HEARTS,
    energy: MAX_ENERGY,
    seeds: { ...START_SEEDS },
    compost: 0,
    harvest: { radish: 0, sunberry: 0, moonmelon: 0, gourd: 0 },
    plots,
    tool: 'water', // water | harvest | shovel | compost | seed:<id>
    selectedSeed: 'radish',
    hover: -1,
    cursor: 0,
    message: 'Welcome to Thistledown Garden!',
    messageAt: 0,
    particles: [],
    floaters: [],
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, weedsCleared: 0 },
    dayReport: null,
    finalBreakdown: null,
    best: 0,
    muted: false,
    startedAt: Date.now(),
  };
}

export function seasonIndex(game) {
  return seasonOf(game.day);
}

export function cropOf(plot) {
  return plot.crop ? CROPS[plot.crop] : null;
}

export function isMature(plot) {
  const crop = cropOf(plot);
  return !!crop && plot.growth >= crop.need;
}

// Growth stage 0..4: seed, sprout, growing, budding, mature.
export function growthStage(plot) {
  const crop = cropOf(plot);
  if (!crop) return -1;
  if (plot.growth >= crop.need) return 4;
  return Math.min(3, Math.floor((plot.growth / crop.need) * 4));
}

export function plotAt(game, col, row) {
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
  return game.plots[row * GRID_COLS + col];
}

export function plotColRow(index) {
  return { col: index % GRID_COLS, row: Math.floor(index / GRID_COLS) };
}

export function totalHarvested(game) {
  return CROP_ORDER.reduce((sum, id) => sum + game.harvest[id], 0);
}

export function yearFinished(game) {
  return game.day > YEAR_DAYS;
}

export function loadBest() {
  try {
    const raw = window.localStorage.getItem('thistledown-best');
    const n = raw === null ? 0 : Number.parseInt(raw, 10);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  try {
    window.localStorage.setItem('thistledown-best', String(score));
  } catch {
    // Best score is a nicety; the game plays fine without storage.
  }
}
