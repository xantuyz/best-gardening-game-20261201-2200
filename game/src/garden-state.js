// Garden state for Dewloom Almanac: the run, its plots and the fixed HUD
// geometry. This module knows nothing about the DOM, so Node can import it
// and simulate whole runs for testing.
import { CROP_BY_ID, getSeasonalSalePrice } from './crop-catalog.js';

export const GARDEN_WIDTH = 1280;
export const GARDEN_HEIGHT = 720;
export const STARTING_COINS = 30;
export const WATER_CHARGES_PER_DAY = 8;
export const FINAL_DAY = 12;
export const GOAL_COINS = 120;
export const PLOT_COUNT = 12;

// Four beds, two columns by two rows, inside the garden region
// (x248, y160, w784, h408). Each bed holds three planting sites in a row.
export const GARDEN_BEDS = [
  { x: 264, y: 184, w: 352, h: 152 },
  { x: 664, y: 184, w: 352, h: 152 },
  { x: 264, y: 400, w: 352, h: 152 },
  { x: 664, y: 400, w: 352, h: 152 },
];

// Rectangle (and centre + soil line) of one planting site, 0-11.
export function plotRect(plotIndex) {
  const bed = GARDEN_BEDS[Math.floor(plotIndex / 3)];
  const slot = plotIndex % 3;
  const w = 104;
  const x = bed.x + 10 + slot * (w + 10);
  return { x, y: bed.y + 6, w, h: bed.h - 12, cx: x + w / 2, baseY: bed.y + bed.h - 14 };
}

export function createEmptyPlot() {
  return { crop: null, progress: 0, moisture: 0, crowMarked: false };
}

function emptyCounts() {
  return { radish: 0, pea: 0, bell: 0, root: 0, crown: 0 };
}

export function createGardenRun() {
  return {
    day: 1,
    coins: STARTING_COINS,
    waterCharges: WATER_CHARGES_PER_DAY,
    plots: Array.from({ length: PLOT_COUNT }, () => createEmptyPlot()),
    seeds: { radish: 4, pea: 2, bell: 0, root: 1, crown: 0 },
    basket: emptyCounts(),
    salesByCrop: emptyCounts(),
    totalSold: 0,
    selectedTool: 'seed',
    selectedCrop: 'radish',
    screen: 'title',
    duskReceipt: null,
    crowPlot: -1,
    crowGone: false,
    finalScore: null,
    bestScore: 0,
    pointer: null,
    wateringFx: 0,
    shotMode: false,
    particles: [],
    floaters: [],
  };
}

// Coins the basket would fetch if sold at today's seasonal prices.
export function basketValue(run) {
  let total = 0;
  for (const crop of Object.values(CROP_BY_ID)) {
    total += run.basket[crop.id] * getSeasonalSalePrice(crop, run.day);
  }
  return total;
}

export function basketCount(run) {
  return Object.values(run.basket).reduce((sum, n) => sum + n, 0);
}

export function seedCount(run) {
  return Object.values(run.seeds).reduce((sum, n) => sum + n, 0);
}

// Final score is the coin total after the Day 12 settlement.
export function getFinalScore(run) {
  return run.finalScore;
}
