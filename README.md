# syllable-storm

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ujang201/syllable-storm/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ujang201/syllable-storm/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Syllable Storm** — catch the syllables, build the words, beat the storm. Syllable
tiles rain from the sky; move the basket to catch them and play the tray as a
word. A real English word scores by length and letter rarity, a fake word
fizzles the tray, and missed tiles fill the storm gauge. Three 90-second
rounds, faster every time — and the sky keeps spelling a secret storm word in
gold tiles for a bonus.

## How to play

- **Move:** ← → or A / D, or follow with the mouse
- **Submit word:** Enter, or click SUBMIT · **Drop a syllable:** Backspace · **Clear tray:** C
- **Pause:** P · **Mute:** M · **Restart:** R
- **Start / continue:** click the button or press Enter

Gold tiles spell the round's storm word — catch them in order and play it for
a +50 bonus. Valid words in a row build a combo multiplier (up to ×3). A fake
word fizzles the tray and costs 3 seconds; a missed tile fills the storm
gauge, and a full gauge ends the round early.

## Run it

No install, no network — just static files under `game/`:

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static file server and open `index.html`. The game
is vanilla JS on a canvas, with an embedded wordlist of ~3,000 common English
words (`game/src/words.js`) and WebAudio sounds synthesized in code.

## Entry

Built for the make.fun bounty
[Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).
`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library.

---

Made with [make.fun](https://make.fun/r/wfjv7kgb)
