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
  // 90 = landscape-primary, 270 or -90 = landscape-secondary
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
  const hasRotationRateRef = useRef(false);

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

    if (!isSecure) {
      setTelemetry((prev) => ({
        ...prev,
        needsHttps: true,
        permissionError: 'Mobile Safari and Chrome require HTTPS (Port 8443) for Motion/Gyro sensors.',
      }));
      return {
        ok: false,
        reason: 'needs_https',
        message: 'Switch to HTTPS Mode (Port 8443) to unlock mobile Gyro & Tilt sensors.',
      };
    }

    if (!DO && !DM) {
      setTelemetry((prev) => ({
        ...prev,
        permissionError: 'This browser does not expose gyroscope/tilt sensors.',
      }));
      return {
        ok: false,
        reason: 'unsupported',
        message: 'This browser does not support gyroscope/tilt sensors.',
      };
    }

    // Check iOS 13+ permission API (must run inside direct tap handler)
    try {
      let doGranted = true;
      if (DO && typeof DO.requestPermission === 'function') {
        const res = await DO.requestPermission();
        doGranted = res === 'granted';
      }
      if (DM && typeof DM.requestPermission === 'function') {
        try {
          const dmRes = await DM.requestPermission();
          if (!doGranted && dmRes !== 'granted') {
            doGranted = false;
          }
        } catch {
          // Optional extra permission
        }
      }

      if (!doGranted) {
        setTelemetry((prev) => ({
          ...prev,
          permissionError: 'Motion permission denied in Safari. Reload tab or check Safari settings.',
        }));
        return {
          ok: false,
          reason: 'denied',
          message: 'Safari denied Motion permission. Reload the tab to prompt again.',
        };
      }
    } catch (err) {
      const msg = (err as Error)?.message || 'Failed to request motion sensor access.';
      setTelemetry((prev) => ({ ...prev, permissionError: msg }));
      return { ok: false, reason: 'denied', message: msg };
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
      hasRotationRateRef.current = false;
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
    let lastMotionMs = 0;
    let lastTelemetryPaint = 0;

    if (config.mode === 'mouse') {
      onMotionAxesRef.current(null, null, null, null);
    }

    const paintTelemetry = (roll: number, pitch: number, yaw: number, steerValue: number) => {
      const now = Date.now();
      if (now - lastTelemetryPaint > 60) {
        lastTelemetryPaint = now;
        setTelemetry((prev) => ({
          ...prev,
          sensorReceiving: true,
          needsHttps: false,
          permissionError: null,
          rollDeg: Math.round(roll),
          pitchDeg: Math.round(pitch),
          yawDeg: Math.round(yaw),
          steerValue,
        }));
      }
    };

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

      const rawRoll = isPortrait
        ? shortestAngleDiff(gamma, baselineRef.current.gamma)
        : shortestAngleDiff(beta, baselineRef.current.beta) * orientSign;

      const rawPitch = isPortrait
        ? shortestAngleDiff(beta, baselineRef.current.beta)
        : shortestAngleDiff(gamma, baselineRef.current.gamma) * orientSign;

      const rawYaw = shortestAngleDiff(alpha, baselineRef.current.alpha);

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
      } else if (config.mode === 'mouse' && !hasRotationRateRef.current) {
        // Fallback when DeviceMotion rotationRate isn't emitted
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

      paintTelemetry(smoothRef.current.roll, smoothRef.current.pitch, smoothRef.current.yaw, steerVal);
    };

    const handleDeviceMotion = (e: DeviceMotionEvent) => {
      const rr = e.rotationRate;
      const acc = e.accelerationIncludingGravity;
      if (!rr && !acc) return;

      const now = performance.now();
      const dt = lastMotionMs > 0 ? Math.min(0.05, (now - lastMotionMs) / 1000) : 0.016;
      lastMotionMs = now;

      if (rr && (rr.alpha !== null || rr.beta !== null || rr.gamma !== null)) {
        const rAlpha = rr.alpha ?? 0;
        const rBeta = rr.beta ?? 0;
        const rGamma = rr.gamma ?? 0;
        const isPortrait = typeof window !== 'undefined' && window.innerHeight > window.innerWidth;
        const orientSign = getOrientationSign();

        if (Math.abs(rAlpha) + Math.abs(rBeta) + Math.abs(rGamma) > 0.01) {
          hasRotationRateRef.current = true;
          receivedEventRef.current = true;
        }

        if (config.mode === 'mouse') {
          // Direct gimbal-lock-free gyro Air Mouse via angular velocity (deg/s)
          const rawYawRate = isPortrait ? rAlpha : rAlpha - rBeta * 0.45 * orientSign;
          const rawPitchRate = isPortrait ? rBeta : rGamma * orientSign;
          const rateDeadzone = 2.0; // deg/s filter against hand tremor
          const scale = 15 * config.sensitivity * dt;

          const dx = Math.abs(rawYawRate) > rateDeadzone ? -rawYawRate * scale : 0;
          const pitchSign = config.invertY ? -1 : 1;
          const dy = Math.abs(rawPitchRate) > rateDeadzone ? -rawPitchRate * scale * pitchSign : 0;

          if (dx !== 0 || dy !== 0) {
            onMouseMoveRef.current(dx, dy);
          }
          // Integrate light relative roll/yaw display if DeviceOrientation didn't fire
          if (!lastSampleRef.current) {
            smoothRef.current.yaw = Math.max(-90, Math.min(90, smoothRef.current.yaw + rawYawRate * dt));
            smoothRef.current.pitch = Math.max(-90, Math.min(90, smoothRef.current.pitch + rawPitchRate * dt));
            paintTelemetry(smoothRef.current.roll, smoothRef.current.pitch, smoothRef.current.yaw, 0);
          }
        }
      }

      // Gravity-vector fallback if DeviceOrientation events didn't arrive (e.g. Android WebView quirks)
      if (!lastSampleRef.current && acc && acc.x !== null && acc.y !== null && acc.z !== null) {
        receivedEventRef.current = true;
        const isPortrait = typeof window !== 'undefined' && window.innerHeight > window.innerWidth;
        const gx = acc.x ?? 0;
        const gy = acc.y ?? 0;
        const gz = acc.z ?? 0;
        const norm = Math.hypot(gx, gy, gz) || 9.81;
        const rollFromAcc = (Math.asin(Math.max(-1, Math.min(1, (isPortrait ? gx : gy) / norm))) * 180) / Math.PI;
        const pitchFromAcc = (Math.asin(Math.max(-1, Math.min(1, (isPortrait ? gy : gx) / norm))) * 180) / Math.PI;
        smoothRef.current.roll = smoothRef.current.roll * 0.65 + rollFromAcc * 0.35;
        smoothRef.current.pitch = smoothRef.current.pitch * 0.65 + pitchFromAcc * 0.35;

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
          const aimX = normalizeTiltAxis(
            smoothRef.current.roll,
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
        }
        paintTelemetry(smoothRef.current.roll, smoothRef.current.pitch, smoothRef.current.yaw, steerVal);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    window.addEventListener('devicemotion', handleDeviceMotion);

    const sensorCheckTimer = setTimeout(() => {
      if (!receivedEventRef.current) {
        if (!window.isSecureContext) {
          setTelemetry((prev) => ({
            ...prev,
            needsHttps: true,
            permissionError: 'No sensor stream on HTTP. Switch to HTTPS (Port 8443) for Safari Motion.',
          }));
        } else {
          setTelemetry((prev) => ({
            ...prev,
            permissionError:
              'Waiting for device gyroscope data. On iPhone open in Safari (not Home Screen icon) and enable Settings > Safari > Motion & Orientation Access.',
          }));
        }
      }
    }, 1200);

    return () => {
      clearTimeout(sensorCheckTimer);
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('devicemotion', handleDeviceMotion);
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
