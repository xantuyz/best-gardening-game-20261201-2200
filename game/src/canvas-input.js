// Canvas input for Dewloom Almanac: mouse clicks, pointer tracking and the
// keyboard, all mapped onto the fixed 1280x720 logical grid. The button
// rectangles live here so the renderer and the click handler can never drift
// apart.
import { CROP_TYPES } from './crop-catalog.js';
import { plotRect } from './garden-state.js';

export const TOOL_BUTTONS = [
  { tool: 'seed', label: 'Seed', hint: '1', sub: 'plant a seed', x: 40, y: 200, w: 176, h: 52 },
  { tool: 'water', label: 'Water', hint: '2', sub: 'moisten soil', x: 40, y: 260, w: 176, h: 52 },
  { tool: 'harvest', label: 'Harvest', hint: '3', sub: 'pick a ready crop', x: 40, y: 320, w: 176, h: 52 },
];

export const SEED_CARDS = CROP_TYPES.map((crop, i) => ({
  crop: crop.id,
  x: 108 + i * 96,
  y: 620,
  w: 88,
  h: 64,
}));

export const BUY_BUTTON = { x: 596, y: 620, w: 92, h: 56 };

export const END_DAY_BUTTON = { x: 1048, y: 400, w: 208, h: 152 };

export const TITLE_BUTTON = { x: 520, y: 450, w: 240, h: 64 };

export const RESTART_BUTTON = { x: 540, y: 430, w: 200, h: 52 };

function inside(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

// Which planting site, if any, sits under a logical point.
export function findPlotAtPoint(x, y) {
  for (let i = 0; i < 12; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

// Which HUD button, if any, sits under a logical point. Returns a small
// action descriptor the game loop can act on.
export function findHudButtonAtPoint(x, y, screen) {
  if (screen === 'title' && inside(x, y, TITLE_BUTTON)) return { kind: 'play' };
  if (screen === 'over' && inside(x, y, RESTART_BUTTON)) return { kind: 'restart' };
  if (screen === 'dusk') return { kind: 'continue' };
  if (screen !== 'play') return null;
  for (const button of TOOL_BUTTONS) {
    if (inside(x, y, button)) return { kind: 'tool', tool: button.tool };
  }
  if (inside(x, y, END_DAY_BUTTON)) return { kind: 'endday' };
  if (inside(x, y, BUY_BUTTON)) return { kind: 'buy' };
  for (const card of SEED_CARDS) {
    if (inside(x, y, card)) return { kind: 'seed', crop: card.crop };
  }
  return null;
}

// Convert a mouse event to logical canvas coordinates (the canvas is scaled
// to fit the window, so client pixels are not game pixels).
export function eventToGardenPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}

// Wire mouse and keyboard to the game. `actions` carries the callbacks the
// main loop provides: onTool, onSeed, onBuy, onPlot, onEndDay, onPlay,
// onContinue, onRestart and onPointer.
export function bindGardenControls(canvas, run, actions) {
  canvas.addEventListener('mousemove', (event) => {
    const point = eventToGardenPoint(canvas, event);
    run.pointer = point;
    if (actions.onPointer) actions.onPointer(point);
  });
  canvas.addEventListener('mouseleave', () => {
    run.pointer = null;
  });
  canvas.addEventListener('click', (event) => {
    const point = eventToGardenPoint(canvas, event);
    const button = findHudButtonAtPoint(point.x, point.y, run.screen);
    if (button) {
      if (button.kind === 'play' && actions.onPlay) actions.onPlay();
      else if (button.kind === 'restart' && actions.onRestart) actions.onRestart();
      else if (button.kind === 'continue' && actions.onContinue) actions.onContinue();
      else if (button.kind === 'tool' && actions.onTool) actions.onTool(button.tool);
      else if (button.kind === 'seed' && actions.onSeed) actions.onSeed(button.crop);
      else if (button.kind === 'buy' && actions.onBuy) actions.onBuy();
      else if (button.kind === 'endday' && actions.onEndDay) actions.onEndDay();
      return;
    }
    if (run.screen !== 'play') return;
    const plotIndex = findPlotAtPoint(point.x, point.y);
    if (plotIndex >= 0 && actions.onPlot) actions.onPlot(plotIndex);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (run.screen === 'title' && (event.key === ' ' || event.key === 'Enter')) {
      if (actions.onPlay) actions.onPlay();
      return;
    }
    if (run.screen === 'dusk' && (event.key === ' ' || event.key === 'Enter')) {
      if (actions.onContinue) actions.onContinue();
      return;
    }
    if (run.screen === 'over' && (event.key === 'r' || event.key === 'R')) {
      if (actions.onRestart) actions.onRestart();
      return;
    }
    if (run.screen !== 'play') return;
    if (event.key === '1' && actions.onTool) actions.onTool('seed');
    else if (event.key === '2' && actions.onTool) actions.onTool('water');
    else if (event.key === '3' && actions.onTool) actions.onTool('harvest');
    else if (event.key === ' ' && actions.onEndDay) {
      event.preventDefault();
      actions.onEndDay();
    }
  });
}
