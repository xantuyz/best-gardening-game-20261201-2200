// Season calendar for Dewloom Almanac: the fixed 12-day forecast, morning
// weather, day settlement and the crow event. Weather never hides a crop: it
// only moves soil moisture, and the whole forecast is visible on screen.
import { CROP_BY_ID, getSeasonalSalePrice } from './crop-catalog.js';
import { FINAL_DAY, WATER_CHARGES_PER_DAY } from './garden-state.js';

// Fixed forecast, printed on the calendar so every day is plannable:
// rain banks moisture, heat and dry wind steal it at dawn.
export const DAY_FORECAST = [
  { day: 1, weather: 'clear', label: 'Clear' },
  { day: 2, weather: 'clear', label: 'Clear' },
  { day: 3, weather: 'rain', label: 'Rain' },
  { day: 4, weather: 'heat', label: 'Heat' },
  { day: 5, weather: 'heat', label: 'Heat' },
  { day: 6, weather: 'clear', label: 'Clear' },
  { day: 7, weather: 'rain', label: 'Rain' },
  { day: 8, weather: 'clear', label: 'Clear' },
  { day: 9, weather: 'clear', label: 'Clear' },
  { day: 10, weather: 'drywind', label: 'Dry wind' },
  { day: 11, weather: 'rain', label: 'Rain' },
  { day: 12, weather: 'clear', label: 'Clear' },
];

export function weatherOfDay(day) {
  return DAY_FORECAST[day - 1].weather;
}

// Apply this morning's weather, then stage the crow: on Day 5 and Day 8 a
// crow marks one ready crop at dawn. Harvest it before End Day or lose it.
// With no ready crop the crow only perches on the fence (crowPlot -2).
export function applyMorningWeather(run) {
  const weather = weatherOfDay(run.day);
  for (const plot of run.plots) {
    if (weather === 'rain') plot.moisture = Math.min(3, plot.moisture + 1);
    else if (weather === 'heat' || weather === 'drywind') {
      plot.moisture = Math.max(0, plot.moisture - 1);
    }
  }
  run.crowPlot = -1;
  run.crowGone = false;
  if (run.day === 5 || run.day === 8) {
    const readyIndex = run.plots.findIndex(
      (plot) => plot.crop !== null && plot.progress >= CROP_BY_ID[plot.crop].steps,
    );
    if (readyIndex >= 0) {
      run.plots[readyIndex].crowMarked = true;
      run.crowPlot = readyIndex;
    } else {
      run.crowPlot = -2;
    }
  }
  return weather;
}

// Advance every crop that has enough moisture for its next step. Moisture is
// only spent when growth succeeds; a thirsty crop waits, it never loses progress.
export function advanceWateredCrops(run) {
  let grew = 0;
  let thirsty = 0;
  for (const plot of run.plots) {
    if (plot.crop === null) continue;
    const crop = CROP_BY_ID[plot.crop];
    if (plot.progress >= crop.steps) continue;
    if (plot.moisture >= crop.waterPerStep) {
      plot.moisture -= crop.waterPerStep;
      plot.progress += 1;
      grew += 1;
    } else {
      thirsty += 1;
    }
  }
  return { grew, thirsty };
}

// Sell the whole basket at today's seasonal prices.
export function sellBasket(run) {
  let sold = 0;
  const sales = {};
  for (const crop of Object.values(CROP_BY_ID)) {
    const count = run.basket[crop.id];
    if (count <= 0) continue;
    const earned = count * getSeasonalSalePrice(crop, run.day);
    sales[crop.id] = earned;
    run.salesByCrop[crop.id] += earned;
    run.basket[crop.id] = 0;
    sold += earned;
  }
  run.coins += sold;
  run.totalSold += sold;
  return { sold, sales };
}

// End the day, in the order the dusk receipt shows: sell the basket, settle
// the crow's theft, grow the watered crops, then move to the next morning.
// On Day 12 the final night auto-collects every crop that is ready after
// growth and sells it at Winter prices; the final score is the coin total.
export function settleGardenDay(run) {
  const sale = sellBasket(run);
  let lostToCrow = 0;
  if (run.crowPlot >= 0) {
    const plot = run.plots[run.crowPlot];
    if (plot && plot.crowMarked && plot.crop !== null) {
      plot.crop = null;
      plot.progress = 0;
      plot.moisture = 0;
      plot.crowMarked = false;
      lostToCrow = 1;
    }
    run.crowPlot = -1;
  }
  const growth = advanceWateredCrops(run);
  const receipt = {
    day: run.day,
    sold: sale.sold,
    sales: sale.sales,
    grew: growth.grew,
    thirsty: growth.thirsty,
    lostToCrow,
    finalSold: 0,
    finalSales: {},
  };
  if (run.day >= FINAL_DAY) {
    for (const plot of run.plots) {
      if (plot.crop === null) continue;
      const crop = CROP_BY_ID[plot.crop];
      if (plot.progress < crop.steps) continue;
      const price = getSeasonalSalePrice(crop, FINAL_DAY);
      receipt.finalSold += price;
      receipt.finalSales[crop.id] = (receipt.finalSales[crop.id] || 0) + price;
      run.salesByCrop[crop.id] += price;
      plot.crop = null;
      plot.progress = 0;
    }
    run.coins += receipt.finalSold;
    run.totalSold += receipt.finalSold;
    run.finalScore = run.coins;
    run.screen = 'over';
  } else {
    run.day += 1;
    run.waterCharges = WATER_CHARGES_PER_DAY;
    applyMorningWeather(run);
    run.screen = 'dusk';
  }
  run.duskReceipt = receipt;
  return receipt;
}
