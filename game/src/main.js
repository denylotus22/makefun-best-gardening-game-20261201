// Thistledown Garden — bootstrap and game loop.
// One clear job: size the canvas, wire input and sound to the state, run
// the animation frames, and honour ?shot=<name>&seed=<n> for screenshots.

import { VIEW_H, VIEW_W } from './config.js';
import { drawGame, plotCenter, updateEffects } from './render.js';
import { createGame, loadBest } from './state.js';
import { createInput } from './input.js';
import { buildShot } from './shots.js';
import { SoundFX } from './audio.js';
import * as garden from './garden.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') || '7', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 7;

// Screenshot scenes are built by playing the game's own rules.
const game = shotName ? buildShot(shotName, seed) : createGame(seed);
game.best = loadBest();

// The garden rules ask render.js where a bed sits on screen.
garden.plotCenter.impl = plotCenter;

const sfx = new SoundFX();

function startGame() {
  // Reset in place: input handlers hold this same object.
  const fresh = createGame(seed);
  for (const key of Object.keys(game)) delete game[key];
  Object.assign(game, fresh);
  game.best = loadBest();
  game.phase = 'play';
  garden.setMessage(game, 'Day 1 — plant your first seeds, then water them!');
  sfx.ensure();
}

function restart() {
  startGame();
}

const input = createInput(game, canvas, sfx, { startGame, restart });

let last = performance.now();
let announced = '';

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateEffects(game, dt);
  // Scale the fixed 1280x800 view to the window, keeping aspect.
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  const w = Math.floor(VIEW_W * scale);
  const h = Math.floor(VIEW_H * scale);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawGame(ctx, game, input.mouse);
  const status = `Day ${game.day}, score ${game.score}, ${game.hearts} hearts, ${game.energy} energy. ${game.message}`;
  if (status !== announced) {
    announced = status;
    if (statusEl) statusEl.textContent = status;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Expose the live state for play-testing and debugging.
window.thistledown = {
  get game() { return game; },
  startGame,
  restart,
};
