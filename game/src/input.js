// NOVA STRIKE '86 — keyboard and mouse state. The world reads a plain
// snapshot each frame: a steer vector, and edge-triggered action flags.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: -999, y: -999, inside: false };
    this.pressed = new Set(); // codes that went down since the last frame read
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
      this.mouse.inside = true;
    });
    canvas.addEventListener('mouseleave', () => { this.mouse.inside = false; });
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  // -1..1 steering from WASD or the arrow cluster.
  steer() {
    const k = this.keys;
    const x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    const y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
    if (x !== 0 && y !== 0) return { x: x * 0.7071, y: y * 0.7071 };
    return { x, y };
  }

  // True once per physical press; reading clears the flag.
  take(code) {
    if (!this.pressed.has(code)) return false;
    this.pressed.delete(code);
    return true;
  }

  get bombDown() { return this.keys.has('Space'); }
}
