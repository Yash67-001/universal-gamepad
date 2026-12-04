import { useEffect, useRef, useState, useCallback } from 'react';
import { MotionConfig } from '@universal-gamepad/shared-protocol';

export interface MotionTelemetry {
  sensorReceiving: boolean;
  needsHttps: boolean;
  permissionError: string | null;
  rollDeg: number;
  pitchDeg: number;
  yawDeg: number;
  steerValue: number;
}

export interface EnableMotionResult {
  ok: boolean;
  reason?: 'needs_https' | 'denied' | 'unsupported';
  message?: string;
}

interface UseMotionControllerOptions {
  config: MotionConfig;
  onMotionAxes: (
    leftX: number | null,
    leftY: number | null,
    rightX: number | null,
    rightY: number | null
  ) => void;
  onMouseMove: (dx: number, dy: number) => void;
}

function shortestAngleDiff(current: number, baseline: number): number {
  let diff = current - baseline;
  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;
  return diff;
}

function normalizeTiltAxis(deg: number, deadzoneDeg: number, maxAngleDeg: number, sensitivity: number): number {
  const abs = Math.abs(deg);
  if (abs <= deadzoneDeg) return 0;
  const effectiveMax = Math.max(deadzoneDeg + 5, maxAngleDeg / Math.max(0.4, sensitivity));
  const scaled = Math.min(1.0, (abs - deadzoneDeg) / (effectiveMax - deadzoneDeg));
  const sign = deg >= 0 ? 1 : -1;
  return Math.round(sign * scaled * 1000) / 1000;
}

function getOrientationSign(): number {
  if (typeof window === 'undefined') return 1;
  const angle =
    window.screen?.orientation?.angle ??
    ((window as unknown as { orientation?: number }).orientation ?? 90);
  // 90 = landscape-primary (USB on right), 270 or -90 = landscape-secondary (USB on left)
  if (angle === 270 || angle === -90) return -1;
  return 1;
}

export function useMotionController({
  config,
  onMotionAxes,
  onMouseMove,
}: UseMotionControllerOptions) {
  const [telemetry, setTelemetry] = useState<MotionTelemetry>({
    sensorReceiving: false,
    needsHttps: false,
    permissionError: null,
    rollDeg: 0,
    pitchDeg: 0,
    yawDeg: 0,
    steerValue: 0,
  });

  const baselineRef = useRef<{ alpha: number; beta: number; gamma: number } | null>(null);
  const lastSampleRef = useRef<{ alpha: number; beta: number; gamma: number } | null>(null);
  const smoothRef = useRef<{ roll: number; pitch: number; yaw: number }>({ roll: 0, pitch: 0, yaw: 0 });
  const receivedEventRef = useRef(false);

  const onMotionAxesRef = useRef(onMotionAxes);
  onMotionAxesRef.current = onMotionAxes;
  const onMouseMoveRef = useRef(onMouseMove);
  onMouseMoveRef.current = onMouseMove;

  const recenter = useCallback(() => {
    if (lastSampleRef.current) {
      baselineRef.current = { ...lastSampleRef.current };
    } else {
      baselineRef.current = null;
    }
    smoothRef.current = { roll: 0, pitch: 0, yaw: 0 };
    onMotionAxesRef.current(null, null, null, null);
    setTelemetry((prev) => ({
      ...prev,
      rollDeg: 0,
      pitchDeg: 0,
      yawDeg: 0,
      steerValue: 0,
    }));
  }, []);

  const requestMotionPermission = useCallback(async (): Promise<EnableMotionResult> => {
    if (typeof window === 'undefined') {
      return { ok: false, reason: 'unsupported', message: 'Motion sensors unavailable.' };
    }

    const isSecure =
      window.isSecureContext ||
      window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';

    type DeviceSensorPerm = { requestPermission?: () => Promise<'granted' | 'denied'> };
    const DO = typeof DeviceOrientationEvent !== 'undefined' ? (DeviceOrientationEvent as unknown as DeviceSensorPerm) : undefined;
    const DM = typeof DeviceMotionEvent !== 'undefined' ? (DeviceMotionEvent as unknown as DeviceSensorPerm) : undefined;

    if (!DO && !DM) {
      return {
        ok: false,
        reason: isSecure ? 'unsupported' : 'needs_https',
        message: isSecure
          ? 'This browser does not support gyroscope/tilt sensors.'
          : 'iOS & Chrome require HTTPS for Motion/Gyroscope sensors. Tap "Switch to HTTPS (Port 8443)" below.',
      };
    }

    // Check iOS 13+ permission API (must run inside click/tap gesture)
    try {
      if (DO && typeof DO.requestPermission === 'function') {
        const res = await DO.requestPermission();
        if (res !== 'granted') {
          setTelemetry((prev) => ({
            ...prev,
            permissionError: 'Motion permission denied in Safari.',
          }));
          return {
            ok: false,
            reason: 'denied',
            message: 'Safari denied Motion permission. Reload the tab to prompt again.',
          };
        }
      }
      if (DM && typeof DM.requestPermission === 'function') {
        try {
          await DM.requestPermission();
        } catch {
          // Optional extra permission
        }
      }
    } catch (err) {
      if (!isSecure) {
        setTelemetry((prev) => ({
          ...prev,
          needsHttps: true,
          permissionError: 'HTTPS is required on iPhone Safari for Motion/Gyroscope sensors.',
        }));
        return {
          ok: false,
          reason: 'needs_https',
          message: 'iOS Safari blocks Gyro/Motion sensors on http://. Use HTTPS Mode (Port 8443).',
        };
      }
      const msg = (err as Error)?.message || 'Failed to request motion sensor access.';
      setTelemetry((prev) => ({ ...prev, permissionError: msg }));
      return { ok: false, reason: 'denied', message: msg };
    }

    if (!isSecure) {
      setTelemetry((prev) => ({
        ...prev,
        needsHttps: true,
        permissionError: 'HTTPS required for Safari Gyro/Motion sensors.',
      }));
      return {
        ok: false,
        reason: 'needs_https',
        message: 'Switch to HTTPS Mode (Port 8443) to unlock mobile Gyro & Tilt sensors.',
      };
    }

    setTelemetry((prev) => ({ ...prev, needsHttps: false, permissionError: null }));
    baselineRef.current = null;
    smoothRef.current = { roll: 0, pitch: 0, yaw: 0 };
    return { ok: true };
  }, []);

  useEffect(() => {
    if (!config.enabled) {
      onMotionAxesRef.current(null, null, null, null);
      baselineRef.current = null;
      receivedEventRef.current = false;
      setTelemetry((prev) => ({
        ...prev,
        sensorReceiving: false,
        steerValue: 0,
        rollDeg: 0,
        pitchDeg: 0,
        yawDeg: 0,
      }));
      return;
    }

    let lastMouseAlpha: number | null = null;
    let lastMouseGamma: number | null = null;
    let lastTelemetryPaint = 0;

    if (config.mode === 'mouse') {
      onMotionAxesRef.current(null, null, null, null);
    }

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.alpha === null && e.beta === null && e.gamma === null) return;

      const alpha = e.alpha ?? 0;
      const beta = e.beta ?? 0;
      const gamma = e.gamma ?? 0;

      receivedEventRef.current = true;
      lastSampleRef.current = { alpha, beta, gamma };

      if (!baselineRef.current) {
        baselineRef.current = { alpha, beta, gamma };
      }

      const orientSign = getOrientationSign();
      const isPortrait =
        typeof window !== 'undefined' && window.innerHeight > window.innerWidth;

      // In landscape mode: beta = wheel roll left/right, gamma = screen pitch forward/back
      // In portrait fallback: gamma = roll left/right, beta = pitch forward/back
      const rawRoll = isPortrait
        ? shortestAngleDiff(gamma, baselineRef.current.gamma)
        : shortestAngleDiff(beta, baselineRef.current.beta) * orientSign;

      const rawPitch = isPortrait
        ? shortestAngleDiff(beta, baselineRef.current.beta)
        : shortestAngleDiff(gamma, baselineRef.current.gamma) * orientSign;

      const rawYaw = shortestAngleDiff(alpha, baselineRef.current.alpha);

      // Smooth low-pass filter to eliminate MEMS sensor micro-noise
      const ema = 0.35;
      smoothRef.current.roll = smoothRef.current.roll * (1 - ema) + rawRoll * ema;
      smoothRef.current.pitch = smoothRef.current.pitch * (1 - ema) + rawPitch * ema;
      smoothRef.current.yaw = smoothRef.current.yaw * (1 - ema) + rawYaw * ema;

      let steerVal = 0;

      if (config.mode === 'steering') {
        steerVal = normalizeTiltAxis(
          smoothRef.current.roll,
          config.deadzoneDeg,
          config.maxAngleDeg,
          config.sensitivity
        );
        onMotionAxesRef.current(steerVal, null, null, null);
      } else if (config.mode === 'aim') {
        // Right Stick analog X from yaw/roll blend, Y from pitch
        const aimX = normalizeTiltAxis(
          -smoothRef.current.yaw,
          config.deadzoneDeg,
          config.maxAngleDeg,
          config.sensitivity
        );
        const pitchInput = config.invertY ? -smoothRef.current.pitch : smoothRef.current.pitch;
        const aimY = normalizeTiltAxis(
          pitchInput,
          config.deadzoneDeg,
          config.maxAngleDeg,
          config.sensitivity
        );
        steerVal = aimX;
        onMotionAxesRef.current(null, null, aimX, aimY);
      } else if (config.mode === 'mouse') {
        if (lastMouseAlpha !== null && lastMouseGamma !== null) {
          const dAlpha = shortestAngleDiff(alpha, lastMouseAlpha);
          const dGamma = shortestAngleDiff(gamma, lastMouseGamma) * orientSign;
          const gain = 14 * config.sensitivity;
          const dx = Math.abs(dAlpha) > 0.08 ? -dAlpha * gain : 0;
          const pitchSign = config.invertY ? -1 : 1;
          const dy = Math.abs(dGamma) > 0.08 ? dGamma * gain * pitchSign : 0;
          if (dx !== 0 || dy !== 0) {
            onMouseMoveRef.current(dx, dy);
          }
        }
        lastMouseAlpha = alpha;
        lastMouseGamma = gamma;
      }

      const now = Date.now();
      if (now - lastTelemetryPaint > 80) {
        lastTelemetryPaint = now;
        setTelemetry((prev) => ({
          ...prev,
          sensorReceiving: true,
          needsHttps: false,
          rollDeg: Math.round(smoothRef.current.roll),
          pitchDeg: Math.round(smoothRef.current.pitch),
          yawDeg: Math.round(smoothRef.current.yaw),
          steerValue: steerVal,
        }));
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);

    // Check after 900ms if sensor events actually arrived
    const sensorCheckTimer = setTimeout(() => {
      if (!receivedEventRef.current && !window.isSecureContext) {
        setTelemetry((prev) => ({
          ...prev,
          needsHttps: true,
          permissionError: 'No sensor stream on HTTP. Switch to HTTPS (Port 8443) for Safari Motion.',
        }));
      }
    }, 900);

    return () => {
      clearTimeout(sensorCheckTimer);
      window.removeEventListener('deviceorientation', handleOrientation);
      onMotionAxesRef.current(null, null, null, null);
    };
  }, [
    config.enabled,
    config.mode,
    config.sensitivity,
    config.deadzoneDeg,
    config.maxAngleDeg,
    config.invertY,
  ]);

  return {
    telemetry,
    requestMotionPermission,
    recenter,
  };
}
