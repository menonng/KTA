// Keyboard, mouse and touch input -> movement bits + third-person camera orbit.

export const BIT = { FWD: 1, BACK: 2, LEFT: 4, RIGHT: 8, RUN: 16 } as const;

export class Input {
  bits = 0;
  /** Camera azimuth around the player (radians). */
  yaw = 0;
  pitch = 0.3;
  dist = 6.5;
  enabled = true;
  onKey: ((code: string) => void) | null = null;
  /** Mouse button pressed while the cursor is captured (0 left, 2 right). */
  onMouse: ((button: number) => void) | null = null;
  /** Mouse wheel step (+1 down, -1 up). */
  onWheel: ((dir: number) => void) | null = null;
  /** Mouse buttons held (captured cursor only). */
  mouseL = false;
  mouseR = false;

  private keys = new Set<string>();
  /** Is this key held right now? */
  held(code: string) {
    return this.keys.has(code);
  }
  /** Alt is held: the cursor is free (pointer lock released). */
  private altHeld = false;
  private wantLock = false;
  private drag: { id: number; x: number; y: number } | null = null;
  private stick: { id: number; ox: number; oy: number; x: number; y: number } | null = null;

  constructor(private el: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'AltLeft' || e.code === 'AltRight') {
        // Hold Alt: show the cursor and let it move; release Alt: lock it again.
        e.preventDefault();
        if (!this.altHeld) {
          this.altHeld = true;
          if (document.pointerLockElement) document.exitPointerLock();
        }
        return;
      }
      if (e.code === 'F3' || e.code === 'Tab' || e.code === 'F6' || e.code === 'F7' || e.code === 'F9' || e.code === 'ControlLeft' || e.code === 'ArrowUp') e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      this.onKey?.(e.code);
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'AltLeft' || e.code === 'AltRight') {
        e.preventDefault();
        this.altHeld = false;
        if (this.wantLock) this.lock();
        return;
      }
      this.keys.delete(e.code);
    });
    document.addEventListener('mousedown', (e) => {
      if (!this.locked) return;
      if (e.button === 0) this.mouseL = true;
      if (e.button === 2) this.mouseR = true;
      this.onMouse?.(e.button);
    });
    document.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseL = false;
      if (e.button === 2) this.mouseR = false;
    });
    window.addEventListener('blur', () => {
      this.mouseL = this.mouseR = false;
      this.keys.clear();
      this.altHeld = false;
    });
    // Mouse look: the cursor is captured at the centre of the screen and hidden.
    el.addEventListener('click', () => {
      if (!this.altHeld && matchMedia('(pointer: fine)').matches) {
        this.wantLock = true;
        this.lock();
      }
    });
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== this.el) return;
      this.yaw -= e.movementX * 0.0035;
      this.pitch = Math.min(1.25, Math.max(-0.15, this.pitch + e.movementY * 0.0028));
    });
    el.addEventListener('pointerdown', (e) => this.down(e));
    window.addEventListener('pointermove', (e) => this.move(e));
    window.addEventListener('pointerup', (e) => this.up(e));
    window.addEventListener('pointercancel', (e) => this.up(e));
    el.addEventListener(
      'wheel',
      (e) => {
        // GTA: the wheel changes weapon (V cycles the camera distance).
        if (this.onWheel) this.onWheel(e.deltaY > 0 ? 1 : -1);
        else this.dist = Math.min(18, Math.max(2.5, this.dist * (e.deltaY > 0 ? 1.1 : 0.9)));
        e.preventDefault();
      },
      { passive: false },
    );
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private lock() {
    if (document.pointerLockElement === this.el) return;
    const r = this.el.requestPointerLock?.() as unknown as Promise<void> | undefined;
    r?.catch?.(() => {});
  }

  /** True while the mouse is captured (no drag needed to look around). */
  get locked() {
    return document.pointerLockElement === this.el;
  }

  private down(e: PointerEvent) {
    if (this.locked && e.pointerType === 'mouse') return;
    const touchLeft = e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.45;
    if (touchLeft && !this.stick) {
      this.stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
    } else if (!this.drag) {
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    }
  }

  private move(e: PointerEvent) {
    if (this.stick && e.pointerId === this.stick.id) {
      this.stick.x = e.clientX;
      this.stick.y = e.clientY;
    } else if (this.drag && e.pointerId === this.drag.id) {
      const dx = e.clientX - this.drag.x;
      const dy = e.clientY - this.drag.y;
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
      this.yaw -= dx * 0.006;
      this.pitch = Math.min(1.25, Math.max(0.05, this.pitch + dy * 0.004));
    }
  }

  private up(e: PointerEvent) {
    if (this.stick && e.pointerId === this.stick.id) this.stick = null;
    if (this.drag && e.pointerId === this.drag.id) this.drag = null;
  }

  update() {
    let b = 0;
    if (!this.enabled) {
      this.bits = 0;
      return;
    }
    const k = this.keys;
    // Arrow keys belong to the phone (GTA); WASD moves.
    if (k.has('KeyW')) b |= BIT.FWD;
    if (k.has('KeyS')) b |= BIT.BACK;
    if (k.has('KeyA')) b |= BIT.LEFT;
    if (k.has('KeyD')) b |= BIT.RIGHT;
    if (k.has('ShiftLeft') || k.has('ShiftRight')) b |= BIT.RUN;
    if (this.stick) {
      const dx = this.stick.x - this.stick.ox;
      const dy = this.stick.y - this.stick.oy;
      const t = 18;
      if (dy < -t) b |= BIT.FWD;
      if (dy > t) b |= BIT.BACK;
      if (dx < -t) b |= BIT.LEFT;
      if (dx > t) b |= BIT.RIGHT;
      if (Math.hypot(dx, dy) > 80) b |= BIT.RUN;
    }
    this.bits = b;
  }

  /** Ground-plane forward vector of the camera (x, z). */
  forward(): [number, number] {
    return [-Math.sin(this.yaw), -Math.cos(this.yaw)];
  }
}
