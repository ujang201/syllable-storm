// render.js — all drawing for Syllable Storm, one canvas, flat colours and
// big readable type so every screenshot stays legible when shrunk.
import { W, H, FIELD_W, PANEL_X, CATCHER_Y, CATCHER_W, CATCHER_H, ROUND_TIME, ROUNDS } from "./game.js";

const FONT = "'Trebuchet MS', Verdana, sans-serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = "center", bold = true) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? "bold " : ""}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(s, x, y);
}

function sky(ctx, game) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  const t = game.phase === "over" ? 0.25 : 0;
  g.addColorStop(0, "#1d2b53");
  g.addColorStop(0.55, "#2c4a7c");
  g.addColorStop(1, "#3a6ea5");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  void t;
  // Distant hills.
  ctx.fillStyle = "#22406b";
  ctx.beginPath();
  ctx.moveTo(0, 660);
  ctx.quadraticCurveTo(180, 600, 380, 648);
  ctx.quadraticCurveTo(560, 690, 748, 640);
  ctx.lineTo(748, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
}

function clouds(ctx, game) {
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  for (const c of game.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 52 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + 34 * c.s, c.y + 4, 36 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Light rain streaks in the playfield.
  ctx.strokeStyle = "rgba(180,210,255,0.25)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 24; i++) {
    const x = (i * 97 + game.elapsed * 40) % FIELD_W;
    const y = (i * 173 + game.elapsed * 320) % 640;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 16);
    ctx.stroke();
  }
}

function drawTile(ctx, t) {
  const target = t.target;
  ctx.fillStyle = target ? "#ffd166" : "#e8f1ff";
  ctx.strokeStyle = target ? "#b8860b" : "#7fa8d0";
  ctx.lineWidth = 2;
  rr(ctx, t.x, t.y, t.w, t.h, 9);
  ctx.fill();
  ctx.stroke();
  text(ctx, t.syl.toUpperCase(), t.x + t.w / 2, t.y + t.h / 2 + 1, Math.min(22, 300 / t.syl.length + 8), "#1d2b53");
  if (target) {
    ctx.fillStyle = "#b8860b";
    ctx.beginPath();
    ctx.arc(t.x + t.w - 8, t.y + 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCatcher(ctx, game) {
  const x = game.catcherX - CATCHER_W / 2;
  const y = CATCHER_Y;
  // Basket.
  ctx.fillStyle = "#c96f2e";
  ctx.strokeStyle = "#8a4a1a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + CATCHER_W, y);
  ctx.lineTo(x + CATCHER_W - 12, y + CATCHER_H);
  ctx.lineTo(x + 12, y + CATCHER_H);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 8);
  ctx.lineTo(x + CATCHER_W - 14, y + 8);
  ctx.moveTo(x + 20, y + 17);
  ctx.lineTo(x + CATCHER_W - 20, y + 17);
  ctx.stroke();
  // Little lightning handle.
  text(ctx, "⚡", game.catcherX, y - 18, 20, "#ffd166");
}

function drawTray(ctx, game) {
  const trayText = game.tray.map((s) => s.toUpperCase()).join(" · ");
  // Tray box (left), Submit / Clear buttons (right), all inside the playfield.
  ctx.fillStyle = "rgba(10,18,38,0.55)";
  rr(ctx, 16, 656, 444, 52, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1.5;
  rr(ctx, 16, 656, 444, 52, 10);
  ctx.stroke();
  if (game.tray.length === 0) {
    text(ctx, "WORD TRAY — catch syllables, then ENTER", 238, 682, 13, "#9fb6d8", "center", false);
  } else {
    text(ctx, trayText, 238, 682, 22, "#ffffff");
  }
  drawButton(ctx, 472, 660, 120, 44, "SUBMIT ↵", "#2fae6e", "#ffffff");
  drawButton(ctx, 604, 660, 120, 44, "CLEAR (C)", "#5a6b84", "#ffffff");
}

function drawButton(ctx, x, y, w, h, label, bg, fg) {
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 14, fg);
}

function drawHud(ctx, game) {
  // Top bar.
  ctx.fillStyle = "rgba(10,18,38,0.6)";
  ctx.fillRect(0, 0, FIELD_W, 52);
  // Combo + storm gauge, top-left.
  text(ctx, `COMBO x${Math.max(1, game.combo)}`, 16, 18, 16, "#ffd166", "left");
  const gw = 150;
  ctx.fillStyle = "#12233f";
  rr(ctx, 16, 30, gw, 12, 6);
  ctx.fill();
  const gf = Math.min(1, game.gauge / 100);
  ctx.fillStyle = gf > 0.75 ? "#ff6b5e" : gf > 0.45 ? "#ff9f43" : "#4fc3f7";
  if (gf > 0) {
    rr(ctx, 16, 30, Math.max(12, gw * gf), 12, 6);
    ctx.fill();
  }
  text(ctx, "STORM", 172, 36, 11, "#9fb6d8", "left", false);
  // Score, top-centre.
  text(ctx, `${game.score}`, FIELD_W / 2, 20, 26, "#ffffff");
  text(ctx, "SCORE", FIELD_W / 2, 42, 11, "#9fb6d8", "center", false);
  // Round + timer, top-right.
  const t = Math.max(0, Math.ceil(game.timeLeft));
  const mm = Math.floor(t / 60);
  const ss = String(t % 60).padStart(2, "0");
  // Timer stops left of the mute button so the two never overlap.
  text(ctx, `${mm}:${ss}`, FIELD_W - 60, 20, 26, t <= 10 ? "#ff6b5e" : "#ffffff", "right");
  text(ctx, ROUNDS[game.round - 1].label, FIELD_W - 60, 42, 11, "#9fb6d8", "right", false);
  // Mute button.
  drawButton(ctx, 700, 8, 44, 28, game.sound.muted ? "🔇" : "🔊", "rgba(255,255,255,0.14)", "#ffffff");
}

function drawSidePanel(ctx, game) {
  ctx.fillStyle = "rgba(10,18,38,0.72)";
  ctx.fillRect(PANEL_X, 0, W - PANEL_X, H);
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(PANEL_X, 0, 3, H);
  let y = 30;
  text(ctx, "SYLLABLE", PANEL_X + 104, y, 20, "#ffd166");
  text(ctx, "STORM", PANEL_X + 104, y + 22, 20, "#ffd166");
  y += 56;
  text(ctx, "Catch the falling syllables.", PANEL_X + 104, y, 12, "#cfe0f5", "center", false);
  text(ctx, "Build real words. Beat", PANEL_X + 104, y + 16, 12, "#cfe0f5", "center", false);
  text(ctx, "the storm, round by round.", PANEL_X + 104, y + 32, 12, "#cfe0f5", "center", false);
  y += 62;
  // Storm-word hint.
  text(ctx, "STORM WORD", PANEL_X + 104, y, 13, "#9fb6d8", "center", false);
  y += 22;
  if (game.cell) {
    const blanks = game.cell.syls
      .map((s, i) => (i < game.cell.caught ? s.toUpperCase() : "_".repeat(Math.max(2, s.length))))
      .join("  ");
    text(ctx, blanks, PANEL_X + 104, y, 15, "#ffffff");
    y += 20;
    text(ctx, `${game.cell.word.length} letters · +${50} if you spell it`, PANEL_X + 104, y, 11, "#9fb6d8", "center", false);
  } else {
    text(ctx, "— dealing a new word —", PANEL_X + 104, y, 12, "#9fb6d8", "center", false);
  }
  y += 42;
  text(ctx, "BEST WORD", PANEL_X + 104, y, 13, "#9fb6d8", "center", false);
  y += 22;
  text(
    ctx,
    game.bestWord ? `${game.bestWord.word.toUpperCase()}  +${game.bestWord.points}` : "—",
    PANEL_X + 104,
    y,
    15,
    "#ffffff",
  );
  y += 44;
  text(ctx, `WORDS FOUND (${game.found.length})`, PANEL_X + 104, y, 13, "#9fb6d8", "center", false);
  y += 8;
  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.beginPath();
  ctx.moveTo(PANEL_X + 20, y);
  ctx.lineTo(W - 20, y);
  ctx.stroke();
  y += 22;
  const shown = game.found.slice(-14);
  for (const w of shown) {
    text(ctx, w.toUpperCase(), PANEL_X + 104, y, 14, "#e8f1ff", "center", false);
    y += 20;
  }
  if (game.found.length > 14) {
    text(ctx, `+ ${game.found.length - 14} more`, PANEL_X + 104, y, 11, "#9fb6d8", "center", false);
  }
  // Footer: controls reminder (short lines, so nothing runs past the panel).
  text(ctx, "← → / A D · mouse to move", PANEL_X + 104, H - 62, 11, "#9fb6d8", "center", false);
  text(ctx, "ENTER submit · ⌫ drop", PANEL_X + 104, H - 44, 11, "#9fb6d8", "center", false);
  text(ctx, "P pause · M mute", PANEL_X + 104, H - 26, 11, "#9fb6d8", "center", false);
}

function drawPopups(ctx, game) {
  for (const p of game.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    text(ctx, p.text, p.x, p.y, 20, p.color);
    ctx.globalAlpha = 1;
  }
}

function overlay(ctx, alpha = 0.55) {
  ctx.fillStyle = `rgba(8,14,30,${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function drawTitle(ctx, game) {
  overlay(ctx, 0.45);
  text(ctx, "SYLLABLE STORM", W / 2, 96, 54, "#ffd166");
  text(ctx, "Catch the syllables. Build the words. Beat the storm.", W / 2, 140, 18, "#e8f1ff", "center", false);
  // How-to-play panel.
  ctx.fillStyle = "rgba(10,18,38,0.85)";
  rr(ctx, 150, 176, 660, 340, 14);
  ctx.fill();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 2;
  rr(ctx, 150, 176, 660, 340, 14);
  ctx.stroke();
  text(ctx, "HOW TO PLAY", W / 2, 206, 22, "#ffd166");
  const lines = [
    "🌧  Syllable tiles rain from the sky — gold tiles spell the STORM WORD.",
    "🧺  Move the basket with ← → or A / D, or just follow your mouse.",
    "🔤  Caught syllables land in the word tray. ENTER (or SUBMIT) plays it.",
    "✅  A real English word scores: longer + rarer letters = more points.",
    "🔥  Valid words in a row build a COMBO multiplier (up to ×3).",
    "💥  A fake word FIZZLES the tray and costs 3 seconds.",
    "⛈  Missed tiles fill the STORM gauge — a full gauge ends the round.",
    "🏆  3 rounds × 90 seconds, faster every round. Best word wins glory.",
  ];
  let y = 240;
  for (const line of lines) {
    text(ctx, line, W / 2, y, 16, "#e8f1ff", "center", false);
    y += 30;
  }
  drawButton(ctx, 300, 560, 360, 52, "▶  START THE STORM  (ENTER)", "#2fae6e", "#ffffff");
  text(ctx, game.sound.muted ? "Sound: OFF  (M to unmute)" : "Sound: ON  (M to mute)", W / 2, 642, 14, "#9fb6d8", "center", false);
}

function drawPaused(ctx, game) {
  overlay(ctx, 0.6);
  text(ctx, "PAUSED", W / 2, 300, 44, "#ffffff");
  text(ctx, "Press P or click Resume to keep playing.", W / 2, 350, 16, "#cfe0f5", "center", false);
  drawButton(ctx, 330, 400, 300, 52, "▶  RESUME  (P)", "#2fae6e", "#ffffff");
}

function drawRoundEnd(ctx, game) {
  overlay(ctx, 0.6);
  const s = game.roundSummaries[game.roundSummaries.length - 1];
  text(ctx, `ROUND ${game.round} OVER`, W / 2, 150, 40, "#ffd166");
  text(ctx, game.message || "", W / 2, 196, 16, "#e8f1ff", "center", false);
  text(ctx, `Round score: ${s ? s.score : 0}`, W / 2, 250, 22, "#ffffff");
  text(ctx, `Total score: ${game.score}`, W / 2, 284, 22, "#ffffff");
  text(ctx, `Words this round: ${s && s.words.length ? s.words.map((w) => w.toUpperCase()).join(", ") : "—"}`, W / 2, 330, 16, "#cfe0f5", "center", false);
  text(ctx, `Best word so far: ${game.bestWord ? game.bestWord.word.toUpperCase() + "  +" + game.bestWord.points : "—"}`, W / 2, 366, 16, "#cfe0f5", "center", false);
  if (game.round < 3) {
    text(ctx, ROUNDS[game.round].label + " — faster tiles, longer words.", W / 2, 420, 16, "#ffd166", "center", false);
    drawButton(ctx, 330, 520, 300, 52, `▶  ROUND ${game.round + 1}  (ENTER)`, "#2fae6e", "#ffffff");
  }
}

function drawGameOver(ctx, game) {
  overlay(ctx, 0.65);
  text(ctx, "THE STORM PASSES", W / 2, 110, 44, "#ffd166");
  text(ctx, `Final score: ${game.score}`, W / 2, 168, 30, "#ffffff");
  text(ctx, `Best word: ${game.bestWord ? game.bestWord.word.toUpperCase() + "  +" + game.bestWord.points : "—"}`, W / 2, 212, 20, "#e8f1ff", "center", false);
  text(ctx, `Best combo: x${game.bestCombo}   ·   Words found: ${game.found.length}`, W / 2, 246, 16, "#cfe0f5", "center", false);
  // Round breakdown.
  let y = 300;
  text(ctx, "ROUND BREAKDOWN", W / 2, y, 16, "#9fb6d8");
  y += 34;
  for (const s of game.roundSummaries) {
    text(
      ctx,
      `Round ${s.round}: ${s.score} pts — ${s.words.length ? s.words.map((w) => w.toUpperCase()).join(", ") : "no words"}`,
      W / 2,
      y,
      15,
      "#e8f1ff",
      "center",
      false,
    );
    y += 28;
  }
  y += 12;
  const foundLine = game.found.length
    ? game.found.map((w) => w.toUpperCase()).join(" · ")
    : "No words found — the storm wins this time.";
  // Wrap the words-found line.
  const words = foundLine.split(" ");
  let line = "";
  text(ctx, "WORDS FOUND", W / 2, y, 14, "#9fb6d8");
  y += 24;
  for (const w of words) {
    if ((line + " " + w).length > 78) {
      text(ctx, line.trim(), W / 2, y, 14, "#e8f1ff", "center", false);
      y += 22;
      line = w;
    } else {
      line += " " + w;
    }
  }
  if (line.trim()) text(ctx, line.trim(), W / 2, y, 14, "#e8f1ff", "center", false);
  drawButton(ctx, 330, 596, 300, 52, "↻  PLAY AGAIN  (R)", "#2fae6e", "#ffffff");
}

export function render(ctx, game) {
  sky(ctx, game);
  clouds(ctx, game);
  if (game.phase === "title") {
    drawTitle(ctx, game);
    return;
  }
  for (const t of game.tiles) drawTile(ctx, t);
  drawCatcher(ctx, game);
  drawTray(ctx, game);
  drawHud(ctx, game);
  drawSidePanel(ctx, game);
  drawPopups(ctx, game);
  if (game.phase === "paused") drawPaused(ctx, game);
  else if (game.phase === "roundEnd") drawRoundEnd(ctx, game);
  else if (game.phase === "over") drawGameOver(ctx, game);
}
