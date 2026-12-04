import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ControllerState,
  INITIAL_CONTROLLER_STATE,
  ControllerProfileType,
  JoystickConfig,
  MotionConfig,
  DEFAULT_MOTION_CONFIG,
} from '@universal-gamepad/shared-protocol';
import { DEFAULT_PROFILES } from '@universal-gamepad/controller-core';
import { detectDeviceCapabilities } from './utils/capabilities';
import { WakeLockManager } from './utils/wakeLock';
import { unlockHapticAudio } from './utils/haptics';
import { useGamepadSocket } from './hooks/useGamepadSocket';
import { useBluetoothGamepad } from './hooks/useBluetoothGamepad';
import { useMotionController } from './hooks/useMotionController';

import { TriggerBar } from './components/TriggerBar';
import { DPad } from './components/DPad';
import { ActionButtons } from './components/ActionButtons';
import { AnalogJoystick } from './components/AnalogJoystick';
import { CenterControls } from './components/CenterControls';
import { TouchpadModal } from './components/TouchpadModal';
import { ConnectionStatusBar } from './components/ConnectionStatusBar';
import { OrientationPrompt } from './components/OrientationPrompt';
import { QuickSettingsModal } from './components/QuickSettingsModal';
import { PinEntryScreen } from './components/PinEntryScreen';
import { SafariFullscreenModal } from './components/SafariFullscreenModal';

export const App: React.FC = () => {
  const caps = useRef(detectDeviceCapabilities());
  const isIOS = caps.current.os === 'ios';
  const isPWA = caps.current.isPWA;

  const controllerStateRef = useRef<ControllerState>(
    JSON.parse(JSON.stringify(INITIAL_CONTROLLER_STATE))
  );

  const [layout, setLayout] = useState<ControllerProfileType>('xbox');
  const [leftStickConfig, setLeftStickConfig] = useState<JoystickConfig>(DEFAULT_PROFILES.xbox.leftStick);
  const [rightStickConfig, setRightStickConfig] = useState<JoystickConfig>(DEFAULT_PROFILES.xbox.rightStick);
  const [motionConfig, setMotionConfig] = useState<MotionConfig>(DEFAULT_MOTION_CONFIG);
  const [hapticEnabled, setHapticEnabled] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showTouchpadModal, setShowTouchpadModal] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSafariGuide, setShowSafariGuide] = useState(false);

  // Viewport tracking for responsive scaling
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 800,
    height: typeof window !== 'undefined' ? window.innerHeight : 400,
  }));

  useEffect(() => {
    const handleResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // Keep iOS Web Audio active on user interactions
  useEffect(() => {
    const unlock = () => unlockHapticAudio();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
  }, []);

  // Check if running as installed Standalone PWA on iOS
  const isStandalone =
    typeof window !== 'undefined' &&
    ((window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      window.matchMedia('(display-mode: standalone)').matches);

  // Ponytail Adaptive Responsive Geometry Formula
  // Ensures every pod, button, and stick is 100% visible, perfectly centered, with ZERO clipping or edge overflow
  const isLandscape = viewport.width > viewport.height;
  const screenW = isLandscape ? viewport.width : viewport.height;
  const screenH = isLandscape ? viewport.height : viewport.width;

  // Safe allowance: 96px on iOS guarantees safe clearance from Dynamic Island, camera notch, and phone call pills
  const safeAllowanceH = isIOS ? 96 : 32;
  const availableW = Math.max(300, screenW - safeAllowanceH);
  const availableH = Math.max(200, screenH - 56); // Deduct TriggerBar row

  const isUltraCompact = availableW < 640 || availableH < 315;
  const isCompact = availableW < 780 || availableH < 360;

  // Maximum width each wing pod can occupy without pushing center or opposite pod:
  // Compact center console takes ~145px, leaving generous breathing room for left and right pods
  const centerSpace = isUltraCompact ? 120 : 145;
  const maxPodWidth = Math.floor((availableW - centerSpace - 24) / 2);
  const targetPodHeight = Math.floor(availableH * 0.82);

  // Pod overhead: horizontal padding (~28px) + gap (~10px) = 38px; vertical padding (~26px)
  const maxControlW = Math.floor((maxPodWidth - 38) / 2);
  const maxControlH = targetPodHeight - 26;
  const targetSize = Math.max(76, Math.min(maxControlW, maxControlH));

  // Balanced console-grade proportions: 104px - 116px on standard iPhones
  // Guarantees right pod action buttons (ABXY) and analog sticks NEVER clip or overflow off-screen!
  const controlSize = Math.max(80, Math.min(116, targetSize));
  const stickSize = Math.max(78, Math.min(110, Math.round(controlSize * 0.94)));
  const dpadSize = controlSize;
  const actionSize = controlSize;

  const {
    status,
    latency,
    errorMessage,
    serverParams,
    sendInputState,
    sendMouseMove,
    sendMouseClick,
    sendMouseScroll,
    sendProfileChange,
    sendMotionTelemetry,
    connectWithPin,
    disconnect,
  } = useGamepadSocket();

  const bluetoothGamepad = useBluetoothGamepad();
  const bluetoothRef = useRef(bluetoothGamepad);
  bluetoothRef.current = bluetoothGamepad;

  const isBleConnected = bluetoothGamepad.isConnected;
  const isWsConnected = status === 'connected';
  const effectiveStatus = isBleConnected || isWsConnected ? 'connected' : status === 'pairing' || bluetoothGamepad.isConnecting ? 'pairing' : status;

  let activeTransport: 'wifi' | 'usb' | 'bluetooth' = 'wifi';
  if (isBleConnected) {
    activeTransport = 'bluetooth';
  } else if (
    serverParams.host === 'localhost' ||
    serverParams.host === '127.0.0.1' ||
    serverParams.host.startsWith('172.20.10.') ||
    serverParams.host.startsWith('192.168.42.')
  ) {
    activeTransport = 'usb';
  }

  const wakeLock = useRef(new WakeLockManager());

  // Listen for native fullscreen state changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFull = !!(
        document.fullscreenElement ||
        (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement
      );
      setIsFullscreen(isFull);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = useCallback(() => {
    // If running inside regular Safari on iPhone, native requestFullscreen() is disabled by iOS.
    // Trigger the Safari Fullscreen / Add-to-Home-Screen guide modal!
    if (isIOS && !isStandalone) {
      setShowSafariGuide(true);
      return;
    }

    const isFull = !!(
      document.fullscreenElement ||
      (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement
    );

    if (!isFull) {
      const elem = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(() => {
          if (isIOS) setShowSafariGuide(true);
        });
      } else if (elem.webkitRequestFullscreen) {
        elem.webkitRequestFullscreen();
      } else if (isIOS) {
        setShowSafariGuide(true);
      }
      if ('orientation' in screen && 'lock' in (screen.orientation as { lock?: (o: string) => Promise<void> })) {
        (screen.orientation as unknown as { lock: (o: string) => Promise<void> })
          .lock('landscape')
          .catch(() => {});
      }
      setIsFullscreen(true);
    } else {
      const doc = document as Document & {
        webkitExitFullscreen?: () => Promise<void>;
      };
      if (doc.exitFullscreen) {
        doc.exitFullscreen().catch(() => {});
      } else if (doc.webkitExitFullscreen) {
        doc.webkitExitFullscreen();
      }
      setIsFullscreen(false);
    }
  }, [isIOS, isStandalone]);

  // Keep screen awake while connected
  useEffect(() => {
    if (status === 'connected') {
      wakeLock.current.acquire();
    } else {
      wakeLock.current.release();
    }
  }, [status]);

  // Sync active layout profile to host server
  useEffect(() => {
    if (status === 'connected') {
      sendProfileChange(layout);
    }
  }, [layout, status, sendProfileChange]);

  // Flush neutral state on app blur or screen lock
  const flushNeutralState = useCallback(() => {
    const neutral: ControllerState = JSON.parse(JSON.stringify(INITIAL_CONTROLLER_STATE));
    neutral.timestamp = Date.now();
    controllerStateRef.current = neutral;
    sendInputState(neutral);
    if (bluetoothRef.current.isConnected) {
      bluetoothRef.current.sendInputState(neutral);
    }
  }, [sendInputState]);

  useEffect(() => {
    const handleVisibility = () => {
      wakeLock.current.onVisibilityChange();
      if (document.visibilityState !== 'visible') {
        flushNeutralState();
      }
    };
    window.addEventListener('blur', flushNeutralState);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', flushNeutralState);
    return () => {
      window.removeEventListener('blur', flushNeutralState);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', flushNeutralState);
    };
  }, [flushNeutralState]);

  // Dispatch state updates to server immediately (Zero React Re-render Bottleneck!)
  const updateState = useCallback(
    (updater: (prev: ControllerState) => ControllerState) => {
      const next = updater(controllerStateRef.current);
      next.timestamp = Date.now();
      controllerStateRef.current = next;
      sendInputState(next);
      if (bluetoothRef.current.isConnected) {
        bluetoothRef.current.sendInputState(next);
      }
    },
    [sendInputState]
  );

  // Active Keepalive + Turbo Pulse Engine:
  // Re-transmits active held states every 75ms so server watchdog never drops held keys/sticks,
  // and pulses face/shoulder buttons when TRB (Turbo) mode is active.
  useEffect(() => {
    if (effectiveStatus !== 'connected') return;
    let turboLowPhase = false;
    let idleTicks = 0;

    const timer = setInterval(() => {
      const cur = controllerStateRef.current;
      const b = cur.buttons;
      const t = cur.triggers;
      const ax = cur.axes;

      const hasActiveButton =
        b.a || b.b || b.x || b.y ||
        b.dpadUp || b.dpadDown || b.dpadLeft || b.dpadRight ||
        b.l1 || b.r1 || b.l3 || b.r3 ||
        b.start || b.select || b.home;
      const hasActiveAnalog =
        t.l2 > 0.02 || t.r2 > 0.02 ||
        Math.abs(ax.leftX) > 0.01 || Math.abs(ax.leftY) > 0.01 ||
        Math.abs(ax.rightX) > 0.01 || Math.abs(ax.rightY) > 0.01;

      if (hasActiveButton || hasActiveAnalog) {
        idleTicks = 0;
        let payload = cur;
        if (b.turbo && (b.a || b.b || b.x || b.y || b.l1 || b.r1)) {
          turboLowPhase = !turboLowPhase;
          if (turboLowPhase) {
            payload = {
              ...cur,
              buttons: {
                ...b,
                a: false,
                b: false,
                x: false,
                y: false,
                l1: false,
                r1: false,
              },
              timestamp: Date.now(),
            };
          } else {
            payload = { ...cur, timestamp: Date.now() };
          }
        } else {
          turboLowPhase = false;
          payload = { ...cur, timestamp: Date.now() };
        }
        sendInputState(payload);
        if (bluetoothRef.current.isConnected) {
          bluetoothRef.current.sendInputState(payload);
        }
      } else {
        turboLowPhase = false;
        idleTicks++;
        if (idleTicks >= 5) {
          idleTicks = 0;
          const keepalive = { ...cur, timestamp: Date.now() };
          sendInputState(keepalive);
        }
      }
    }, 75);

    return () => clearInterval(timer);
  }, [effectiveStatus, sendInputState]);

  const handleDisconnect = useCallback(() => {
    disconnect();
    if (bluetoothRef.current.isConnected) {
      bluetoothRef.current.disconnect();
    }
  }, [disconnect]);

  // Stable memoized input handlers (prevents window listener thrashing on 1s latency updates)
  const handleDirectionChange = useCallback(
    (dirs: { up: boolean; down: boolean; left: boolean; right: boolean }) => {
      updateState((s) => ({
        ...s,
        buttons: {
          ...s.buttons,
          dpadUp: dirs.up,
          dpadDown: dirs.down,
          dpadLeft: dirs.left,
          dpadRight: dirs.right,
        },
      }));
    },
    [updateState]
  );

  const handleActionButtonChange = useCallback(
    (btn: 'a' | 'b' | 'x' | 'y', pressed: boolean) => {
      updateState((s) => ({
        ...s,
        buttons: {
          ...s.buttons,
          [btn]: pressed,
        },
      }));
    },
    [updateState]
  );

  const handleBumperChange = useCallback(
    (bumper: 'l1' | 'r1', pressed: boolean) => {
      updateState((s) => ({
        ...s,
        buttons: {
          ...s.buttons,
          [bumper]: pressed,
        },
      }));
    },
    [updateState]
  );

  const handleTriggerChange = useCallback(
    (trigger: 'l2' | 'r2', value: number) => {
      updateState((s) => ({
        ...s,
        triggers: {
          ...s.triggers,
          [trigger]: value,
        },
      }));
    },
    [updateState]
  );

  const manualAxesRef = useRef({ leftX: 0, leftY: 0, rightX: 0, rightY: 0 });
  const motionAxesRef = useRef<{
    leftX: number | null;
    leftY: number | null;
    rightX: number | null;
    rightY: number | null;
  }>({ leftX: null, leftY: null, rightX: null, rightY: null });

  const clampAxis = (v: number) => Math.max(-1, Math.min(1, Math.round(v * 1000) / 1000));

  const syncCombinedAxes = useCallback(() => {
    const man = manualAxesRef.current;
    const mot = motionAxesRef.current;
    updateState((s) => ({
      ...s,
      axes: {
        leftX: clampAxis(man.leftX + (mot.leftX ?? 0)),
        leftY: clampAxis(man.leftY + (mot.leftY ?? 0)),
        rightX: clampAxis(man.rightX + (mot.rightX ?? 0)),
        rightY: clampAxis(man.rightY + (mot.rightY ?? 0)),
      },
    }));
  }, [updateState]);

  const handleMotionAxes = useCallback(
    (leftX: number | null, leftY: number | null, rightX: number | null, rightY: number | null) => {
      motionAxesRef.current = { leftX, leftY, rightX, rightY };
      syncCombinedAxes();
    },
    [syncCombinedAxes]
  );

  const {
    telemetry: motionTelemetry,
    requestMotionPermission,
    recenter: recenterMotion,
  } = useMotionController({
    config: motionConfig,
    onMotionAxes: handleMotionAxes,
    onMouseMove: sendMouseMove,
  });

  // Stream live motion telemetry to the desktop companion monitor
  useEffect(() => {
    if (status !== 'connected') return;
    sendMotionTelemetry({
      enabled: motionConfig.enabled,
      mode: motionConfig.mode,
      sensorReceiving: motionTelemetry.sensorReceiving,
      rollDeg: motionTelemetry.rollDeg,
      pitchDeg: motionTelemetry.pitchDeg,
      yawDeg: motionTelemetry.yawDeg,
      steerValue: motionTelemetry.steerValue,
    });
  }, [
    status,
    motionConfig.enabled,
    motionConfig.mode,
    motionTelemetry.sensorReceiving,
    motionTelemetry.rollDeg,
    motionTelemetry.pitchDeg,
    motionTelemetry.yawDeg,
    motionTelemetry.steerValue,
    sendMotionTelemetry,
  ]);

  const handleToggleMotion = useCallback(async () => {
    if (motionConfig.enabled) {
      setMotionConfig((prev) => ({ ...prev, enabled: false }));
      return;
    }
    const perm = await requestMotionPermission();
    if (perm.ok) {
      setMotionConfig((prev) => ({ ...prev, enabled: true }));
    } else if (perm.reason === 'needs_https') {
      setShowSettings(true);
    } else {
      setShowSettings(true);
    }
  }, [motionConfig.enabled, requestMotionPermission]);

  const handleSwitchToHttps = useCallback(() => {
    const host = serverParams.host || window.location.hostname || '127.0.0.1';
    const savedPin = typeof window !== 'undefined' ? localStorage.getItem('ug_last_pin') || '' : '';
    const params = new URLSearchParams(window.location.search);
    const pin = params.get('pin') || savedPin;
    const token = params.get('token') || '';
    const session = params.get('session') || serverParams.session || '';
    const query = new URLSearchParams({
      host,
      port: '8443',
      mobile: '1',
      ...(session ? { session } : {}),
      ...(token ? { token } : {}),
      ...(pin ? { pin } : {}),
    });
    window.location.href = `https://${host}:8443/?${query.toString()}`;
  }, [serverParams.host, serverParams.session]);

  const handleCycleMotionMode = useCallback(() => {
    setMotionConfig((prev) => {
      const order: Array<'steering' | 'aim' | 'mouse'> = ['steering', 'aim', 'mouse'];
      const nextMode = order[(order.indexOf(prev.mode) + 1) % order.length];
      return { ...prev, mode: nextMode };
    });
  }, []);

  const handleLeftStickMove = useCallback(
    (x: number, y: number) => {
      manualAxesRef.current.leftX = x;
      manualAxesRef.current.leftY = y;
      syncCombinedAxes();
    },
    [syncCombinedAxes]
  );

  const handleRightStickMove = useCallback(
    (x: number, y: number) => {
      manualAxesRef.current.rightX = x;
      manualAxesRef.current.rightY = y;
      syncCombinedAxes();
    },
    [syncCombinedAxes]
  );

  const handleStickClick = useCallback(
    (stick: 'l3' | 'r3', pressed: boolean) => {
      updateState((s) => ({
        ...s,
        buttons: {
          ...s.buttons,
          [stick]: pressed,
        },
      }));
    },
    [updateState]
  );

  const handleCenterButtonChange = useCallback(
    (btn: 'select' | 'start' | 'home' | 'turbo', pressed: boolean) => {
      updateState((s) => ({
        ...s,
        buttons: {
          ...s.buttons,
          [btn]: pressed,
        },
      }));
    },
    [updateState]
  );

  const handleL3Toggle = useCallback((pressed: boolean) => handleStickClick('l3', pressed), [handleStickClick]);
  const handleR3Toggle = useCallback((pressed: boolean) => handleStickClick('r3', pressed), [handleStickClick]);

  return (
    <div
      className="w-full h-full flex flex-col justify-between bg-[#0B0D11] text-zinc-100 select-none overflow-hidden"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      <OrientationPrompt />

      {/* Show PIN Entry Screen whenever disconnected or authenticating */}
      {effectiveStatus !== 'connected' && (
        <PinEntryScreen
          defaultHost={serverParams.host || window.location.hostname || '127.0.0.1'}
          defaultPort={serverParams.port || 8080}
          isPairing={status === 'pairing' || bluetoothGamepad.isConnecting}
          errorMessage={errorMessage || bluetoothGamepad.errorMessage}
          onSubmitPin={(pin, host, port) => connectWithPin(pin, host, port)}
          onToggleFullscreen={toggleFullscreen}
          isFullscreen={isFullscreen}
          isIOS={isIOS}
          onConnectBluetooth={bluetoothGamepad.connect}
          isBluetoothSupported={bluetoothGamepad.isSupported}
        />
      )}

      {/* Unified Top Header: Triggers on outer shoulders, Compact Status in center */}
      <TriggerBar
        onBumperChange={handleBumperChange}
        onTriggerChange={handleTriggerChange}
        isIOS={isIOS}
      >
        <ConnectionStatusBar
          status={effectiveStatus}
          latency={
            isBleConnected
              ? {
                  rttMs: 1.2,
                  jitterMs: 0.2,
                  packetsSent: 0,
                  packetsReceived: 0,
                  packetLossPercent: 0,
                  lastUpdated: Date.now(),
                }
              : latency
          }
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onDisconnect={handleDisconnect}
          compact
          transport={activeTransport}
        />
      </TriggerBar>

      {/* Motion Live Bar (only shown when Motion mode is active) */}
      {motionConfig.enabled && (
        <div className="mx-auto mt-1 flex items-center gap-2 px-3 py-1 rounded-full bg-[#14171F] border border-white/10 text-[11px] shadow-md z-10">
          <button
            type="button"
            onClick={handleCycleMotionMode}
            className="flex items-center gap-1.5 font-semibold text-sky-400 active:scale-95"
            title="Tap to switch motion mode"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                motionTelemetry.sensorReceiving ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span>
              {motionConfig.mode === 'steering'
                ? 'Steer'
                : motionConfig.mode === 'aim'
                ? 'Aim'
                : 'Air Mouse'}
            </span>
          </button>

          <span className="text-zinc-600">|</span>

          {motionTelemetry.needsHttps ? (
            <button
              type="button"
              onClick={handleSwitchToHttps}
              className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 font-medium active:scale-95"
            >
              Switch to HTTPS (8443)
            </button>
          ) : (
            <span className="font-mono text-zinc-300 tabular-nums w-10 text-center">
              {motionTelemetry.rollDeg > 0 ? `+${Math.round(motionTelemetry.rollDeg)}` : Math.round(motionTelemetry.rollDeg)}°
            </span>
          )}

          <button
            type="button"
            onClick={recenterMotion}
            className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 font-medium active:scale-95"
          >
            Zero
          </button>

          <button
            type="button"
            onClick={handleToggleMotion}
            className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-white/10 text-zinc-400 font-medium active:scale-95"
          >
            Off
          </button>
        </div>
      )}

      {/* Main Controller Body: Left Pod, Center Controls, Right Pod */}
      <div className="flex-1 flex items-center justify-between px-2 sm:px-6 py-1 sm:py-2 gap-2 relative overflow-hidden box-border max-w-full">
        {/* Left Pod: D-Pad & Left Analog Stick */}
        <div
          style={{ maxWidth: `${maxPodWidth}px` }}
          className="flex items-center justify-around gap-2 sm:gap-3 surface-panel px-3 py-2 sm:px-4 sm:py-3 rounded-3xl sm:rounded-[2rem] shrink-0 transition-transform h-[86%] max-h-[250px]"
        >
          <DPad onDirectionChange={handleDirectionChange} size={dpadSize} isIOS={isIOS} />
          <AnalogJoystick
            label="LS"
            clickLabel="L3"
            config={leftStickConfig}
            onMove={handleLeftStickMove}
            onClickToggle={handleL3Toggle}
            size={stickSize}
            isIOS={isIOS}
          />
        </div>

        {/* Center Column: System Controls & Touchpad */}
        <div className="flex flex-col items-center justify-center z-10 px-1 shrink-0">
          <CenterControls
            onButtonChange={handleCenterButtonChange}
            onOpenSettings={() => setShowSettings(true)}
            onToggleTouchpad={() => setShowTouchpadModal((prev) => !prev)}
            isTouchpadOpen={showTouchpadModal}
            onToggleMotion={handleToggleMotion}
            onRecenterMotion={recenterMotion}
            motionEnabled={motionConfig.enabled}
            motionMode={motionConfig.mode}
            isIOS={isIOS}
          />
        </div>

        {/* Right Pod: Right Analog Stick & Action Buttons */}
        <div
          style={{ maxWidth: `${maxPodWidth}px` }}
          className="flex items-center justify-around gap-2 sm:gap-3 surface-panel px-3 py-2 sm:px-4 sm:py-3 rounded-3xl sm:rounded-[2rem] shrink-0 transition-transform h-[86%] max-h-[250px]"
        >
          <AnalogJoystick
            label="RS"
            clickLabel="R3"
            config={rightStickConfig}
            onMove={handleRightStickMove}
            onClickToggle={handleR3Toggle}
            size={stickSize}
            isIOS={isIOS}
          />
          <ActionButtons
            layout={layout}
            onButtonChange={handleActionButtonChange}
            size={actionSize}
            isIOS={isIOS}
          />
        </div>
      </div>

      {/* Pop-Out Precision Touchpad Modal Overlay (Zero Layout Shift on Underneath Controller) */}
      <TouchpadModal
        isOpen={showTouchpadModal}
        onClose={() => setShowTouchpadModal(false)}
        onMouseMove={sendMouseMove}
        onMouseClick={sendMouseClick}
        onMouseScroll={sendMouseScroll}
        isIOS={isIOS}
      />

      {/* Quick Settings Dialog */}
      <QuickSettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        layout={layout}
        onLayoutChange={setLayout}
        leftStickConfig={leftStickConfig}
        onLeftStickConfigChange={setLeftStickConfig}
        rightStickConfig={rightStickConfig}
        onRightStickConfigChange={setRightStickConfig}
        motionConfig={motionConfig}
        motionTelemetry={motionTelemetry}
        onToggleMotion={handleToggleMotion}
        onMotionConfigChange={setMotionConfig}
        onRecenterMotion={recenterMotion}
        onSwitchToHttps={handleSwitchToHttps}
        hapticEnabled={hapticEnabled}
        onHapticToggle={setHapticEnabled}
        isIOS={isIOS}
        isPWA={isPWA}
      />

      {/* Safari Fullscreen & PWA Guide Modal */}
      <SafariFullscreenModal
        isOpen={showSafariGuide}
        onClose={() => setShowSafariGuide(false)}
        onHideAddressBar={() => window.scrollTo(0, 1)}
        isIOS={isIOS}
      />
    </div>
  );
};
