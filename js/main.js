/**
 * EXTREME RACING 3D - Application Entry Point
 */
import { SoundEngine } from './audio.js';
import { UIController } from './ui.js';
import { ExtremeRacingGame } from './game.js';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  const audio = new SoundEngine();
  const ui = new UIController(audio);
  const game = new ExtremeRacingGame(canvas, audio, ui);
  ui.attachGame(game);
});
