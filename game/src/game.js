// game.js — Syllable Storm: the game state, rules and scoring.
//
// The twist: syllable tiles rain from the sky. Move the basket (arrow keys /
// A-D / mouse) to catch them; caught syllables land in the word tray. Press
// Enter (or click Submit) to play the tray as a word: a real English word
// scores by length and letter rarity times a combo multiplier, a fake word
// fizzles the tray and costs 3 seconds. Missed tiles fill the storm gauge;
// a full gauge ends the round early. 3 rounds of 90 seconds, faster each time.
//
// The storm deals "cells": it picks a target word, and that word's syllables
// fall in order (with decoy syllables mixed in), so a careful player can
// always build the storm word the sky is spelling.
import { WORDS, WORD_SET, LETTER_VALUE, SYLLABLES, syllabify } from "./words.js";
import { mulberry32, pick } from "./random.js";

export const W = 960;
export const H = 720;
export const FIELD_W = 748; // falling-tile playfield; the rest is the side panel
export const PANEL_X = 752;
export const CATCHER_Y = 618;
export const CATCHER_W = 116;
export const CATCHER_H = 26;
export const ROUND_TIME = 90;
export const TRAY_MAX_SYLLABLES = 6;
export const TRAY_MAX_LETTERS = 12;

export const ROUNDS = [
  { speed: 78, interval: 1.55, lenMin: 3, lenMax: 5, label: "Round 1 · Gentle drizzle" },
  { speed: 102, interval: 1.28, lenMin: 4, lenMax: 6, label: "Round 2 · Steady rain" },
  { speed: 130, interval: 1.02, lenMin: 5, lenMax: 8, label: "Round 3 · Full storm" },
];

export const MISS_GAUGE = 7; // storm gauge gained per missed tile
export const FIZZLE_GAUGE = 5; // storm gauge gained per invalid word
export const FIZZLE_TIME = 3; // seconds lost per invalid word
export const STORM_WORD_BONUS = 50;

function tileWidth(syl) {
  return 34 + syl.length * 17;
}

// Points for a word: letter rarity times 5, plus a length bonus, times the
// combo multiplier (1x, 1.25x, 1.5x ... capped at 3x).
export function scoreWord(word, combo) {
  let base = 0;
  for (const ch of word) base += LETTER_VALUE[ch] || 1;
  base *= 5;
  if (word.length >= 8) base += 60;
  else if (word.length >= 7) base += 40;
  else if (word.length >= 6) base += 25;
  else if (word.length >= 5) base += 15;
  const mult = Math.min(3, 1 + 0.25 * (combo - 1));
  return { points: Math.round(base * mult), mult };
}

export class Game {
  constructor(sound) {
    this.sound = sound;
    this.seed = 20261203;
    this.rng = mulberry32(this.seed);
    this.resetAll();
  }

  resetAll() {
    this.phase = "title"; // title | playing | paused | roundEnd | over
    this.round = 1;
    this.timeLeft = ROUND_TIME;
    this.score = 0;
    this.roundScore = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.gauge = 0;
    this.tray = [];
    this.found = []; // words found this game, in order
    this.foundRound = [];
    this.bestWord = null; // { word, points }
    this.tiles = [];
    this.popups = [];
    this.catcherX = FIELD_W / 2;
    this.cell = null; // { word, syls, caught, id }
    this.spawnQueue = [];
    this.spawnTimer = 0.8;
    this.cellId = 0;
    this.message = "";
    this.roundSummaries = [];
    this.elapsed = 0;
    this.clouds = [];
    for (let i = 0; i < 7; i++) {
      this.clouds.push({ x: this.rng() * W, y: 24 + this.rng() * 130, s: 0.6 + this.rng() * 0.9, v: 6 + this.rng() * 10 });
    }
  }

  startGame(seed) {
    if (seed !== undefined) this.seed = seed >>> 0;
    this.rng = mulberry32(this.seed);
    this.resetAll();
    this.phase = "playing";
    this.startRound(1);
  }

  startRound(n) {
    this.round = n;
    this.timeLeft = ROUND_TIME;
    this.roundScore = 0;
    this.foundRound = [];
    this.tiles = [];
    this.tray = [];
    this.gauge = 0;
    this.combo = 0;
    this.cell = null;
    this.spawnQueue = [];
    this.spawnTimer = 0.6;
    this.phase = "playing";
  }

  // Deal the next storm cell: pick a target word for this round's length band
  // and queue its syllables to fall in order, with a decoy between some.
  dealCell() {
    const cfg = ROUNDS[this.round - 1];
    const pool = WORDS.filter(
      (w) => w.length >= cfg.lenMin && w.length <= cfg.lenMax && !this.found.includes(w),
    );
    const word = pick(this.rng, pool.length ? pool : WORDS);
    const syls = syllabify(word);
    this.cell = { word, syls, caught: 0, id: ++this.cellId };
    this.spawnQueue = [];
    for (const s of syls) {
      this.spawnQueue.push({ syl: s, target: true });
      if (this.rng() < 0.4) {
        let decoy = pick(this.rng, SYLLABLES);
        if (decoy !== s) this.spawnQueue.push({ syl: decoy, target: false });
      }
    }
  }

  spawnTile(spec) {
    const w = tileWidth(spec.syl);
    const cfg = ROUNDS[this.round - 1];
    this.tiles.push({
      syl: spec.syl,
      target: spec.target,
      cellId: this.cell ? this.cell.id : 0,
      x: 24 + this.rng() * (FIELD_W - 48 - w),
      y: -46,
      vy: cfg.speed * (0.9 + this.rng() * 0.25),
      drift: (this.rng() - 0.5) * 26,
      w,
      h: 42,
      spin: 0,
    });
  }

  addPopup(text, x, y, color) {
    this.popups.push({ text, x, y, color, life: 1.4 });
  }

  catchTile(tile) {
    if (this.tray.length >= TRAY_MAX_SYLLABLES) return false;
    const letters = this.tray.join("").length + tile.syl.length;
    if (letters > TRAY_MAX_LETTERS) return false;
    this.tray.push(tile.syl);
    this.sound.catch();
    if (tile.target && this.cell && tile.cellId === this.cell.id) {
      this.cell.caught++;
    }
    return true;
  }

  missTile(tile) {
    this.gauge = Math.min(100, this.gauge + MISS_GAUGE);
    if (this.combo > 0) this.combo = 0;
    this.addPopup("MISSED!", tile.x + tile.w / 2, H - 96, "#ff6b5e");
    this.sound.miss();
    if (tile.target && this.cell && tile.cellId === this.cell.id) {
      // The storm word can no longer be completed: deal a fresh cell.
      this.cell = null;
      this.spawnQueue = this.spawnQueue.filter((s) => !s.target);
    }
    if (this.gauge >= 100) this.endRound("The storm overwhelmed the basket!");
  }

  submitTray() {
    if (this.phase !== "playing" || this.tray.length === 0) return null;
    const word = this.tray.join("");
    if (WORD_SET.has(word)) {
      this.combo++;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      const { points, mult } = scoreWord(word, this.combo);
      let bonus = 0;
      let stormWord = false;
      if (this.cell && this.cell.word === word) {
        bonus = STORM_WORD_BONUS;
        stormWord = true;
        this.cell = null;
        this.spawnQueue = this.spawnQueue.filter((s) => !s.target);
      }
      const total = points + bonus;
      this.score += total;
      this.roundScore += total;
      this.found.push(word);
      this.foundRound.push(word);
      if (!this.bestWord || total > this.bestWord.points) {
        this.bestWord = { word, points: total };
      }
      this.addPopup(
        `+${total}${stormWord ? " STORM WORD!" : ""}${this.combo > 1 ? `  x${mult.toFixed(2)} combo` : ""}`,
        this.catcherX,
        CATCHER_Y - 64,
        "#ffd166",
      );
      this.sound.valid();
      this.tray = [];
      return { ok: true, word, points: total, combo: this.combo, stormWord };
    }
    // Not a word: the tray fizzles.
    this.tray = [];
    this.combo = 0;
    this.timeLeft = Math.max(0, this.timeLeft - FIZZLE_TIME);
    this.gauge = Math.min(100, this.gauge + FIZZLE_GAUGE);
    this.addPopup(`FIZZLE! "${word.toUpperCase()}" is not a word  -${FIZZLE_TIME}s`, this.catcherX, CATCHER_Y - 64, "#ff6b5e");
    this.sound.fizzle();
    if (this.gauge >= 100) this.endRound("The storm overwhelmed the basket!");
    return { ok: false, word };
  }

  clearTray() {
    if (this.tray.length > 0) {
      this.tray.pop();
      this.sound.click();
    }
  }

  endRound(reason) {
    this.roundSummaries.push({
      round: this.round,
      score: this.roundScore,
      words: this.foundRound.slice(),
      reason,
    });
    this.message = reason;
    this.sound.roundEnd();
    this.tiles = [];
    if (this.round >= 3) {
      this.phase = "over";
    } else {
      this.phase = "roundEnd";
    }
  }

  nextRound() {
    if (this.phase === "roundEnd") this.startRound(this.round + 1);
  }

  togglePause() {
    if (this.phase === "playing") this.phase = "paused";
    else if (this.phase === "paused") this.phase = "playing";
  }

  update(dt, input) {
    for (const c of this.clouds) {
      c.x += c.v * dt;
      if (c.x > W + 90) c.x = -90;
    }
    for (const p of this.popups) {
      p.y -= 34 * dt;
      p.life -= dt;
    }
    this.popups = this.popups.filter((p) => p.life > 0);
    if (this.phase !== "playing") return;

    this.elapsed += dt;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.endRound(this.gauge >= 100 ? "The storm overwhelmed the basket!" : "Time! Round over.");
      return;
    }

    // Catcher movement: mouse wins when it has moved, keys otherwise.
    const speed = 540;
    if (input.left) this.catcherX -= speed * dt;
    if (input.right) this.catcherX += speed * dt;
    if (input.mouseActive) {
      const target = Math.max(CATCHER_W / 2 + 8, Math.min(FIELD_W - CATCHER_W / 2 - 8, input.mouseX));
      // Ease toward the mouse so keyboard taps still feel responsive.
      this.catcherX += (target - this.catcherX) * Math.min(1, dt * 14);
    }
    this.catcherX = Math.max(CATCHER_W / 2 + 8, Math.min(FIELD_W - CATCHER_W / 2 - 8, this.catcherX));

    // Spawning.
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      if (this.spawnQueue.length === 0) this.dealCell();
      const spec = this.spawnQueue.shift();
      if (spec) this.spawnTile(spec);
      this.spawnTimer = ROUNDS[this.round - 1].interval * (0.85 + this.rng() * 0.3);
    }

    // Falling tiles.
    const catchTop = CATCHER_Y - 6;
    const catchBottom = CATCHER_Y + CATCHER_H + 4;
    const catchLeft = this.catcherX - CATCHER_W / 2;
    const catchRight = this.catcherX + CATCHER_W / 2;
    const kept = [];
    for (const t of this.tiles) {
      t.y += t.vy * dt;
      t.x += t.drift * dt;
      if (t.x < 16) t.x = 16;
      if (t.x + t.w > FIELD_W - 16) t.x = FIELD_W - 16;
      const overlap =
        t.y + t.h >= catchTop && t.y <= catchBottom && t.x + t.w >= catchLeft && t.x <= catchRight;
      if (overlap) {
        this.catchTile(t);
        continue;
      }
      if (t.y > H - 78) {
        this.missTile(t);
        if (this.phase !== "playing") return;
        continue;
      }
      kept.push(t);
    }
    this.tiles = kept;
  }

  // One-shot key / click handling, driven from main.js each frame.
  handleEvents(events) {
    for (const key of events.keys) {
      if (key === "Enter") {
        this.sound.ensure();
        if (this.phase === "title") this.startGame();
        else if (this.phase === "roundEnd") this.nextRound();
        else if (this.phase === "over") this.startGame();
        else if (this.phase === "playing") this.submitTray();
      } else if (key === "Backspace") {
        if (this.phase === "playing") this.clearTray();
      } else if (key === "c" || key === "C") {
        if (this.phase === "playing" && this.tray.length > 0) {
          this.tray = [];
          this.sound.click();
        }
      } else if (key === "p" || key === "P" || key === "Escape") {
        this.togglePause();
      } else if (key === "m" || key === "M") {
        this.sound.muted = !this.sound.muted;
      } else if (key === "r" || key === "R") {
        if (this.phase === "over" || this.phase === "roundEnd") this.startGame();
      }
    }
    for (const click of events.clicks) {
      this.handleClick(click.x, click.y);
    }
  }

  handleClick(x, y) {
    this.sound.ensure();
    if (this.phase === "title") {
      if (y >= 560 && y <= 612 && x >= 300 && x <= 660) this.startGame();
      else if (y >= 628 && y <= 656 && x >= 420 && x <= 540) this.sound.muted = !this.sound.muted;
      return;
    }
    if (this.phase === "roundEnd") {
      if (y >= 520 && y <= 572 && x >= 330 && x <= 630) this.nextRound();
      return;
    }
    if (this.phase === "over") {
      if (y >= 596 && y <= 648 && x >= 330 && x <= 630) this.startGame();
      return;
    }
    if (this.phase === "paused") {
      if (y >= 400 && y <= 452 && x >= 330 && x <= 630) this.togglePause();
      return;
    }
    if (this.phase !== "playing") return;
    // In play: Submit / Clear buttons sit right of the tray, mute at top right.
    if (y >= 660 && y <= 704) {
      if (x >= 472 && x <= 592) this.submitTray();
      else if (x >= 604 && x <= 724) {
        this.tray = [];
        this.sound.click();
      }
    }
    if (x >= 700 && x <= 744 && y >= 8 && y <= 36) this.sound.muted = !this.sound.muted;
  }
}
