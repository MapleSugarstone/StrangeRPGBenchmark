// Input: keyboard state with edge detection.
export class Input {
  private down = new Set<string>();
  private pressed = new Set<string>();
  private repeatAt: Record<string, number> = {};
  private attached = false;

  attach() {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener("keydown", (e) => {
      const k = this.norm(e.key);
      if (!this.down.has(k)) this.pressed.add(k);
      this.down.add(k);
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "z", "x", "enter", "escape"].includes(k)) e.preventDefault();
    });
    window.addEventListener("keyup", (e) => this.down.delete(this.norm(e.key)));
    window.addEventListener("blur", () => { this.down.clear(); });
  }

  private norm(k: string): string {
    switch (k) {
      case "ArrowUp": return "up";
      case "ArrowDown": return "down";
      case "ArrowLeft": return "left";
      case "ArrowRight": return "right";
      case "w": case "W": return "up";
      case "s": case "S": return "down";
      case "a": case "A": return "left";
      case "d": case "D": return "right";
      case "z": case "Z": case "Enter": case " ": return "confirm";
      case "x": case "X": case "Escape": return "cancel";
      default: return k.toLowerCase();
    }
  }

  held(k: string): boolean { return this.down.has(k); }
  justPressed(k: string): boolean { return this.pressed.has(k); }
  anyPressed(): boolean { return this.pressed.size > 0; }
  // Menu-style hold repeat: true on the initial press, then again after a
  // ~0.35s delay every ~0.11s while the key stays down. Use for selection
  // navigation so holding a direction scrolls instead of moving once.
  repeat(k: string, dt: number): boolean {
    if (this.pressed.has(k)) { this.repeatAt[k] = 0.35; return true; }
    if (this.down.has(k)) {
      this.repeatAt[k] = (this.repeatAt[k] ?? 0) - dt;
      if (this.repeatAt[k] <= 0) { this.repeatAt[k] = 0.11; return true; }
      return false;
    }
    delete this.repeatAt[k];
    return false;
  }
  endFrame() { this.pressed.clear(); }
}