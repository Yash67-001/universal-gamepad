import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';
import { ControllerState, ControllerProfile } from '@universal-gamepad/shared-protocol';
import { DEFAULT_PROFILES } from '@universal-gamepad/controller-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Verified against macOS HIToolbox Events.h (kVK_*)
export const MACOS_KEY_CODES: Record<string, number> = {
  // Arrow keys
  ArrowUp: 126,
  ArrowDown: 125,
  ArrowLeft: 123,
  ArrowRight: 124,

  // WASD
  KeyW: 13,
  KeyA: 0,
  KeyS: 1,
  KeyD: 2,

  // Action / Modifier keys
  Space: 49,
  ShiftLeft: 56,
  ShiftRight: 60,
  ControlLeft: 59,
  AltLeft: 58,
  Enter: 36,
  Return: 36,
  Escape: 53,
  Tab: 48,
  Backspace: 51,
  F1: 122,

  // Digits
  Digit1: 18,
  Digit2: 19,
  Digit3: 20,
  Digit4: 21,

  // Alpha keys
  KeyC: 8,
  KeyE: 14,
  KeyQ: 12,
  KeyF: 3,
  KeyG: 5,
  KeyH: 4,
  KeyR: 15,
  KeyT: 17,
  KeyZ: 6,
  KeyX: 7,
  KeyV: 9,
  KeyB: 11,
  KeyI: 34,
  KeyJ: 38,
  KeyK: 40,
  KeyL: 37,
};

export class InputEngine {
  private activeProfile: ControllerProfile;
  private activeKeys = new Set<string>();
  private lastState: ControllerState | null = null;
  private neutralWatchdogTimer: NodeJS.Timeout | null = null;
  private readonly watchdogTimeoutMs = 650;

  // Native macOS Synthesizer child process
  private synthesizerProc: ChildProcess | null = null;
  private downKeyCodes = new Set<number>();
  private isMouseDown = false;
  private isRightMouseDown = false;
  private axTrusted: boolean | null = null;

  constructor(profile: ControllerProfile = DEFAULT_PROFILES.xbox) {
    this.activeProfile = profile;
    this.initNativeSynthesizer();
  }

  private initNativeSynthesizer(): void {
    if (os.platform() !== 'darwin') return;

    const potentialPaths = [
      path.resolve(process.cwd(), 'native/macos/mac_input_synthesizer'),
      path.resolve(__dirname, '../../../../native/macos/mac_input_synthesizer'),
      path.resolve(__dirname, '../../../native/macos/mac_input_synthesizer'),
    ];

    const binPath = potentialPaths.find((p) => fs.existsSync(p));
    if (!binPath) {
      console.warn('mac_input_synthesizer binary not found in standard paths');
      return;
    }

    try {
      this.synthesizerProc = spawn(binPath, [], {
        stdio: ['pipe', 'pipe', 'ignore'],
      });

      this.synthesizerProc.stdout?.on('data', (chunk: Buffer) => {
        const text = chunk.toString();
        if (text.includes('AX_TRUSTED:1')) {
          this.axTrusted = true;
        } else if (text.includes('AX_TRUSTED:0')) {
          this.axTrusted = false;
          console.warn(
            '⚠️  [InputEngine] Accessibility permission NOT granted to host app. Enable it in System Settings > Privacy & Security > Accessibility.'
          );
        }
      });

      this.synthesizerProc.on('exit', () => {
        this.synthesizerProc = null;
        this.downKeyCodes.clear();
      });
    } catch (err) {
      console.warn('Failed to launch native input synthesizer:', err);
    }
  }

  public isAccessibilityGranted(): boolean {
    return this.axTrusted !== false;
  }

  public setProfile(profile: ControllerProfile): void {
    this.activeProfile = profile;
  }

  public setProfileByType(profileType: string): void {
    const found = DEFAULT_PROFILES[profileType];
    if (found) {
      this.activeProfile = found;
    }
  }

  public getProfile(): ControllerProfile {
    return this.activeProfile;
  }

  /**
   * Computes the conflict-free target key set for the current controller state & active profile,
   * then emits exact KEYDOWN / KEYUP transitions to macOS WindowServer.
   */
  public processState(state: ControllerState): void {
    this.lastState = state;
    this.resetWatchdog();

    const desiredKeys = new Set<string>();
    const b = state.buttons;
    const ax = state.axes;
    const tr = state.triggers;

    // 1. LEFT STICK (WASD Movement)
    if (ax.leftX < -0.22) desiredKeys.add('KeyA');
    if (ax.leftX > 0.22) desiredKeys.add('KeyD');
    if (ax.leftY > 0.22) desiredKeys.add('KeyW');
    if (ax.leftY < -0.22) desiredKeys.add('KeyS');

    // 2. D-PAD (Arrow Keys)
    if (b.dpadUp) desiredKeys.add('ArrowUp');
    if (b.dpadDown) desiredKeys.add('ArrowDown');
    if (b.dpadLeft) desiredKeys.add('ArrowLeft');
    if (b.dpadRight) desiredKeys.add('ArrowRight');

    // 3. RIGHT STICK (360° Camera Look / IJKL, completely decoupled from Mouse Cursor)
    if (ax.rightX < -0.25) desiredKeys.add('KeyJ');
    if (ax.rightX > 0.25) desiredKeys.add('KeyL');
    if (ax.rightY > 0.25) desiredKeys.add('KeyI');
    if (ax.rightY < -0.25) desiredKeys.add('KeyK');

    // 4. FACE, SHOULDER, TRIGGER, STICK-CLICK & CENTER BUTTONS (Profile-Aware, Zero Collision)
    if (this.activeProfile.type === 'racing') {
      if (tr.r2 > 0.12 || b.a) desiredKeys.add('KeyW');
      if (tr.l2 > 0.12 || b.b) desiredKeys.add('KeyS');
      if (b.x || b.l1 || b.r1) desiredKeys.add('ShiftLeft');
      if (b.a && tr.r2 <= 0.12) desiredKeys.add('Space');
      if (b.y) desiredKeys.add('KeyC');
      if (b.l3) desiredKeys.add('KeyH');
      if (b.r3) desiredKeys.add('KeyV');
    } else if (this.activeProfile.type === 'arcade') {
      if (b.a) desiredKeys.add('Digit1');
      if (b.b) desiredKeys.add('Digit2');
      if (b.x) desiredKeys.add('Digit3');
      if (b.y) desiredKeys.add('Digit4');
      if (b.l1) desiredKeys.add('KeyQ');
      if (b.r1) desiredKeys.add('KeyR');
      if (tr.l2 > 0.12) desiredKeys.add('ShiftLeft');
      if (tr.r2 > 0.12) desiredKeys.add('KeyF');
      if (b.l3) desiredKeys.add('KeyC');
      if (b.r3) desiredKeys.add('KeyV');
    } else {
      // Standard Conflict-Free Mapping (Xbox, PlayStation, Nintendo, KBM, Generic)
      if (b.a) desiredKeys.add('Space');
      if (b.b) desiredKeys.add('KeyZ');
      if (b.x) desiredKeys.add('KeyX');
      if (b.y) desiredKeys.add('KeyE');
      if (b.l1) desiredKeys.add('KeyQ');
      if (b.r1) desiredKeys.add('KeyR');
      if (tr.l2 > 0.12) desiredKeys.add('ShiftLeft');
      if (tr.r2 > 0.12) desiredKeys.add('KeyF');
      if (b.l3) desiredKeys.add('KeyC');
      if (b.r3) desiredKeys.add('KeyV');
    }

    // Center Console Buttons
    if (b.start) desiredKeys.add('Escape');
    if (b.select) desiredKeys.add('Tab');
    if (b.home) desiredKeys.add('Return');

    // Reconcile active keys in a single collision-free pass
    for (const prevKey of Array.from(this.activeKeys)) {
      if (!desiredKeys.has(prevKey)) {
        this.syncKey(prevKey, false);
      }
    }
    for (const nextKey of desiredKeys) {
      if (!this.activeKeys.has(nextKey)) {
        this.syncKey(nextKey, true);
      }
    }
  }

  private syncKey(keyName: string, isPressed: boolean): void {
    const code = MACOS_KEY_CODES[keyName];

    if (isPressed) {
      this.activeKeys.add(keyName);
      if (code !== undefined) {
        this.setKeyNative(code, true);
      }
    } else {
      this.activeKeys.delete(keyName);
      if (code !== undefined) {
        this.setKeyNative(code, false);
      }
    }
  }

  private setKeyNative(code: number, down: boolean): void {
    if (!this.synthesizerProc?.stdin?.writable) return;
    if (down) {
      if (!this.downKeyCodes.has(code)) {
        this.downKeyCodes.add(code);
        this.synthesizerProc.stdin.write(`KEYDOWN ${code}\n`);
      }
    } else {
      if (this.downKeyCodes.has(code)) {
        this.downKeyCodes.delete(code);
        this.synthesizerProc.stdin.write(`KEYUP ${code}\n`);
      }
    }
  }

  public setMouseNative(down: boolean): void {
    this.clickMouseNative('left', down);
  }

  public clickMouseNative(button: 'left' | 'right', down: boolean): void {
    if (!this.synthesizerProc?.stdin?.writable) return;
    const btnCode = button === 'right' ? 1 : 0;
    if (down) {
      if (button === 'right') this.isRightMouseDown = true;
      else this.isMouseDown = true;
      this.synthesizerProc.stdin.write(`MOUSEDOWN ${btnCode}\n`);
    } else {
      if (button === 'right') this.isRightMouseDown = false;
      else this.isMouseDown = false;
      this.synthesizerProc.stdin.write(`MOUSEUP ${btnCode}\n`);
    }
  }

  public triggerMouseClick(button: 'left' | 'right'): void {
    if (!this.synthesizerProc?.stdin?.writable) return;
    const btnCode = button === 'right' ? 1 : 0;
    this.synthesizerProc.stdin.write(`MOUSECLICK ${btnCode}\n`);
  }

  public moveMouseNative(dx: number, dy: number): void {
    if (!this.synthesizerProc?.stdin?.writable) return;
    this.synthesizerProc.stdin.write(`MOUSEMOVE ${dx.toFixed(1)} ${dy.toFixed(1)}\n`);
  }

  public scrollMouseNative(deltaY: number): void {
    if (!this.synthesizerProc?.stdin?.writable) return;
    this.synthesizerProc.stdin.write(`MOUSESCROLL ${deltaY.toFixed(1)}\n`);
  }

  /**
   * Resets watchdog timer. If no inputs arrive for 650ms, flush all pressed keys to avoid stuck buttons!
   */
  private resetWatchdog(): void {
    if (this.neutralWatchdogTimer) {
      clearTimeout(this.neutralWatchdogTimer);
    }
    this.neutralWatchdogTimer = setTimeout(() => {
      this.flushToNeutral();
    }, this.watchdogTimeoutMs);
  }

  public flushToNeutral(): void {
    if (this.synthesizerProc?.stdin?.writable) {
      for (const code of this.downKeyCodes) {
        this.synthesizerProc.stdin.write(`KEYUP ${code}\n`);
      }
      if (this.isMouseDown) {
        this.synthesizerProc.stdin.write('MOUSEUP 0\n');
        this.isMouseDown = false;
      }
      if (this.isRightMouseDown) {
        this.synthesizerProc.stdin.write('MOUSEUP 1\n');
        this.isRightMouseDown = false;
      }
    }
    this.downKeyCodes.clear();
    this.activeKeys.clear();
    this.lastState = null;
  }

  public getActiveKeys(): string[] {
    return Array.from(this.activeKeys);
  }

  public getLastState(): ControllerState | null {
    return this.lastState;
  }
}
