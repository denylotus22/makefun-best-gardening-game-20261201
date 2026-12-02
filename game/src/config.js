// Thistledown Garden — tuning, crops and seasons.
// One clear job: every number the game balances on lives here, so the
// garden logic never hard-codes a price, a growth time or a season rule.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const PLOT_COUNT = GRID_COLS * GRID_ROWS;

export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const YEAR_DAYS = DAYS_PER_SEASON * SEASON_COUNT; // 28
export const MAX_ENERGY = 20;
export const START_HEARTS = 3;
export const START_SEEDS = { radish: 6, sunberry: 4, moonmelon: 3, gourd: 2 };

// A crop pays off on its own schedule: fast cheap radishes against slow
// rich gourds, so the player must choose what to plant now and what the
// season rewards. `need` is growth points; a watered day gives 2 points.
export const CROPS = {
  radish: {
    id: 'radish',
    name: 'Ember Radish',
    short: 'Radish',
    need: 4,
    sell: 6,
    seedPrice: 2,
    hardy: true,
    color: '#e4572e',
    leaf: '#4c9a4c',
    fruit: '#e4572e',
    blurb: 'Fast and frost-hardy. Two watered days to harvest.',
  },
  sunberry: {
    id: 'sunberry',
    name: 'Sunberry',
    short: 'Sunberry',
    need: 6,
    sell: 12,
    seedPrice: 4,
    hardy: false,
    color: '#f2b705',
    leaf: '#3e7d32',
    fruit: '#ffd23f',
    blurb: 'Golden berries. Loves summer sun, wilts in frost.',
  },
  moonmelon: {
    id: 'moonmelon',
    name: 'Moonmelon',
    short: 'Melon',
    need: 8,
    sell: 25,
    seedPrice: 8,
    hardy: false,
    color: '#7b61c9',
    leaf: '#2e7d5b',
    fruit: '#9b7ede',
    blurb: 'Slow, heavy and sweet. Worth the wait.',
  },
  gourd: {
    id: 'gourd',
    name: 'Aurelia Gourd',
    short: 'Gourd',
    need: 10,
    sell: 45,
    seedPrice: 12,
    hardy: false,
    color: '#d98e04',
    leaf: '#5a7d2a',
    fruit: '#f0a500',
    blurb: 'The prize crop. Five watered days, a golden payoff.',
  },
};

export const CROP_ORDER = ['radish', 'sunberry', 'moonmelon', 'gourd'];

// Each season crowns one star crop that pays double while it lasts.
export const SEASONS = [
  {
    id: 'spring',
    name: 'Springbloom',
    star: 'sunberry',
    color: '#8fce6e',
    deep: '#5da244',
    sky: '#bfe3a8',
    note: 'Soft rain, quick sprouts.',
  },
  {
    id: 'summer',
    name: 'Sunhigh',
    star: 'moonmelon',
    color: '#f6c453',
    deep: '#dd9a1f',
    sky: '#ffe9a8',
    note: 'Long days, faster growth.',
  },
  {
    id: 'autumn',
    name: 'Amberfall',
    star: 'gourd',
    color: '#e08a3c',
    deep: '#b25f1d',
    sky: '#f6cf9a',
    note: 'Golden light, slow soil.',
  },
  {
    id: 'winter',
    name: 'Frostfall',
    star: 'radish',
    color: '#a8c8e0',
    deep: '#6d9cc4',
    sky: '#d6e6f2',
    note: 'Frost stalls tender crops.',
  },
];

export function seasonOf(day) {
  return Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// Growth points a watered plot earns overnight in a given season.
export function growthPointsFor(crop, seasonIndex) {
  const season = SEASONS[seasonIndex];
  if (season.id === 'winter' && !crop.hardy) return 0;
  if (season.id === 'summer') return 3;
  return 2;
}

export function starBonus(cropId, seasonIndex) {
  return SEASONS[seasonIndex].star === cropId ? 2 : 1;
}

export const PALETTE = {
  soil: '#6b4a2f',
  soilDark: '#54371f',
  soilWet: '#4a2f1c',
  soilLine: '#7d5a38',
  grass: '#7fb069',
  grassDark: '#5d9150',
  panel: '#fff8e7',
  panelEdge: '#d9c49a',
  ink: '#3a2a18',
  inkSoft: '#6d5638',
  gold: '#e9a319',
  danger: '#c0392b',
};
