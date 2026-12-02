// Thistledown Garden — garden rules.
// One clear job: every action a player can take on a plot, and what a
// night does to the garden. No drawing here, only state changes.

import {
  CROPS,
  CROP_ORDER,
  MAX_ENERGY,
  SEASONS,
  YEAR_DAYS,
  growthPointsFor,
  seasonOf,
  starBonus,
} from './config.js';
import { cropOf, isMature, loadBest, saveBest } from './state.js';
import { mulberry32, randomInt, shuffle } from './random.js';

export function spendEnergy(game, amount = 1) {
  if (game.energy < amount) return false;
  game.energy -= amount;
  return true;
}

export function setMessage(game, text) {
  game.message = text;
  game.messageAt = Date.now();
}

function burst(game, x, y, color, count, speed = 90) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    game.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 40,
      life: 0.55 + Math.random() * 0.3,
      age: 0,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

function floater(game, x, y, text, color = '#e9a319') {
  game.floaters.push({ x, y, text, color, age: 0, life: 1.1 });
}

export function plotCenter(index) {
  // Layout lives in render.js; garden.js asks it for plot pixels through
  // this hook so effects land on the right bed. main.js wires it up.
  return plotCenter.impl ? plotCenter.impl(index) : { x: 640, y: 400 };
}
plotCenter.impl = null;

// --- tools ---------------------------------------------------------------

export function plantSeed(game, index, sfx) {
  const plot = game.plots[index];
  const cropId = game.selectedSeed;
  const crop = CROPS[cropId];
  if (!plot || plot.crop || plot.weed || plot.withered) {
    if (plot && plot.weed) setMessage(game, 'Clear the weeds first! (Shovel — X)');
    else if (plot && plot.withered) setMessage(game, 'Clear the withered plant first! (Shovel — X)');
    else setMessage(game, 'That bed is already planted.');
    if (sfx) sfx.error();
    return false;
  }
  if (game.seeds[cropId] <= 0) {
    setMessage(game, `Out of ${crop.name} seeds — buy more with coins (B).`);
    if (sfx) sfx.error();
    return false;
  }
  if (!spendEnergy(game)) {
    setMessage(game, 'Out of energy — end the day to rest (Space).');
    if (sfx) sfx.error();
    return false;
  }
  game.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.dryDays = 0;
  plot.justPlanted = true;
  game.stats.planted += 1;
  const c = plotCenter(index);
  burst(game, c.x, c.y, crop.leaf, 10, 60);
  setMessage(game, `Planted ${crop.name}. Water it so it grows!`);
  if (sfx) sfx.plant();
  return true;
}

export function waterPlot(game, index, sfx) {
  const plot = game.plots[index];
  if (!plot || !plot.crop || plot.withered) {
    setMessage(game, 'Water a living crop — plant a seed first.');
    if (sfx) sfx.error();
    return false;
  }
  if (plot.moisture >= 3) {
    setMessage(game, 'This soil is already soaked.');
    if (sfx) sfx.error();
    return false;
  }
  if (!spendEnergy(game)) {
    setMessage(game, 'Out of energy — end the day to rest (Space).');
    if (sfx) sfx.error();
    return false;
  }
  plot.moisture = 3;
  plot.dryDays = 0;
  game.stats.watered += 1;
  const c = plotCenter(index);
  burst(game, c.x, c.y - 6, '#5aa9e6', 16, 110);
  setMessage(game, 'Watered! Moisture carries into tomorrow.');
  if (sfx) sfx.water();
  return true;
}

export function harvestPlot(game, index, sfx) {
  const plot = game.plots[index];
  if (!plot || !plot.crop || plot.withered) {
    setMessage(game, 'Nothing to harvest here.');
    if (sfx) sfx.error();
    return false;
  }
  if (!isMature(plot)) {
    setMessage(game, `${cropOf(plot).name} is not ripe yet — keep watering it.`);
    if (sfx) sfx.error();
    return false;
  }
  if (!spendEnergy(game)) {
    setMessage(game, 'Out of energy — end the day to rest (Space).');
    if (sfx) sfx.error();
    return false;
  }
  const crop = cropOf(plot);
  const bonus = starBonus(plot.crop, seasonOf(game.day));
  const value = crop.sell * bonus;
  game.coins += value;
  game.score += value;
  game.harvest[plot.crop] += 1;
  game.stats.harvested += 1;
  game.stats.earned += value;
  // Every third harvest earns a scoop of compost.
  if (game.stats.harvested % 3 === 0) {
    game.compost += 1;
    setMessage(game, `Harvested ${crop.name} for ${value} coins — and earned compost!`);
  } else {
    setMessage(game, `Harvested ${crop.name} for ${value} coins${bonus > 1 ? ' — season star bonus!' : ''}.`);
  }
  const c = plotCenter(index);
  burst(game, c.x, c.y, crop.fruit, 18, 120);
  floater(game, c.x, c.y - 18, `+${value}`, '#e9a319');
  plot.crop = null;
  plot.growth = 0;
  plot.moisture = 1;
  plot.dryDays = 0;
  if (sfx) sfx.harvest();
  return true;
}

export function clearPlot(game, index, sfx) {
  const plot = game.plots[index];
  if (!plot) return false;
  if (!plot.weed && !plot.withered) {
    setMessage(game, 'Nothing to clear here.');
    if (sfx) sfx.error();
    return false;
  }
  if (!spendEnergy(game)) {
    setMessage(game, 'Out of energy — end the day to rest (Space).');
    if (sfx) sfx.error();
    return false;
  }
  if (plot.weed) {
    plot.weed = false;
    game.stats.weedsCleared += 1;
    setMessage(game, 'Weeds cleared — the bed can breathe again.');
  } else {
    plot.withered = false;
    plot.crop = null;
    plot.growth = 0;
    setMessage(game, 'Withered plant cleared.');
  }
  const c = plotCenter(index);
  burst(game, c.x, c.y, '#8a9a5b', 10, 70);
  if (sfx) sfx.clear();
  return true;
}

export function applyCompost(game, index, sfx) {
  const plot = game.plots[index];
  if (!plot || !plot.crop || plot.withered) {
    setMessage(game, 'Compost feeds a living crop.');
    if (sfx) sfx.error();
    return false;
  }
  if (game.compost <= 0) {
    setMessage(game, 'No compost yet — harvest 3 crops to earn a scoop.');
    if (sfx) sfx.error();
    return false;
  }
  if (isMature(plot)) {
    setMessage(game, 'Already ripe — harvest it instead!');
    if (sfx) sfx.error();
    return false;
  }
  if (!spendEnergy(game)) {
    setMessage(game, 'Out of energy — end the day to rest (Space).');
    if (sfx) sfx.error();
    return false;
  }
  game.compost -= 1;
  const crop = cropOf(plot);
  plot.growth = Math.min(crop.need, plot.growth + 2);
  const c = plotCenter(index);
  burst(game, c.x, c.y, '#a9713f', 12, 70);
  setMessage(game, 'Compost worked — the crop surged forward!');
  if (sfx) sfx.plant();
  return true;
}

export function buySeeds(game, sfx) {
  // One packet of the selected seed, paid in coins.
  const crop = CROPS[game.selectedSeed];
  if (game.coins < crop.seedPrice) {
    setMessage(game, `A ${crop.name} packet costs ${crop.seedPrice} coins — harvest first.`);
    if (sfx) sfx.error();
    return false;
  }
  game.coins -= crop.seedPrice;
  game.seeds[game.selectedSeed] += 3;
  setMessage(game, `Bought 3 ${crop.name} seeds for ${crop.seedPrice} coins.`);
  if (sfx) sfx.harvest();
  return true;
}

export function applyTool(game, index, sfx) {
  switch (game.tool) {
    case 'water': return waterPlot(game, index, sfx);
    case 'harvest': return harvestPlot(game, index, sfx);
    case 'shovel': return clearPlot(game, index, sfx);
    case 'compost': return applyCompost(game, index, sfx);
    default:
      if (game.tool.startsWith('seed:')) return plantSeed(game, index, sfx);
      return false;
  }
}

// --- the night -----------------------------------------------------------

export function endDay(game, sfx) {
  const rng = mulberry32(game.seed * 1000 + game.day);
  const season = seasonOf(game.day);
  const report = { grown: 0, matured: [], withered: [], weeds: 0, stalled: 0 };
  let heartsLost = 0;

  for (const plot of game.plots) {
    if (!plot.crop || plot.withered) {
      plot.moisture = Math.max(0, plot.moisture - 1);
      continue;
    }
    const crop = cropOf(plot);
    const wasMature = isMature(plot);
    if (plot.weed) {
      // Weeds choke the crop: no growth tonight.
      plot.moisture = Math.max(0, plot.moisture - 1);
      continue;
    }
    if (plot.moisture > 0) {
      const pts = growthPointsFor(crop, season);
      if (pts === 0) {
        report.stalled += 1;
      } else {
        plot.growth = Math.min(crop.need, plot.growth + pts);
        report.grown += 1;
        if (!wasMature && isMature(plot)) report.matured.push(crop.name);
      }
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) {
        plot.withered = true;
        report.withered.push(crop.name);
        heartsLost += 1;
      }
    }
    plot.moisture = Math.max(0, plot.moisture - 1);
  }

  // Morning weeds: 0–2 new weeds on random plots.
  const weedCount = randomInt(rng, 0, 2);
  const candidates = shuffle(rng, game.plots.map((_, i) => i)).filter((i) => !game.plots[i].weed);
  for (let i = 0; i < weedCount && i < candidates.length; i += 1) {
    game.plots[candidates[i]].weed = true;
    report.weeds += 1;
  }

  game.day += 1;
  game.energy = MAX_ENERGY;
  game.particles = [];
  game.floaters = [];
  game.dayReport = report;

  if (heartsLost > 0) {
    game.hearts = Math.max(0, game.hearts - heartsLost);
    if (sfx) sfx.heartLost();
  }

  // A fresh packet of the season's star seeds arrives each morning.
  const star = SEASONS[seasonOf(Math.min(game.day, YEAR_DAYS))].star;
  game.seeds[star] += 1;

  if (game.hearts <= 0) {
    finishGame(game, sfx, 'The garden withered — no hearts left.');
  } else if (game.day > YEAR_DAYS) {
    finishGame(game, sfx, 'A full year of gardening complete!');
  } else {
    game.phase = 'dayend';
    if (sfx) sfx.dayEnd();
  }
  return report;
}

export function finishGame(game, sfx, reason) {
  game.phase = 'over';
  const harvestBonus = CROP_ORDER.reduce((sum, id) => sum + game.harvest[id], 0) * 5;
  const dayBonus = Math.min(game.day - 1, YEAR_DAYS) * 2;
  const finalScore = game.score + harvestBonus + dayBonus;
  game.finalBreakdown = {
    reason,
    coinsEarned: game.stats.earned,
    harvestBonus,
    dayBonus,
    finalScore,
  };
  game.score = finalScore;
  const best = loadBest();
  game.best = Math.max(best, finalScore);
  if (finalScore > best) saveBest(finalScore);
  if (sfx) sfx.gameOver();
}
