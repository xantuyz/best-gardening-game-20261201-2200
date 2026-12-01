// Screenshot staging for Dewloom Almanac: an autopilot that plays the real
// gardening actions (plant, water, harvest, buy, End Day) forward a fixed
// number of days, so every shot is a genuine render of the game at that
// moment — never a faked state. Seed 1 is the fixed staging seed.
import { CROP_BY_ID, seasonOfDay } from './crop-catalog.js';
import { FINAL_DAY, basketCount, plotRect, seedCount } from './garden-state.js';
import {
  buySelectedSeed,
  harvestReadyCrop,
  plantSelectedSeed,
  waterGardenPlot,
} from './gardening-actions.js';
import { settleGardenDay } from './season-calendar.js';

const STOCK_TARGETS = { radish: 3, pea: 2, bell: 1, root: 1, crown: 1 };
const BUY_ORDER = ['radish', 'pea', 'root', 'bell', 'crown'];

function readyPlotIndices(run) {
  const ready = [];
  for (let i = 0; i < run.plots.length; i++) {
    const plot = run.plots[i];
    if (plot.crop !== null && plot.progress >= CROP_BY_ID[plot.crop].steps) ready.push(i);
  }
  return ready;
}

// Harvest every ready crop except the ones to keep standing.
function harvestAllReady(run, keepIndices) {
  const keep = new Set(keepIndices || []);
  for (const index of readyPlotIndices(run)) {
    if (!keep.has(index)) harvestReadyCrop(run, index);
  }
}

// Top up the seed pouch towards the stock targets, cheapest first, only for
// crops that can still finish before Day 12.
function buySeedStock(run) {
  for (const id of BUY_ORDER) {
    const crop = CROP_BY_ID[id];
    while (run.seeds[id] < STOCK_TARGETS[id] && run.coins >= crop.seedCost) {
      if (run.day + crop.steps > FINAL_DAY) break;
      run.selectedCrop = id;
      if (!buySelectedSeed(run)) break;
    }
  }
}

// Fill empty plots, preferring the current season's favourite crops, then the
// fastest finishers — only crops that can still finish before Day 12.
function plantGreedy(run) {
  const season = seasonOfDay(run.day);
  const candidates = [...Object.values(CROP_BY_ID)].sort((a, b) => {
    const aFav = a.favSeason === season ? 0 : 1;
    const bFav = b.favSeason === season ? 0 : 1;
    return aFav - bFav || a.steps - b.steps;
  });
  for (let i = 0; i < run.plots.length; i++) {
    if (run.plots[i].crop !== null) continue;
    for (const crop of candidates) {
      if (run.day + crop.steps > FINAL_DAY) continue;
      if (run.seeds[crop.id] <= 0) continue;
      run.selectedCrop = crop.id;
      if (plantSelectedSeed(run, i)) break;
    }
  }
}

// Water every growing crop up to the moisture its next step needs.
function waterAllPlanted(run) {
  for (let i = 0; i < run.plots.length; i++) {
    const plot = run.plots[i];
    if (plot.crop === null) continue;
    const crop = CROP_BY_ID[plot.crop];
    while (plot.progress < crop.steps && plot.moisture < crop.waterPerStep && plot.moisture < 3) {
      if (!waterGardenPlot(run, i)) break;
    }
  }
}

// One full autopilot day: harvest, buy, plant, water, End Day. Leaves the
// run on the next morning's play screen.
function autoPlayDay(run) {
  harvestAllReady(run, []);
  buySeedStock(run);
  plantGreedy(run);
  waterAllPlanted(run);
  settleGardenDay(run);
  if (run.screen === 'dusk') run.screen = 'play';
  run.duskReceipt = null;
  return run.day;
}

// Plant radishes in the first empty plots and water them first, so they are
// guaranteed ready at tomorrow's dawn.
function plantRadishesFirst(run, count) {
  let planted = [];
  for (let i = 0; i < run.plots.length && planted.length < count; i++) {
    if (run.plots[i].crop !== null) continue;
    run.selectedCrop = 'radish';
    if (run.seeds.radish <= 0) {
      if (run.coins < CROP_BY_ID.radish.seedCost) break;
      if (!buySelectedSeed(run)) break;
    }
    if (plantSelectedSeed(run, i)) planted.push(i);
  }
  for (const index of planted) waterGardenPlot(run, index);
  return planted;
}

function aimWateringCan(run) {
  for (let i = 0; i < run.plots.length; i++) {
    const plot = run.plots[i];
    if (plot.crop === null || plot.progress >= CROP_BY_ID[plot.crop].steps) continue;
    const r = plotRect(i);
    run.pointer = { x: r.cx, y: r.baseY - 46 };
    return;
  }
  const r = plotRect(0);
  run.pointer = { x: r.cx, y: r.baseY - 46 };
}

// Stage one of the four named shots. Returns a short report of what the
// staged scene holds, so the caller can check the shot's requirements.
export function stageShot(run, name, seed) {
  run.shotMode = true;
  if (name === 'cover') {
    while (run.day < 7) autoPlayDay(run);
    harvestAllReady(run, []);
    buySeedStock(run);
    plantRadishesFirst(run, 2);
    plantGreedy(run);
    waterAllPlanted(run);
    settleGardenDay(run);
    run.screen = 'play';
    run.duskReceipt = null;
    const ready = readyPlotIndices(run);
    const keep = [];
    if (run.crowPlot >= 0) keep.push(run.crowPlot);
    for (const index of ready) {
      if (!keep.includes(index)) {
        keep.push(index);
        break;
      }
    }
    harvestAllReady(run, keep);
    buySeedStock(run);
    run.selectedTool = 'water';
    run.wateringFx = 1;
    aimWateringCan(run);
  } else if (name === 'establish') {
    while (run.day < 4) autoPlayDay(run);
    const ready = readyPlotIndices(run);
    harvestAllReady(run, ready.length > 0 ? [ready[0]] : []);
    buySeedStock(run);
    plantGreedy(run);
    waterAllPlanted(run);
    run.selectedTool = 'seed';
    run.selectedCrop = 'pea';
    run.screen = 'play';
  } else if (name === 'payoff') {
    stageShot(run, 'establish', seed);
    settleGardenDay(run);
    run.screen = 'play';
    run.duskReceipt = null;
    const keep = run.crowPlot >= 0 ? [run.crowPlot] : [];
    harvestAllReady(run, keep);
    buySeedStock(run);
    run.selectedTool = 'water';
    run.wateringFx = 1;
    aimWateringCan(run);
  } else if (name === 'final') {
    while (run.day < FINAL_DAY) autoPlayDay(run);
    harvestAllReady(run, []);
    waterAllPlanted(run);
    settleGardenDay(run);
    run.screen = 'over';
  } else {
    run.screen = 'play';
  }
  return {
    shot: name,
    day: run.day,
    coins: run.coins,
    basket: basketCount(run),
    seeds: seedCount(run),
    ready: readyPlotIndices(run).length,
    crow: run.crowPlot,
    screen: run.screen,
  };
}
