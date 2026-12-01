// Gardening actions for Dewloom Almanac: plant, water, harvest, buy. Each
// action is one pure state change that returns true when it did something, so
// the player, the keyboard and the screenshot autopilot all play through the
// same rules.
import { CROP_BY_ID, cropIsReady } from './crop-catalog.js';

// Plant the selected seed on an empty plot. Costs one seed, nothing else.
export function plantSelectedSeed(run, plotIndex) {
  const plot = run.plots[plotIndex];
  if (!plot || plot.crop !== null) return false;
  const crop = CROP_BY_ID[run.selectedCrop];
  if (!crop || run.seeds[crop.id] <= 0) return false;
  run.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.progress = 0;
  return true;
}

// Pour one charge of water on a plot: +1 soil moisture, up to 3. Moisture
// already in the soil carries between days, so pre-watering banks tomorrow.
export function waterGardenPlot(run, plotIndex) {
  const plot = run.plots[plotIndex];
  if (!plot || run.waterCharges <= 0 || plot.moisture >= 3) return false;
  plot.moisture += 1;
  run.waterCharges -= 1;
  return true;
}

// Pick a ready crop into the basket. Harvesting the crow-marked crop sends
// the crow away at once.
export function harvestReadyCrop(run, plotIndex) {
  const plot = run.plots[plotIndex];
  if (!plot || !cropIsReady(plot)) return false;
  run.basket[plot.crop] += 1;
  const wasMarked = plot.crowMarked;
  plot.crop = null;
  plot.progress = 0;
  plot.crowMarked = false;
  if (wasMarked) {
    run.crowPlot = -1;
    run.crowGone = true;
  }
  return true;
}

// Buy one seed of the selected crop for its seed price.
export function buySelectedSeed(run) {
  const crop = CROP_BY_ID[run.selectedCrop];
  if (!crop || run.coins < crop.seedCost) return false;
  run.coins -= crop.seedCost;
  run.seeds[crop.id] += 1;
  return true;
}
