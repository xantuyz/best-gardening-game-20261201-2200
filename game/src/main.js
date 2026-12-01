// Main loop for Dewloom Almanac: boot, fixed-step frame loop, screens
// (title / play / dusk receipt / final ledger), particles and the ?shot=
// staging hook the screenshots use.
import { CROP_BY_ID } from './crop-catalog.js';
import { GARDEN_HEIGHT, GARDEN_WIDTH, createGardenRun, plotRect } from './garden-state.js';
import {
  buySelectedSeed,
  harvestReadyCrop,
  plantSelectedSeed,
  waterGardenPlot,
} from './gardening-actions.js';
import { settleGardenDay } from './season-calendar.js';
import { bindGardenControls } from './canvas-input.js';
import { drawGardenScene } from './garden-renderer.js';
import {
  drawCanPanel,
  drawCoinsPanel,
  drawDayPanel,
  drawDuskReceipt,
  drawEndDayButton,
  drawFinalLedger,
  drawHarvestInventory,
  drawOfferPanel,
  drawSeasonCalendar,
  drawSeedInventory,
  drawTitleScreen,
  drawToolsPanel,
} from './hud-renderer.js';
import { playGardenTone } from './audio.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'dewloom-almanac-best';

function loadBestScore() {
  try {
    const stored = window.localStorage.getItem(BEST_KEY);
    const value = stored === null ? 0 : Number(stored);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Best score is a nicety; a blocked storage must never stop the game.
  }
}

function spawnParticles(run, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    run.particles.push({
      x: x + (Math.random() - 0.5) * 30,
      y: y + (Math.random() - 0.5) * 12,
      vx: (Math.random() - 0.5) * 60,
      vy: -30 - Math.random() * 50,
      life: 0.6,
      maxLife: 0.6,
      color,
      size: 3 + Math.random() * 3,
    });
  }
  if (run.particles.length > 120) run.particles.splice(0, run.particles.length - 120);
}

function spawnFloater(run, x, y, text, color) {
  run.floaters.push({ x, y, text, life: 1.1, maxLife: 1.1, color: color || '#233C3A' });
  if (run.floaters.length > 12) run.floaters.shift();
}

// Start the garden game on a canvas. ?shot=<name>&seed=<n> stages a
// screenshot scene instead of the title screen.
export function startGardenGame(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = GARDEN_WIDTH;
  canvas.height = GARDEN_HEIGHT;
  const run = createGardenRun();
  run.bestScore = loadBestScore();

  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const shotSeed = Number(params.get('seed') || '1');
  let shotReport = null;
  if (shotName) {
    shotReport = stageShot(run, shotName, Number.isFinite(shotSeed) ? shotSeed : 1);
    if (run.screen === 'title') run.screen = 'play';
  }

  function restartRun() {
    const fresh = createGardenRun();
    fresh.bestScore = run.bestScore;
    Object.assign(run, fresh);
    run.screen = 'play';
    playGardenTone('click');
  }

  bindGardenControls(canvas, run, {
    onTool(tool) {
      run.selectedTool = tool;
      playGardenTone('click');
    },
    onSeed(crop) {
      run.selectedCrop = crop;
      run.selectedTool = 'seed';
      playGardenTone('click');
    },
    onBuy() {
      if (buySelectedSeed(run)) {
        playGardenTone('sell');
      } else {
        playGardenTone('error');
      }
    },
    onPlot(plotIndex) {
      const plot = run.plots[plotIndex];
      const rect = plotRect(plotIndex);
      if (run.selectedTool === 'seed') {
        if (plantSelectedSeed(run, plotIndex)) {
          playGardenTone('plant');
          spawnParticles(run, rect.cx, rect.baseY - 20, '#A3C96D', 8);
        } else {
          playGardenTone('error');
        }
      } else if (run.selectedTool === 'water') {
        if (waterGardenPlot(run, plotIndex)) {
          playGardenTone('water');
          run.wateringFx = 1;
          spawnParticles(run, rect.cx, rect.baseY - 10, '#7FB8D8', 10);
        } else {
          playGardenTone('error');
        }
      } else if (run.selectedTool === 'harvest') {
        const cropId = plot.crop;
        if (harvestReadyCrop(run, plotIndex)) {
          playGardenTone('harvest');
          spawnParticles(run, rect.cx, rect.baseY - 40, '#FFF0A6', 10);
          spawnFloater(run, rect.cx, rect.baseY - 70, `+1 ${CROP_BY_ID[cropId].name}`, '#477C53');
          if (run.crowGone) spawnFloater(run, rect.cx, rect.baseY - 100, 'The crow flies off!', '#855E46');
        } else {
          playGardenTone('error');
        }
      }
    },
    onEndDay() {
      const receipt = settleGardenDay(run);
      playGardenTone('endday');
      if (run.screen === 'over') {
        if (run.finalScore > run.bestScore) {
          run.bestScore = run.finalScore;
          saveBestScore(run.finalScore);
        }
        playGardenTone('sell');
      } else {
        spawnFloater(run, 1152, 380, `Sold +${receipt.sold}`, '#477C53');
      }
    },
    onPlay() {
      run.screen = 'play';
      playGardenTone('click');
    },
    onContinue() {
      run.screen = 'play';
      playGardenTone('click');
    },
    onRestart() {
      restartRun();
    },
    onPointer() {
      canvas.style.cursor = run.selectedTool === 'water' ? 'none' : 'default';
    },
  });

  let lastTime = performance.now();
  let paints = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    for (const particle of run.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 120 * dt;
      particle.life -= dt;
    }
    run.particles = run.particles.filter((p) => p.life > 0);
    for (const floater of run.floaters) {
      floater.y -= 28 * dt;
      floater.life -= dt;
    }
    run.floaters = run.floaters.filter((f) => f.life > 0);
    if (!run.shotMode && run.wateringFx > 0) run.wateringFx -= dt * 2.5;

    drawGardenScene(ctx, run, now);
    drawCoinsPanel(ctx, run);
    drawSeasonCalendar(ctx, run);
    drawDayPanel(ctx, run);
    drawToolsPanel(ctx, run);
    drawCanPanel(ctx, run);
    drawOfferPanel(ctx, run);
    drawEndDayButton(ctx, run);
    drawSeedInventory(ctx, run);
    drawHarvestInventory(ctx, run);
    if (run.screen === 'title') drawTitleScreen(ctx, run);
    if (run.screen === 'dusk') drawDuskReceipt(ctx, run);
    if (run.screen === 'over') drawFinalLedger(ctx, run);

    paints += 1;
    if (shotName && paints >= 2 && !window.__shotReady) {
      window.__shotReady = true;
      window.__shotReport = shotReport;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return run;
}

const canvas = document.getElementById('game');
if (canvas) startGardenGame(canvas);
