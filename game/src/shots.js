// shots.js — deterministic states for the screenshots, driven by
// ?shot=start|play|word|finish (and ?seed=). Each state is built through the
// game's own state objects and drawn by the real renderer, so every shot is
// a genuine render of the game, frozen in time.
import { FIELD_W } from "./game.js";

function placeTiles(game, specs) {
  game.tiles = specs.map(([syl, x, y, target]) => ({
    syl,
    target: !!target,
    cellId: game.cell ? game.cell.id : 0,
    x,
    y,
    vy: 90,
    drift: 0,
    w: 34 + syl.length * 17,
    h: 42,
    spin: 0,
  }));
}

function basePlaying(game, seed) {
  game.startGame(seed);
  game.elapsed = 42.7;
  game.timeLeft = 47;
  game.score = 320;
  game.roundScore = 320;
  game.combo = 2;
  game.bestCombo = 3;
  game.gauge = 23;
  game.bestWord = { word: "storm", points: 95 };
  game.found = ["rain", "storm", "cloud"];
  game.foundRound = ["rain", "storm", "cloud"];
  game.catcherX = 360;
}

// 1-start: the title screen with the how-to-play panel.
export function shotStart(game) {
  game.resetAll();
  game.phase = "title";
}

// 2-play: mid-game — tiles falling, tray half-full, HUD complete.
export function shotPlay(game, seed) {
  basePlaying(game, seed);
  game.tray = ["thun"];
  game.cell = { word: "thunder", syls: ["thun", "der"], caught: 1, id: 1 };
  placeTiles(game, [
    ["der", 300, 180, true],
    ["rain", 520, 90, false],
    ["ap", 120, 320, false],
    ["ple", 620, 250, false],
    ["sun", 430, 40, false],
  ]);
}

// 3-word: the moment a long word is submitted — points popup and combo.
export function shotWord(game, seed) {
  basePlaying(game, seed);
  game.score = 460;
  game.roundScore = 460;
  game.combo = 3;
  game.bestCombo = 3;
  game.timeLeft = 33;
  game.gauge = 31;
  game.tray = [];
  game.cell = { word: "thunder", syls: ["thun", "der"], caught: 2, id: 1 };
  game.found = ["rain", "storm", "cloud", "thunder"];
  game.foundRound = ["rain", "storm", "cloud", "thunder"];
  game.bestWord = { word: "thunder", points: 140 };
  game.catcherX = 380;
  game.addPopup("+140 STORM WORD!  x1.50 combo", 380, 540, "#ffd166");
  placeTiles(game, [
    ["ba", 180, 120, false],
    ["na", 480, 200, false],
    ["na", 600, 80, false],
    ["win", 260, 300, false],
  ]);
}

// 4-finish: the game-over panel with best word and words found.
export function shotFinish(game, seed) {
  basePlaying(game, seed);
  game.score = 1840;
  game.roundScore = 610;
  game.bestWord = { word: "thunder", points: 140 };
  game.bestCombo = 5;
  game.found = ["rain", "storm", "cloud", "thunder", "apple", "banana", "river", "golden"];
  game.foundRound = ["river", "golden"];
  game.roundSummaries = [
    { round: 1, score: 540, words: ["rain", "storm", "cloud"], reason: "Time! Round over." },
    { round: 2, score: 690, words: ["thunder", "apple", "banana"], reason: "Time! Round over." },
    { round: 3, score: 610, words: ["river", "golden"], reason: "Time! Round over." },
  ];
  game.tiles = [];
  game.tray = [];
  game.phase = "over";
  game.message = "Time! Round over.";
}

export const SHOTS = { start: shotStart, play: shotPlay, word: shotWord, finish: shotFinish };

// Apply ?shot=... once at load; returns true when a shot state was applied.
export function applyShot(game) {
  const params = new URLSearchParams(window.location.search);
  const name = params.get("shot");
  if (!name || !SHOTS[name]) return false;
  const seed = Number(params.get("seed") || 7) >>> 0;
  SHOTS[name](game, seed);
  return true;
}
