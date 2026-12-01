// Garden renderer for Dewloom Almanac: the glasshouse scene, the four beds,
// the five crops in four growth stages each, the crow, the weather and the
// watering can held in a gloved hand. All art is canvas primitives in the
// game's own palette; every crop is recognised by its silhouette, not only
// by its colour.
import { CROP_BY_ID, getCropVisualStage, seasonOfDay } from './crop-catalog.js';
import { GARDEN_BEDS, plotRect } from './garden-state.js';
import { weatherOfDay } from './season-calendar.js';

const INK = '#233C3A';
const PAPER = '#F5E9C9';
const GLASS = '#C6DED7';
const PATH = '#D3C4A1';
const BED_BORDER = '#855E46';
const SOIL_DRY = '#8A6248';
const SOIL_WET = '#6B4E38';
const LEAF = '#477C53';
const LEAF_LIGHT = '#A3C96D';
const READY = '#FFF0A6';
const WATER_BLUE = '#7FB8D8';

const SEASON_TINTS = {
  spring: 'rgba(163, 201, 109, 0.10)',
  summer: 'rgba(242, 154, 69, 0.10)',
  autumn: 'rgba(221, 183, 79, 0.12)',
  winter: 'rgba(136, 187, 200, 0.14)',
};

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leafShape(ctx, x, y, angle, length, width, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.5, -width, length, 0);
  ctx.quadraticCurveTo(length * 0.5, width, 0, 0);
  ctx.fill();
  ctx.restore();
}

function sparkle(ctx, x, y, size, time) {
  const pulse = 0.7 + 0.3 * Math.sin(time / 240 + x);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = READY;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.fill();
  ctx.restore();
}

// One small crop icon for the HUD inventories, drawn at the ready stage.
export function drawMiniCrop(ctx, crop, x, y, size) {
  drawCropAtStage(ctx, crop, 3, x, y, size / 96);
}

// A crop at one of four visual stages, standing on the soil line baseY.
// scale 1 fills about 90 wide by 110 tall. Silhouettes differ per crop:
// radish a round bulb, pea a fan of leaves with pods, bell an upright stem
// with hanging bells, root a golden spike with a burgundy crown, crown a low
// blue rosette with a tall ivory spike.
export function drawCropAtStage(ctx, crop, stage, x, baseY, scale) {
  const s = scale;
  ctx.save();
  ctx.lineWidth = 2.5 * s;
  ctx.strokeStyle = INK;
  const grow = [0.32, 0.58, 0.85, 1][stage];
  if (crop.id === 'radish') {
    leafShape(ctx, x - 4 * s, baseY - 34 * s * grow, -0.9, 30 * s * grow, 9 * s, LEAF);
    leafShape(ctx, x + 4 * s, baseY - 34 * s * grow, -2.2, 30 * s * grow, 9 * s, LEAF_LIGHT);
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, x, baseY - 14 * s * grow, 20 * s * grow, 17 * s * grow);
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.ellipse(x, baseY - 14 * s * grow, 20 * s * grow, 17 * s * grow, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PAPER;
    ellipse(ctx, x - 7 * s, baseY - 20 * s * grow, 4 * s, 3 * s);
  } else if (crop.id === 'pea') {
    for (const angle of [-1.2, -0.6, 0, 0.6, 1.2]) {
      leafShape(ctx, x, baseY - 8 * s, angle - Math.PI / 2, 52 * s * grow, 13 * s, angle === 0 ? LEAF_LIGHT : LEAF);
    }
    const pods = stage === 0 ? 0 : stage === 1 ? 1 : stage === 2 ? 2 : 3;
    for (let i = 0; i < pods; i++) {
      const px = x + (i - 1) * 22 * s;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(px, baseY - 30 * s * grow - i * 6 * s, 8 * s, 14 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (crop.id === 'bell') {
    ctx.strokeStyle = LEAF;
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x, baseY - 62 * s * grow);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, baseY - 30 * s * grow);
    ctx.lineTo(x - 18 * s, baseY - 44 * s * grow);
    ctx.moveTo(x, baseY - 38 * s * grow);
    ctx.lineTo(x + 18 * s, baseY - 52 * s * grow);
    ctx.stroke();
    leafShape(ctx, x, baseY - 62 * s * grow, -0.7, 22 * s * grow, 8 * s, LEAF_LIGHT);
    leafShape(ctx, x, baseY - 62 * s * grow, -2.4, 22 * s * grow, 8 * s, LEAF);
    const bells = stage === 0 ? 0 : stage === 1 ? 1 : stage === 2 ? 2 : 3;
    const bellSpots = [[-18, -34], [18, -42], [0, -56]];
    for (let i = 0; i < bells; i++) {
      const [bx, by] = bellSpots[i];
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(x + bx * s - 9 * s, baseY + by * s * grow);
      ctx.quadraticCurveTo(x + bx * s, baseY + (by - 18) * s * grow, x + bx * s + 9 * s, baseY + by * s * grow);
      ctx.quadraticCurveTo(x + bx * s, baseY + (by + 8) * s * grow, x + bx * s - 9 * s, baseY + by * s * grow);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2 * s;
      ctx.stroke();
    }
  } else if (crop.id === 'root') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(x, baseY - 58 * s * grow);
    ctx.lineTo(x + 13 * s, baseY - 6 * s);
    ctx.lineTo(x - 13 * s, baseY - 6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    ctx.fillStyle = '#DDB74F';
    ctx.beginPath();
    ctx.moveTo(x, baseY - 58 * s * grow);
    ctx.lineTo(x + 6 * s, baseY - 30 * s);
    ctx.lineTo(x - 6 * s, baseY - 30 * s);
    ctx.closePath();
    ctx.fill();
    leafShape(ctx, x - 3 * s, baseY - 56 * s * grow, -1.1, 24 * s * grow, 8 * s, crop.leaf);
    leafShape(ctx, x + 3 * s, baseY - 56 * s * grow, -2.0, 24 * s * grow, 8 * s, '#9A4A5E');
    leafShape(ctx, x, baseY - 58 * s * grow, -1.57, 26 * s * grow, 8 * s, crop.leaf);
  } else if (crop.id === 'crown') {
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = i % 2 === 0 ? crop.fruit : '#6FA8B8';
      ellipse(ctx, x + Math.cos(angle) * 16 * s * grow, baseY - 12 * s - Math.sin(angle) * 8 * s * grow, 12 * s * grow, 8 * s * grow);
    }
    ctx.fillStyle = '#F5E9C9';
    ctx.beginPath();
    ctx.moveTo(x, baseY - 66 * s * grow);
    ctx.lineTo(x + 9 * s, baseY - 18 * s);
    ctx.lineTo(x - 9 * s, baseY - 18 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    ctx.fillStyle = '#DDB74F';
    ellipse(ctx, x, baseY - 24 * s, 4 * s, 4 * s);
  }
  if (stage === 3) {
    sparkle(ctx, x + 26 * s, baseY - 62 * s, 7 * s, 0);
    ctx.fillStyle = '#8A6D3B';
    ctx.fillRect(x + 22 * s, baseY - 12 * s, 16 * s, 10 * s);
    ctx.fillStyle = LEAF;
    ctx.fillRect(x + 22 * s, baseY - 16 * s, 16 * s, 5 * s);
  }
  ctx.restore();
}

function drawCrow(ctx, x, y, scale, time) {
  const bob = Math.sin(time / 500) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#1E2A28';
  ellipse(ctx, 0, 0, 22, 15);
  ctx.beginPath();
  ctx.arc(16, -12, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F29A45';
  ctx.beginPath();
  ctx.moveTo(24, -14);
  ctx.lineTo(34, -10);
  ctx.lineTo(24, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#F5E9C9';
  ellipse(ctx, 19, -14, 2.5, 2.5);
  ctx.fillStyle = '#2C3E3A';
  ctx.beginPath();
  ctx.ellipse(-4, -4, 16, 7, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1E2A28';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6, 13);
  ctx.lineTo(-8, 22);
  ctx.moveTo(4, 13);
  ctx.lineTo(4, 22);
  ctx.stroke();
  ctx.restore();
}

// The watering can held in a cream gloved hand, drawn at the pointer. When
// pouring it tilts and a droplet arc falls from the spout to the soil.
export function drawHeldWateringCan(ctx, x, y, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pouring ? -0.35 : -0.08);
  // Cream gloved hand: cuff and palm behind the can, fingers wrapped over
  // the handle in front, so the hand reads clearly at 1280x720.
  ctx.fillStyle = '#F5E9C9';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-66, -2, 20, 24, 6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-52, -10, 30, 32, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#5E8FA3';
  ctx.beginPath();
  ctx.roundRect(-34, -16, 62, 42, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#477C53';
  ctx.beginPath();
  ctx.roundRect(-34, -16, 62, 12, 6);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(28, -2);
  ctx.lineTo(52, -14);
  ctx.lineTo(58, -8);
  ctx.lineTo(34, 4);
  ctx.closePath();
  ctx.fillStyle = '#5E8FA3';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(52, -16, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#7FB8D8';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-34, 2, 10, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  // Fingers wrapped over the handle, thumb resting on the can.
  ctx.fillStyle = '#F5E9C9';
  for (const fy of [-4, 4, 12]) {
    ctx.beginPath();
    ctx.arc(-38, fy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(-22, -14, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  if (pouring) {
    ctx.fillStyle = WATER_BLUE;
    for (let i = 0; i < 6; i++) {
      const t = i / 6;
      const dx = 58 + t * 26;
      const dy = -8 + t * t * 78;
      ellipse(ctx, x + dx, y + dy, 3.5, 4.5);
    }
  }
}

function drawWeather(ctx, run, time) {
  const weather = weatherOfDay(run.day);
  if (weather === 'rain') {
    ctx.save();
    ctx.strokeStyle = 'rgba(127, 184, 216, 0.75)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const rx = ((i * 97 + (time / 14) % 140) % 1280);
      const ry = (i * 173 + time / 6) % 720;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 18);
      ctx.stroke();
    }
    ctx.restore();
  } else if (weather === 'heat') {
    ctx.save();
    ctx.fillStyle = 'rgba(242, 154, 69, 0.08)';
    ctx.fillRect(248, 160, 784, 408);
    ctx.strokeStyle = 'rgba(242, 154, 69, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const wy = 520 + i * 14 + Math.sin(time / 300 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(280 + i * 40, wy);
      ctx.quadraticCurveTo(400 + i * 60, wy - 8, 520 + i * 40, wy);
      ctx.stroke();
    }
    ctx.restore();
  } else if (weather === 'drywind') {
    ctx.save();
    ctx.fillStyle = 'rgba(245, 233, 201, 0.8)';
    for (let i = 0; i < 8; i++) {
      const lx = (i * 211 + time / 9) % 1400 - 60;
      const ly = 200 + i * 53;
      leafShape(ctx, lx, ly, 0.4 + Math.sin(time / 400 + i), 18, 6, '#D8C98F');
    }
    ctx.restore();
  }
}

// The whole garden scene: glasshouse backdrop, beds, crops, moisture pips,
// crow, weather and particles. HUD panels are drawn by hud-renderer.
export function drawGardenScene(ctx, run, time) {
  ctx.fillStyle = GLASS;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = SEASON_TINTS[seasonOfDay(run.day)];
  ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  ctx.strokeStyle = 'rgba(35, 60, 58, 0.18)';
  ctx.lineWidth = 10;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(160 + i * 240, 720, 300, Math.PI, 0);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(71, 124, 83, 0.16)';
  for (let i = 0; i < 9; i++) {
    leafShape(ctx, 60 + i * 150, 700, -0.5 - (i % 3) * 0.4, 60, 18, 'rgba(71, 124, 83, 0.16)');
  }
  ctx.restore();
  ctx.fillStyle = PATH;
  ctx.fillRect(248, 160, 784, 408);
  ctx.fillStyle = 'rgba(35, 60, 58, 0.10)';
  ctx.fillRect(248, 160, 784, 10);

  for (let b = 0; b < 4; b++) {
    const bed = GARDEN_BEDS[b];
    ctx.fillStyle = BED_BORDER;
    ctx.beginPath();
    ctx.roundRect(bed.x - 6, bed.y - 6, bed.w + 12, bed.h + 12, 10);
    ctx.fill();
    ctx.fillStyle = SOIL_DRY;
    ctx.beginPath();
    ctx.roundRect(bed.x, bed.y, bed.w, bed.h, 8);
    ctx.fill();
  }

  for (let i = 0; i < run.plots.length; i++) {
    const plot = run.plots[i];
    const r = plotRect(i);
    ctx.fillStyle = plot.moisture > 0 ? SOIL_WET : SOIL_DRY;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(35, 60, 58, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (plot.crowMarked) {
      ctx.save();
      ctx.strokeStyle = '#F29A45';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
      ctx.stroke();
      ctx.fillStyle = '#F29A45';
      ctx.beginPath();
      ctx.moveTo(r.cx - 10, r.y - 16);
      ctx.lineTo(r.cx + 10, r.y - 16);
      ctx.lineTo(r.cx, r.y - 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (plot.crop !== null) {
      const crop = CROP_BY_ID[plot.crop];
      const stage = getCropVisualStage(plot.progress, crop.steps);
      drawCropAtStage(ctx, crop, stage, r.cx, r.baseY, 0.92);
      if (stage === 3) {
        ctx.save();
        ctx.fillStyle = INK;
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('READY', r.cx, r.y + 18);
        ctx.restore();
      }
    }
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < plot.moisture ? WATER_BLUE : 'rgba(245, 233, 201, 0.35)';
      ellipse(ctx, r.cx - 16 + p * 16, r.baseY + 8, 5, 5);
    }
  }

  if (run.crowPlot >= 0) {
    const r = plotRect(run.crowPlot);
    drawCrow(ctx, r.cx + 30, r.y - 34, 0.9, time);
  } else if (run.crowPlot === -2) {
    drawCrow(ctx, 1200, 560, 0.8, time);
  }

  drawWeather(ctx, run, time);

  for (const particle of run.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ellipse(ctx, particle.x, particle.y, particle.size, particle.size);
    ctx.restore();
  }
  for (const floater of run.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, floater.life / floater.maxLife);
    ctx.fillStyle = floater.color;
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(floater.text, floater.x, floater.y);
    ctx.restore();
  }

  if (run.selectedTool === 'water' && run.pointer) {
    drawHeldWateringCan(ctx, run.pointer.x, run.pointer.y, run.wateringFx > 0);
  } else if (run.pointer && run.screen === 'play') {
    ctx.save();
    ctx.strokeStyle = 'rgba(35, 60, 58, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(run.pointer.x, run.pointer.y, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
