// Keyboard, mouse and touch input -> movement bits + third-person camera orbit.

import { ACTIONS, keyOf, onSettings, settings } from '../settings';

export const BIT = { FWD: 1, BACK: 2, LEFT: 4, RIGHT: 8, RUN: 16 } as const;

export class Input {
  bits = 0;
  /** Camera azimuth around the player (radians). */
  yaw = 0;
  pitch = 0.3;
  dist = 6.5;
  /** How far the view tilts (up, down): the camera round the hero, or his own eyes (set by main). */
  pitchMin = -1.0;
  pitchMax = 1.25;
  enabled = true;
  onKey: ((code: string) => void) | null = null;
  /** Mouse button pressed while the cursor is captured (0 left, 2 right). */
  onMouse: ((button: number) => void) | null = null;
  /** Mouse wheel step (+1 down, -1 up). */
  onWheel: ((dir: number) => void) | null = null;
  /** Mouse buttons held (captured cursor only). */
  mouseL = false;
  mouseR = false;

  /** Physical keys held. */
  private keys = new Set<string>();
  /**
   * Key bindings: physical key -> the action's default key code, per context. The game reads
   * default codes everywhere ('KeyF' means "get in / out" whatever key the player chose).
   */
  private maps = { foot: new Map<string, string>(), car: new Map<string, string>() };
  private claimed = { foot: new Set<string>(), car: new Set<string>() };
  /** Which bindings apply: on foot or at the wheel (set by main each frame). */
  mode: 'foot' | 'car' = 'foot';
  /** While set (settings screen), the next key press goes here instead of the game. */
  capture: ((code: string) => void) | null = null;
  /** Settings / pause screen open: keys do nothing in the game. */
  suspended = false;

  private rebind() {
    for (const m of ['foot', 'car'] as const) {
      this.maps[m].clear();
      this.claimed[m].clear();
      for (const a of ACTIONS) {
        if (a.mode !== m && a.mode !== 'any') continue;
        this.maps[m].set(keyOf(a), a.code);
        this.claimed[m].add(a.code);
      }
    }
  }
  /** The game-side code of a physical key ('' when the key was freed by a rebind). */
  private logical(phys: string): string {
    const hit = this.maps[this.mode].get(phys);
    if (hit) return hit;
    return this.claimed[this.mode].has(phys) ? '' : phys;
  }
  /** Is the key for this (default) code held right now? */
  held(code: string) {
    for (const k of this.keys) if (this.logical(k) === code) return true;
    return false;
  }
  /** Alt is held: the cursor is free (pointer lock released). */
  private altHeld = false;
  private wantLock = false;
  private drag: { id: number; x: number; y: number } | null = null;
  private stick: { id: number; ox: number; oy: number; x: number; y: number } | null = null;

  constructor(private el: HTMLElement) {
    this.rebind();
    onSettings(() => this.rebind());
    window.addEventListener('keydown', (e) => {
      if (this.capture) {
        e.preventDefault();
        if (!e.repeat) this.capture(e.code);
        return;
      }
      if (e.code === 'AltLeft' || e.code === 'AltRight') {
        // Hold Alt: show the cursor and let it move; release Alt: lock it again.
        e.preventDefault();
        if (!this.altHeld) {
          this.altHeld = true;
          if (document.pointerLockElement) document.exitPointerLock();
        }
        return;
      }
      if (this.suspended) {
        // Only Esc / F10 reach the game (they close the screen); sliders keep their arrow keys.
        if ((e.code === 'Escape' || e.code === 'F10') && !e.repeat) this.onKey?.(e.code);
        if (e.code === 'F10' || e.code === 'Tab') e.preventDefault();
        return;
      }
      const code = this.logical(e.code);
      if (/^F(3|6|7|9|10)$/.test(e.code) || this.maps[this.mode].has(e.code) || this.locked) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (code) this.onKey?.(code);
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
      this.yaw -= e.movementX * 0.0035 * settings.sens;
      this.pitch = Math.min(this.pitchMax, Math.max(this.pitchMin, this.pitch + e.movementY * 0.0028 * settings.sens * (settings.invertY ? -1 : 1)));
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
      this.pitch = Math.min(this.pitchMax, Math.max(this.pitchMin < -1.2 ? this.pitchMin : 0.05, this.pitch + dy * 0.004));
    }
  }

  private up(e: PointerEvent) {
    if (this.stick && e.pointerId === this.stick.id) this.stick = null;
    if (this.drag && e.pointerId === this.drag.id) this.drag = null;
  }

  update() {
    let b = 0;
    if (!this.enabled || this.suspended) {
      this.bits = 0;
      return;
    }
    // Arrow keys belong to the phone (GTA); WASD moves (or whatever the player bound).
    for (const k of this.keys) {
      const c = this.logical(k);
      if (c === 'KeyW') b |= BIT.FWD;
      else if (c === 'KeyS') b |= BIT.BACK;
      else if (c === 'KeyA') b |= BIT.LEFT;
      else if (c === 'KeyD') b |= BIT.RIGHT;
      else if (c === 'ShiftLeft' || c === 'ShiftRight') b |= BIT.RUN;
    }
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
