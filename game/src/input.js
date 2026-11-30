// input.js — keyboard (two players on one keyboard) and mouse.
// Tracks held keys, edge-triggered presses, and mouse position/clicks
// so menus, character select and the mute button all work with a click.
export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.clicked = false;
    this.clickX = 0;
    this.clickY = 0;
    this._onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!this.held.has(e.code)) this.pressed.add(e.code);
      this.held.add(e.code);
    };
    this._onKeyUp = (e) => this.held.delete(e.code);
    this._onMouseMove = (e) => {
      const r = e.target.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * (e.target.width / r.width);
      this.mouseY = (e.clientY - r.top) * (e.target.height / r.height);
    };
    this._onMouseDown = (e) => {
      const r = e.target.getBoundingClientRect();
      this.clickX = (e.clientX - r.left) * (e.target.width / r.width);
      this.clickY = (e.clientY - r.top) * (e.target.height / r.height);
      this.mouseX = this.clickX;
      this.mouseY = this.clickY;
      this.clicked = true;
    };
  }

  attach(canvas) {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
  }

  isDown(code) { return this.held.has(code); }
  wasPressed(code) { return this.pressed.has(code); }
  consumeClick() {
    if (!this.clicked) return null;
    this.clicked = false;
    return { x: this.clickX, y: this.clickY };
  }
  endFrame() { this.pressed.clear(); }
}

export function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
