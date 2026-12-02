// Thistledown Garden — screenshot scenes.
// One clear job: build the four screenshot states by playing the game's own
// rules (plant, water, harvest, endDay) with a fixed seed, so every
// screenshot is a real render of the game's own code, never a mock-up.

import { buySeeds, clearPlot, endDay, harvestPlot, plantSeed, waterPlot } from './garden.js';
import { createGame } from './state.js';

function freeEnergy(game) {
  game.energy = 999;
}

function clearWeeds(game) {
  game.plots.forEach((plot, i) => {
    if (plot.weed) clearPlot(game, i, null);
  });
  freeEnergy(game);
}

function waterAll(game) {
  game.plots.forEach((plot, i) => {
    if (plot.crop && !plot.withered) waterPlot(game, i, null);
  });
  freeEnergy(game);
}

function plantAt(game, index, cropId) {
  game.selectedSeed = cropId;
  game.tool = `seed:${cropId}`;
  plantSeed(game, index, null);
  freeEnergy(game);
}

function tendDay(game, plantings) {
  clearWeeds(game);
  for (const [index, cropId] of plantings) plantAt(game, index, cropId);
  waterAll(game);
  endDay(game, null);
  if (game.phase === 'dayend') game.phase = 'play';
  freeEnergy(game);
}

function firstEmptyPlot(game, from = 0) {
  for (let i = from; i < game.plots.length; i += 1) {
    const p = game.plots[i];
    if (!p.crop && !p.weed && !p.withered) return i;
  }
  return -1;
}

export function buildShot(name, seed = 7) {
  const game = createGame(seed);
  game.best = 1240;
  game.phase = 'play';
  freeEnergy(game);

  if (name === 'start') {
    // Spring, day 1: fresh beds, first seeds in the soil.
    plantAt(game, 7, 'radish');
    plantAt(game, 8, 'radish');
    plantAt(game, 9, 'sunberry');
    plantAt(game, 14, 'sunberry');
    plantAt(game, 15, 'moonmelon');
    waterPlot(game, 7, null);
    waterPlot(game, 8, null);
    waterPlot(game, 9, null);
    game.tool = 'water';
    game.hover = 14;
    game.cursor = 14;
    game.energy = 18;
    game.message = 'Day 1 — plant your first seeds, then water them!';
    return game;
  }

  if (name === 'play') {
    // Summer, day 9: beds full at every stage of growth — ripe crops from
    // the first days beside sprouts planted only yesterday.
    tendDay(game, [[7, 'radish'], [8, 'radish'], [13, 'sunberry'], [14, 'moonmelon'], [20, 'gourd']]);
    tendDay(game, [[9, 'radish'], [15, 'sunberry'], [21, 'moonmelon']]);
    tendDay(game, [[2, 'radish'], [3, 'sunberry']]);
    tendDay(game, [[10, 'radish']]);
    tendDay(game, [[16, 'sunberry']]);
    tendDay(game, [[11, 'moonmelon'], [17, 'gourd']]);
    tendDay(game, [[4, 'radish'], [22, 'gourd']]);
    tendDay(game, [[5, 'radish'], [23, 'sunberry']]);
    // Harvest one ripe radish so the harvest inventory is alive, then buy
    // fresh seed packets so the seed inventory reads full too.
    const ripe = game.plots.findIndex((p) => p.crop === 'radish' && p.growth >= 4);
    if (ripe >= 0) {
      game.tool = 'harvest';
      harvestPlot(game, ripe, null);
    }
    game.selectedSeed = 'radish';
    buySeeds(game, null);
    game.selectedSeed = 'sunberry';
    buySeeds(game, null);
    game.selectedSeed = 'radish';
    // Two beds freshly sown this morning: seeds in the soil beside the
    // sprouts and ripe crops, so every stage shows at once.
    const empty1 = firstEmptyPlot(game, 0);
    if (empty1 >= 0) plantAt(game, empty1, 'radish');
    const empty2 = firstEmptyPlot(game, 12);
    if (empty2 >= 0) plantAt(game, empty2, 'sunberry');
    waterAll(game);
    game.tool = 'water';
    const mature = game.plots.findIndex((p) => p.crop && p.growth >= 4);
    game.hover = mature >= 0 ? mature : 14;
    game.cursor = game.hover;
    game.energy = 14;
    game.message = 'Summer sun — water often, and watch the star crop pay double!';
    return game;
  }

  if (name === 'harvest') {
    // Autumn, day 16: a rich garden, baskets filling up.
    tendDay(game, [[7, 'radish'], [8, 'sunberry'], [13, 'moonmelon'], [14, 'gourd'], [20, 'gourd']]);
    tendDay(game, [[9, 'radish'], [15, 'sunberry'], [21, 'moonmelon']]);
    tendDay(game, [[2, 'sunberry'], [3, 'moonmelon']]);
    tendDay(game, [[10, 'radish'], [16, 'gourd']]);
    tendDay(game, [[4, 'sunberry']]);
    tendDay(game, []);
    tendDay(game, [[1, 'radish']]);
    tendDay(game, []);
    tendDay(game, []);
    tendDay(game, [[22, 'sunberry']]);
    tendDay(game, []);
    tendDay(game, []);
    tendDay(game, []);
    tendDay(game, []);
    tendDay(game, []);
    // Harvest half the ripe crops for a full basket, and leave the rest
    // standing ripe so the garden still shows its harvest.
    game.tool = 'harvest';
    const ripeIdx = game.plots
      .map((plot, i) => (plot.crop && plot.growth >= 4 ? i : -1))
      .filter((i) => i >= 0);
    ripeIdx.filter((_, k) => k % 2 === 0).forEach((i) => harvestPlot(game, i, null));
    freeEnergy(game);
    // Replant a few beds so the garden still shows growing crops.
    plantAt(game, firstEmptyPlot(game, 0), 'radish');
    plantAt(game, firstEmptyPlot(game, 6), 'sunberry');
    waterAll(game);
    game.tool = 'harvest';
    const mature = game.plots.findIndex((p) => p.crop && p.growth >= 4);
    game.hover = mature >= 0 ? mature : 13;
    game.cursor = game.hover;
    game.energy = 11;
    game.message = 'Amberfall harvest — baskets full, gourds golden!';
    return game;
  }

  if (name === 'end') {
    // The year played out: the final score screen.
    const plan = [
      [[7, 'radish'], [8, 'sunberry'], [13, 'moonmelon'], [14, 'gourd']],
      [[9, 'radish'], [15, 'sunberry']],
      [[2, 'radish'], [3, 'moonmelon']],
      [[10, 'gourd']],
      [[16, 'sunberry']],
      [],
      [[4, 'radish']],
      [],
      [[20, 'sunberry']],
      [],
      [[21, 'moonmelon']],
      [],
      [],
      [[1, 'radish']],
      [],
      [],
      [[22, 'gourd']],
      [],
      [],
      [[5, 'sunberry']],
      [],
      [],
      [[11, 'radish']],
      [],
      [],
      [[17, 'moonmelon']],
      [],
    ];
    for (const dayPlan of plan) {
      if (game.phase === 'over') break;
      // Harvest anything ripe before the night.
      game.tool = 'harvest';
      game.plots.forEach((plot, i) => {
        if (plot.crop && plot.growth >= 4) harvestPlot(game, i, null);
      });
      freeEnergy(game);
      tendDay(game, dayPlan);
    }
    if (game.phase !== 'over') {
      // One last night to close the year.
      endDay(game, null);
    }
    game.phase = 'over';
    game.energy = 8;
    return game;
  }

  return game;
}

export const SHOT_NAMES = ['start', 'play', 'harvest', 'end'];
