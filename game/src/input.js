// input.js — keyboard + mouse input for the catcher.
// Arrow keys / A-D move the basket, mouse moves it too; Enter submits the
// tray, Backspace drops the last syllable, P pauses, M mutes, R restarts.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseX = null; // canvas x of the mouse, null until it moves
    this.mouseY = null;
    this.clicks = []; // queued {x, y} clicks, consumed by the game each frame
    this.pressed = []; // queued key names, consumed by the game each frame
    this.onFirstGesture = null;

    window.addEventListener("keydown", (e) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) e.preventDefault();
      if (!e.repeat) {
        this.pressed.push(e.key);
        if (this.onFirstGesture) this.onFirstGesture();
      }
      this.keys.add(e.key);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key));
    canvas.addEventListener("mousemove", (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener("mousedown", (e) => {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * canvas.width;
      const y = ((e.clientY - r.top) / r.height) * canvas.height;
      this.clicks.push({ x, y });
      if (this.onFirstGesture) this.onFirstGesture();
    });
    window.addEventListener("blur", () => this.keys.clear());
  }

  get left() {
    return this.keys.has("ArrowLeft") || this.keys.has("a") || this.keys.has("A");
  }
  get right() {
    return this.keys.has("ArrowRight") || this.keys.has("d") || this.keys.has("D");
  }
  get mouseActive() {
    return this.mouseX !== null;
  }

  // Take and clear the queued one-shot events for this frame.
  drain() {
    const out = { keys: this.pressed, clicks: this.clicks };
    this.pressed = [];
    this.clicks = [];
    return out;
  }
}
