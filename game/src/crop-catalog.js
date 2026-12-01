// Crop catalogue for Dewloom Almanac: five crops, each with its own schedule,
// water need, base price and favourite season. A crop sells for its favourite
// price only on days of its favourite season; otherwise it sells at base price.
// That single rule is the game's central choice: plant now for cash, or hold
// a plot for the season that pays.
export const CROP_TYPES = [
  {
    id: 'radish', name: 'Pip Radish', seedCost: 1, steps: 1, waterPerStep: 1,
    basePrice: 4, favSeason: 'spring', favPrice: 6,
    leaf: '#477C53', fruit: '#E76A83',
    blurb: 'Fast cash, spring favourite.',
  },
  {
    id: 'pea', name: 'Fan Pea', seedCost: 2, steps: 2, waterPerStep: 1,
    basePrice: 8, favSeason: 'summer', favPrice: 12,
    leaf: '#477C53', fruit: '#B7D66B',
    blurb: 'Broad fan leaves, hanging pods.',
  },
  {
    id: 'bell', name: 'Ember Bell', seedCost: 3, steps: 2, waterPerStep: 2,
    basePrice: 12, favSeason: 'summer', favPrice: 18,
    leaf: '#3E6B45', fruit: '#F29A45',
    blurb: 'Thirsty, but summer pays double.',
  },
  {
    id: 'root', name: 'Lantern Root', seedCost: 3, steps: 3, waterPerStep: 1,
    basePrice: 13, favSeason: 'autumn', favPrice: 22,
    leaf: '#7A3B4F', fruit: '#DDB74F',
    blurb: 'Golden root, autumn favourite.',
  },
  {
    id: 'crown', name: 'Frost Crown', seedCost: 4, steps: 4, waterPerStep: 1,
    basePrice: 18, favSeason: 'winter', favPrice: 30,
    leaf: '#5E8FA3', fruit: '#88BBC8',
    blurb: 'Slow crown, winter jackpot.',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROP_TYPES.map((crop) => [crop.id, crop]));

// The garden runs 12 days in 4 seasons of 3 days: Spring 1-3, Summer 4-6,
// Autumn 7-9, Winter 10-12.
export function seasonOfDay(day) {
  if (day <= 3) return 'spring';
  if (day <= 6) return 'summer';
  if (day <= 9) return 'autumn';
  return 'winter';
}

export const SEASON_NAMES = {
  spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter',
};

export const SEASON_SHORT = {
  spring: 'SPR', summer: 'SUM', autumn: 'AUT', winter: 'WIN',
};

// What one harvested crop sells for on a given day.
export function getSeasonalSalePrice(crop, day) {
  return seasonOfDay(day) === crop.favSeason ? crop.favPrice : crop.basePrice;
}

// Visual growth stage from progress: 0 sprout, 1 growing, 2 mature, 3 ready.
export function getCropVisualStage(progress, steps) {
  if (progress <= 0) return 0;
  if (progress >= steps) return 3;
  return progress / steps < 0.5 ? 1 : 2;
}

// True when a plot holds a crop that has finished all its growth steps.
export function cropIsReady(plot) {
  return plot.crop !== null && plot.progress >= CROP_BY_ID[plot.crop].steps;
}
