// Thistledown Garden — input.
// One clear job: translate mouse and keyboard into game actions, and keep
// the hover/keyboard cursor positions the renderer highlights.

import { CROP_ORDER } from './config.js';
import { applyTool, buySeeds, endDay, setMessage } from './garden.js';
import { plotAtPoint } from './render.js';

export function createInput(game, canvas, sfx, actions) {
  const input = {
    mouse: { x: -1, y: -1 },
    down: false,
  };

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 800,
    };
  }

  function clickAt(x, y) {
    // Overlays first: title / day-end / game-over swallow the click.
    if (game.phase === 'title') {
      actions.startGame();
      return;
    }
    if (game.phase === 'dayend') {
      game.phase = 'play';
      setMessage(game, `Day ${game.day} — tend your garden!`);
      return;
    }
    if (game.phase === 'over') return;
    // End Day button, right panel.
    if (x >= 1092 && x <= 1260 && y >= 684 && y <= 728) {
      endDay(game, sfx);
      return;
    }
    // Seed packets, left panel: click one to pick it up.
    // (Cards start at y=410 in render.js, 62px apart, 54px tall.)
    const leftX0 = 16;
    const leftX1 = 188;
    if (x >= leftX0 && x <= leftX1 && y >= 410 && y <= 410 + 4 * 62) {
      const i = Math.floor((y - 410) / 62);
      if (i >= 0 && i < CROP_ORDER.length) {
        game.selectedSeed = CROP_ORDER[i];
        game.tool = `seed:${CROP_ORDER[i]}`;
        setMessage(game, `${CROP_ORDER[i]} seeds in hand — click a bed to plant.`);
        return;
      }
    }
    // Tool cards, left panel.
    if (x >= 16 && x <= 188) {
      const tools = ['water', 'harvest', 'shovel', 'compost'];
      const ty = y - 138;
      if (ty >= 0 && ty < 4 * 50) {
        const i = Math.floor(ty / 50);
        game.tool = tools[i];
        setMessage(game, `Tool in hand: ${tools[i]}.`);
        return;
      }
    }
    // A garden bed.
    const index = plotAtPoint(game, x, y);
    if (index >= 0) {
      game.cursor = index;
      applyTool(game, index, sfx);
    }
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toGameCoords(event);
    input.mouse = p;
    if (game.phase === 'play') game.hover = plotAtPoint(game, p.x, p.y);
  });

  canvas.addEventListener('mouseleave', () => {
    input.mouse = { x: -1, y: -1 };
    game.hover = -1;
  });

  canvas.addEventListener('click', (event) => {
    const p = toGameCoords(event);
    input.mouse = p;
    clickAt(p.x, p.y);
  });

  function selectSeed(i) {
    game.selectedSeed = CROP_ORDER[i];
    game.tool = `seed:${CROP_ORDER[i]}`;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (game.phase === 'title' && (key === 'enter' || key === ' ')) {
      actions.startGame();
      event.preventDefault();
      return;
    }
    if (game.phase === 'dayend' && (key === ' ' || key === 'enter')) {
      game.phase = 'play';
      setMessage(game, `Day ${game.day} — tend your garden!`);
      event.preventDefault();
      return;
    }
    if (game.phase === 'over' && key === 'r') {
      actions.restart();
      return;
    }
    if (game.phase !== 'play') return;
    if (key >= '1' && key <= '4') selectSeed(Number(key) - 1);
    else if (key === '5' || key === 'w') game.tool = 'water';
    else if (key === '6' || key === 'h') game.tool = 'harvest';
    else if (key === 'x') game.tool = 'shovel';
    else if (key === 'c') game.tool = 'compost';
    else if (key === 'b') buySeeds(game, sfx);
    else if (key === 'm') {
      game.muted = sfx.toggleMute();
      setMessage(game, game.muted ? 'Sound off.' : 'Sound on.');
    } else if (key === 'r') actions.restart();
    else if (key === ' ') {
      endDay(game, sfx);
      event.preventDefault();
    } else if (key === 'arrowleft' || key === 'arrowright' || key === 'arrowup' || key === 'arrowdown') {
      const col = game.cursor % 6;
      const row = Math.floor(game.cursor / 6);
      let nc = col;
      let nr = row;
      if (key === 'arrowleft') nc = Math.max(0, col - 1);
      if (key === 'arrowright') nc = Math.min(5, col + 1);
      if (key === 'arrowup') nr = Math.max(0, row - 1);
      if (key === 'arrowdown') nr = Math.min(3, row + 1);
      game.cursor = nr * 6 + nc;
      game.hover = game.cursor;
      event.preventDefault();
    } else if (key === 'enter') {
      applyTool(game, game.cursor, sfx);
    }
  });

  return input;
}
