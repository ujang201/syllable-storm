// main.js — bootstrap for Syllable Storm: canvas setup, the game loop, and
// the ?shot= hook that freezes a deterministic state for screenshots.
import { Game, W, H } from "./game.js";
import { SoundBank } from "./audio.js";
import { Input } from "./input.js";
import { render } from "./render.js";
import { applyShot } from "./shots.js";

const canvas = document.getElementById("game");
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext("2d");

const sound = new SoundBank();
const game = new Game(sound);
const input = new Input(canvas);
input.onFirstGesture = () => sound.ensure();

// A frozen screenshot state (?shot=...) renders once and never ticks, so the
// captured image is identical every run.
const frozen = applyShot(game);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen) {
    const events = input.drain();
    game.handleEvents(events);
    game.update(dt, input);
  }
  render(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook for the CDP play-test: read state, drive the game, assert rules.
window.__storm = {
  game,
  input,
  start(seed) {
    game.startGame(seed);
  },
  state() {
    return {
      phase: game.phase,
      round: game.round,
      score: game.score,
      timeLeft: game.timeLeft,
      combo: game.combo,
      gauge: game.gauge,
      tray: game.tray.slice(),
      found: game.found.slice(),
      tiles: game.tiles.length,
      bestWord: game.bestWord,
      catcherX: game.catcherX,
      cell: game.cell ? { word: game.cell.word, caught: game.cell.caught } : null,
    };
  },
  submit() {
    return game.submitTray();
  },
};
