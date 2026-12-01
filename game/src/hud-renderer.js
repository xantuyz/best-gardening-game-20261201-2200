// HUD renderer for Dewloom Almanac: coins, the 12-day season calendar,
// day and weather, tools, can supply, the seasonal offer and crow warning,
// the End Day button, both inventories, the dusk receipt and the final ledger.
// Layout is the study's fixed 1280x720 grid, with essential labels at
// 32-52 px so the cover still reads at 384 px wide.
import {
  CROP_BY_ID,
  CROP_TYPES,
  SEASON_NAMES,
  SEASON_SHORT,
  getSeasonalSalePrice,
  seasonOfDay,
} from './crop-catalog.js';
import { GOAL_COINS, basketCount, basketValue } from './garden-state.js';
import { DAY_FORECAST, weatherOfDay } from './season-calendar.js';
import { drawMiniCrop } from './garden-renderer.js';
import { END_DAY_BUTTON, SEED_CARDS, TOOL_BUTTONS } from './canvas-input.js';

const INK = '#233C3A';
const PAPER = '#F5E9C9';
const PANEL = '#FDF6DD';
const LEAF = '#477C53';
const READY = '#FFF0A6';
const WATER_BLUE = '#7FB8D8';

const SEASON_COLORS = {
  spring: '#A3C96D',
  summer: '#F29A45',
  autumn: '#DDB74F',
  winter: '#88BBC8',
};

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || PANEL;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function label(ctx, text, x, y, size, color, align, weight) {
  ctx.fillStyle = color || INK;
  ctx.font = `${weight || 'bold'} ${size}px sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

// Coins panel: big total, goal line, best score.
export function drawCoinsPanel(ctx, run) {
  panel(ctx, 24, 18, 208, 124);
  label(ctx, 'COINS', 40, 48, 22, LEAF);
  label(ctx, String(run.coins), 40, 108, 52, INK, 'left', 'bold');
  label(ctx, `GOAL ${GOAL_COINS}`, 40, 132, 24, '#855E46');
  if (run.bestScore > 0) label(ctx, `BEST ${run.bestScore}`, 216, 48, 15, '#855E46', 'right');
}

// The 12-day season calendar: four named season bands, twelve day cells,
// today outlined, forecast icons under each day.
export function drawSeasonCalendar(ctx, run) {
  panel(ctx, 248, 18, 784, 124);
  const seasons = ['spring', 'summer', 'autumn', 'winter'];
  let cellX = 264;
  for (let s = 0; s < 4; s++) {
    const season = seasons[s];
    ctx.fillStyle = SEASON_COLORS[season];
    ctx.beginPath();
    ctx.roundRect(cellX, 30, 188, 26, 6);
    ctx.fill();
    label(ctx, SEASON_SHORT[season], cellX + 94, 50, 22, INK, 'center');
    cellX += 196;
  }
  for (let d = 1; d <= 12; d++) {
    const x = 264 + (d - 1) * 65;
    const isToday = d === run.day;
    const isPast = d < run.day;
    ctx.fillStyle = isToday ? READY : isPast ? '#E8DCC0' : PAPER;
    ctx.beginPath();
    ctx.roundRect(x, 64, 57, 66, 8);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = isToday ? 4 : 2;
    ctx.stroke();
    label(ctx, String(d), x + 28, 96, 30, INK, 'center');
    const weather = weatherOfDay(d);
    const icon = weather === 'rain' ? '☂' : weather === 'heat' ? '☀' : weather === 'drywind' ? '≋' : '·';
    label(ctx, icon, x + 28, 122, 20, '#855E46', 'center');
  }
}

// Day and weather panel, top right.
export function drawDayPanel(ctx, run) {
  panel(ctx, 1048, 18, 208, 124);
  label(ctx, `DAY ${run.day} / 12`, 1152, 56, 34, INK, 'center');
  label(ctx, SEASON_NAMES[seasonOfDay(run.day)], 1152, 92, 26, LEAF, 'center');
  label(ctx, DAY_FORECAST[run.day - 1].label, 1152, 124, 24, '#855E46', 'center');
}

// Tools panel: Seed / Water / Harvest, with keyboard hints 1 / 2 / 3.
export function drawToolsPanel(ctx, run) {
  panel(ctx, 24, 160, 208, 224);
  label(ctx, 'TOOLS', 40, 190, 22, LEAF);
  for (const button of TOOL_BUTTONS) {
    const selected = run.selectedTool === button.tool;
    ctx.fillStyle = selected ? READY : PAPER;
    ctx.beginPath();
    ctx.roundRect(button.x, button.y, button.w, button.h, 10);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = selected ? 4 : 2;
    ctx.stroke();
    label(ctx, button.label, button.x + 14, button.y + 30, 28, INK);
    label(ctx, button.hint, button.x + button.w - 16, button.y + 30, 20, '#855E46', 'right');
    label(ctx, button.sub, button.x + 14, button.y + 47, 15, '#855E46');
  }
}

// Watering can supply: 8 charge marks refilled each morning.
export function drawCanPanel(ctx, run) {
  panel(ctx, 24, 400, 208, 152);
  label(ctx, 'WATER', 40, 430, 22, LEAF);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i < run.waterCharges ? WATER_BLUE : 'rgba(35, 60, 58, 0.18)';
    ctx.beginPath();
    ctx.roundRect(40 + i * 21, 446, 15, 30, 5);
    ctx.fill();
  }
  label(ctx, `${run.waterCharges} / 8`, 40, 516, 40, INK);
  label(ctx, 'refills each morning', 40, 540, 18, '#855E46');
}

// Right panel: the season's favourite crop and its payout, plus the crow
// warning when a crow has marked a crop.
export function drawOfferPanel(ctx, run) {
  panel(ctx, 1048, 160, 208, 224);
  label(ctx, 'SEASON FAVOURITE', 1152, 190, 16, LEAF, 'center');
  const fav = CROP_TYPES.find((crop) => crop.favSeason === seasonOfDay(run.day));
  drawMiniCrop(ctx, fav, 1152, 268, 72);
  label(ctx, fav.name, 1152, 292, 24, INK, 'center');
  label(ctx, `${fav.favPrice} coins in ${SEASON_NAMES[seasonOfDay(run.day)]}`, 1152, 318, 20, '#855E46', 'center');
  label(ctx, `normally ${fav.basePrice}`, 1152, 342, 18, '#855E46', 'center');
  if (run.crowPlot >= 0) {
    ctx.fillStyle = '#F29A45';
    ctx.beginPath();
    ctx.roundRect(1053, 352, 198, 24, 6);
    ctx.fill();
    label(ctx, 'CROW: HARVEST IT!', 1152, 370, 16, '#FFFFFF', 'center');
  } else if (run.crowPlot === -2) {
    label(ctx, 'A crow watches…', 1152, 368, 18, '#855E46', 'center');
  }
}

// End Day button with the basket's sale preview.
export function drawEndDayButton(ctx, run) {
  const button = END_DAY_BUTTON;
  const value = basketValue(run);
  ctx.fillStyle = value > 0 ? READY : PAPER;
  ctx.beginPath();
  ctx.roundRect(button.x, button.y, button.w, button.h, 12);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  label(ctx, 'END DAY', 1152, 448, 36, INK, 'center');
  label(ctx, `BASKET +${value}`, 1152, 486, 28, value > 0 ? LEAF : '#855E46', 'center');
  label(ctx, 'Space', 1152, 516, 20, '#855E46', 'center');
  label(ctx, 'sells basket · grows crops', 1152, 540, 13, '#855E46', 'center');
}

// Seed inventory: five crop cards with counts and prices, selected outlined,
// plus a Buy button for the selected crop.
export function drawSeedInventory(ctx, run) {
  panel(ctx, 24, 584, 680, 112);
  label(ctx, 'SEEDS', 40, 612, 22, LEAF);
  for (let i = 0; i < CROP_TYPES.length; i++) {
    const crop = CROP_TYPES[i];
    const card = SEED_CARDS[i];
    const selected = run.selectedCrop === crop.id;
    ctx.fillStyle = selected ? READY : PAPER;
    ctx.beginPath();
    ctx.roundRect(card.x, card.y, card.w, card.h, 10);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = selected ? 4 : 2;
    ctx.stroke();
    label(ctx, crop.name.split(' ')[0], card.x + 8, card.y + 16, 12, '#855E46');
    label(ctx, `${crop.seedCost}c`, card.x + card.w - 8, card.y + 16, 13, '#855E46', 'right');
    drawMiniCrop(ctx, crop, card.x + 26, card.y + 58, 34);
    label(ctx, String(run.seeds[crop.id]), card.x + 50, card.y + 56, 26, INK);
  }
  const selected = CROP_BY_ID[run.selectedCrop];
  ctx.fillStyle = run.coins >= selected.seedCost ? LEAF : '#B9A98A';
  ctx.beginPath();
  ctx.roundRect(596, 620, 92, 56, 10);
  ctx.fill();
  label(ctx, `BUY +1`, 642, 644, 22, '#FFFFFF', 'center');
  label(ctx, `${selected.seedCost} coins`, 642, 666, 16, '#FFFFFF', 'center');
}

// Harvest inventory: the basket, with per-crop counts and the sale preview.
export function drawHarvestInventory(ctx, run) {
  panel(ctx, 720, 584, 536, 112);
  label(ctx, 'HARVEST', 736, 612, 22, LEAF);
  const total = basketCount(run);
  label(ctx, `BASKET ${total}`, 736, 648, 30, INK);
  label(ctx, `sells for +${basketValue(run)} today`, 736, 676, 20, '#855E46');
  let x = 920;
  for (const crop of CROP_TYPES) {
    drawMiniCrop(ctx, crop, x, 652, 40);
    label(ctx, String(run.basket[crop.id]), x + 26, 660, 30, INK);
    x += 66;
  }
}

// Dusk receipt overlay: what the day sold, grew and left thirsty.
export function drawDuskReceipt(ctx, run) {
  const receipt = run.duskReceipt;
  if (!receipt) return;
  ctx.fillStyle = 'rgba(35, 60, 58, 0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 348, 206, 584, 294, PAPER);
  label(ctx, `DAY ${receipt.day} DONE`, 640, 258, 40, INK, 'center');
  const parts = [`Sold +${receipt.sold}`, `${receipt.grew} grew`, `${receipt.thirsty} thirsty`];
  if (receipt.lostToCrow > 0) parts.push('crow took 1');
  label(ctx, parts.join(' · '), 640, 310, 30, LEAF, 'center');
  if (receipt.finalSold > 0) label(ctx, `Final harvest +${receipt.finalSold}`, 640, 348, 26, INK, 'center');
  label(ctx, `Day ${run.day} of 12 — ${SEASON_NAMES[seasonOfDay(run.day)]}, ${DAY_FORECAST[run.day - 1].label}`, 640, 388, 24, '#855E46', 'center');
  label(ctx, 'Click or press Space to keep gardening', 640, 448, 24, INK, 'center');
}

// Final ledger overlay: the actual final score, per-crop sales, verdict.
export function drawFinalLedger(ctx, run) {
  ctx.fillStyle = 'rgba(35, 60, 58, 0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 348, 206, 584, 294, PAPER);
  const flourished = run.finalScore >= GOAL_COINS;
  label(ctx, flourished ? 'GARDEN FLOURISHED' : 'TRY ANOTHER SEASON', 640, 258, 36, flourished ? LEAF : '#855E46', 'center');
  label(ctx, `${run.finalScore} coins`, 640, 322, 56, INK, 'center');
  label(ctx, `goal ${GOAL_COINS} · sold ${run.totalSold} in all`, 640, 358, 24, '#855E46', 'center');
  let x = 420;
  for (const crop of CROP_TYPES) {
    const earned = run.salesByCrop[crop.id];
    if (earned <= 0) continue;
    drawMiniCrop(ctx, crop, x, 404, 36);
    label(ctx, `+${earned}`, x + 22, 410, 22, INK);
    x += 88;
  }
  ctx.fillStyle = LEAF;
  ctx.beginPath();
  ctx.roundRect(540, 430, 200, 52, 10);
  ctx.fill();
  label(ctx, 'RESTART  (R)', 640, 464, 26, '#FFFFFF', 'center');
}

// Title screen overlay.
export function drawTitleScreen(ctx, run) {
  ctx.fillStyle = 'rgba(35, 60, 58, 0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 150, 700, 420, PAPER);
  label(ctx, 'DEWLOOM', 640, 250, 72, INK, 'center');
  label(ctx, 'A L M A N A C', 640, 300, 36, LEAF, 'center');
  label(ctx, 'Twelve plots. Twelve days. Four seasons.', 640, 348, 26, INK, 'center');
  label(ctx, 'Plant, water, harvest — sell in the season that pays.', 640, 386, 24, '#855E46', 'center');
  label(ctx, 'Click a seed, click a plot. 1 / 2 / 3 switch tools.', 640, 420, 22, '#855E46', 'center');
  ctx.fillStyle = LEAF;
  ctx.beginPath();
  ctx.roundRect(520, 450, 240, 64, 12);
  ctx.fill();
  label(ctx, 'START GARDENING', 640, 492, 28, '#FFFFFF', 'center');
  label(ctx, `Best score: ${run.bestScore || '—'}`, 640, 548, 22, '#855E46', 'center');
}
