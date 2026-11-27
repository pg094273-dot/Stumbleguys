import { ControlMode } from '../types';

export interface UnifiedInputState {
  moveX: number; // [-1, 1] relativo a pantalla (izquierda/derecha)
  moveY: number; // [-1, 1] relativo a pantalla (arriba/abajo)
  jumpPressed: boolean; // edge trigger
  slidePressed: boolean; // edge trigger
  pausePressed: boolean; // edge trigger
  camYawDelta: number;
  camPitchDelta: number;
  detectedMode: 'touch' | 'gamepad';
}

export class InputManager {
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchJumpQueued = false;
  private touchSlideQueued = false;
  private camYawQueue = 0;
  private camPitchQueue = 0;

  private prevKeyJump = false;
  private prevKeySlide = false;
  private prevKeyPause = false;

  private prevPadJump = false;
  private prevPadSlide = false;
  private prevPadPause = false;

  private lastDetectedMode: 'touch' | 'gamepad' =
    typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0)
      ? 'touch'
      : 'gamepad';

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      this.lastDetectedMode = 'gamepad';
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onGamepadConnected = () => {
    this.lastDetectedMode = 'gamepad';
  };

  public attach(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('gamepadconnected', this.onGamepadConnected);
  }

  public detach(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('gamepadconnected', this.onGamepadConnected);
    this.keys.clear();
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMoveX = x;
    this.touchMoveY = y;
    if (Math.abs(x) > 0.05 || Math.abs(y) > 0.05) {
      this.lastDetectedMode = 'touch';
    }
  }

  public triggerTouchJump(): void {
    this.touchJumpQueued = true;
    this.lastDetectedMode = 'touch';
  }

  public triggerTouchSlide(): void {
    this.touchSlideQueued = true;
    this.lastDetectedMode = 'touch';
  }

  public addCameraDelta(dx: number, dy: number): void {
    this.camYawQueue += dx;
    this.camPitchQueue += dy;
  }

  public poll(preferredMode: ControlMode, dt: number, sensitivity = 1): UnifiedInputState {
    let moveX = this.touchMoveX;
    let moveY = this.touchMoveY;
    let jumpPressed = this.touchJumpQueued;
    let slidePressed = this.touchSlideQueued;
    let pausePressed = false;
    let camYawDelta = this.camYawQueue;
    let camPitchDelta = this.camPitchQueue;

    this.touchJumpQueued = false;
    this.touchSlideQueued = false;
    this.camYawQueue = 0;
    this.camPitchQueue = 0;

    // 1. Teclado (WASD / Flechas / Espacio / Shift)
    let kx = 0;
    let ky = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ky -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ky += 1;

    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      moveX = kx / len;
      moveY = ky / len;
      this.lastDetectedMode = 'gamepad';
    }

    if (this.keys.has('KeyQ')) camYawDelta += 2.1 * dt * sensitivity;
    if (this.keys.has('KeyE')) camYawDelta -= 2.1 * dt * sensitivity;

    const keyJump = this.keys.has('Space');
    if (keyJump && !this.prevKeyJump) jumpPressed = true;
    this.prevKeyJump = keyJump;

    const keySlide = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('KeyF');
    if (keySlide && !this.prevKeySlide) slidePressed = true;
    this.prevKeySlide = keySlide;

    const keyPause = this.keys.has('Escape') || this.keys.has('KeyP');
    if (keyPause && !this.prevKeyPause) pausePressed = true;
    this.prevKeyPause = keyPause;

    // 2. Mando Bluetooth / Gamepad Android TV
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad || !pad.connected) continue;
      const deadzone = 0.16;
      let gx = Math.abs(pad.axes[0] ?? 0) > deadzone ? pad.axes[0] : 0;
      let gy = Math.abs(pad.axes[1] ?? 0) > deadzone ? pad.axes[1] : 0;

      // Cruceta digital (D-Pad)
      if (pad.buttons[14]?.pressed) gx = -1;
      if (pad.buttons[15]?.pressed) gx = 1;
      if (pad.buttons[12]?.pressed) gy = -1;
      if (pad.buttons[13]?.pressed) gy = 1;

      if (Math.abs(gx) > 0.05 || Math.abs(gy) > 0.05) {
        moveX = gx;
        moveY = gy;
        this.lastDetectedMode = 'gamepad';
      }

      // Stick derecho para camara
      const rx = Math.abs(pad.axes[2] ?? 0) > deadzone ? pad.axes[2] : 0;
      const ry = Math.abs(pad.axes[3] ?? 0) > deadzone ? pad.axes[3] : 0;
      if (rx !== 0 || ry !== 0) {
        camYawDelta -= rx * 2.4 * dt * sensitivity;
        camPitchDelta += ry * 1.5 * dt * sensitivity;
        this.lastDetectedMode = 'gamepad';
      }

      const padJump = Boolean(pad.buttons[0]?.pressed); // A / Cruz
      if (padJump && !this.prevPadJump) {
        jumpPressed = true;
        this.lastDetectedMode = 'gamepad';
      }
      this.prevPadJump = padJump;

      const padSlide = Boolean(pad.buttons[1]?.pressed || pad.buttons[2]?.pressed); // B / X
      if (padSlide && !this.prevPadSlide) {
        slidePressed = true;
        this.lastDetectedMode = 'gamepad';
      }
      this.prevPadSlide = padSlide;

      const padPause = Boolean(pad.buttons[9]?.pressed); // Start
      if (padPause && !this.prevPadPause) {
        pausePressed = true;
      }
      this.prevPadPause = padPause;
      break;
    }

    const detectedMode: 'touch' | 'gamepad' =
      preferredMode === 'touch'
        ? 'touch'
        : preferredMode === 'gamepad'
        ? 'gamepad'
        : this.lastDetectedMode;

    return {
      moveX,
      moveY,
      jumpPressed,
      slidePressed,
      pausePressed,
      camYawDelta,
      camPitchDelta,
      detectedMode,
    };
  }
}
