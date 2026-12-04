import React, { useRef, useState, useCallback, useEffect } from 'react';
import { triggerHaptic } from '../utils/haptics';

interface TriggerBarProps {
  onBumperChange: (bumper: 'l1' | 'r1', pressed: boolean) => void;
  onTriggerChange: (trigger: 'l2' | 'r2', value: number) => void;
  isIOS?: boolean;
  children?: React.ReactNode;
}

type ShoulderKey = 'l1' | 'r1' | 'l2' | 'r2';

export const TriggerBar: React.FC<TriggerBarProps> = ({
  onBumperChange,
  onTriggerChange,
  isIOS = false,
  children,
}) => {
  const [l1Pressed, setL1Pressed] = useState(false);
  const [r1Pressed, setR1Pressed] = useState(false);
  const [l2Value, setL2Value] = useState(0);
  const [r2Value, setR2Value] = useState(0);

  const pointerIds = useRef<Record<ShoulderKey, number | null>>({
    l1: null,
    r1: null,
    l2: null,
    r2: null,
  });
  const touchIds = useRef<Record<ShoulderKey, number | null>>({
    l1: null,
    r1: null,
    l2: null,
    r2: null,
  });
  const triggerStartY = useRef<{ l2: number; r2: number }>({ l2: 0, r2: 0 });
  const activeState = useRef<Record<ShoulderKey, boolean>>({
    l1: false,
    r1: false,
    l2: false,
    r2: false,
  });

  const releaseControl = useCallback(
    (key: ShoulderKey) => {
      const wasActive =
        activeState.current[key] ||
        pointerIds.current[key] !== null ||
        touchIds.current[key] !== null;
      pointerIds.current[key] = null;
      touchIds.current[key] = null;
      activeState.current[key] = false;
      if (!wasActive) return;

      if (key === 'l1') {
        setL1Pressed(false);
        onBumperChange('l1', false);
      } else if (key === 'r1') {
        setR1Pressed(false);
        onBumperChange('r1', false);
      } else if (key === 'l2') {
        setL2Value(0);
        onTriggerChange('l2', 0);
      } else {
        setR2Value(0);
        onTriggerChange('r2', 0);
      }
    },
    [onBumperChange, onTriggerChange]
  );

  const pressBumper = useCallback(
    (key: 'l1' | 'r1', pointerId?: number, touchId?: number) => {
      if (pointerId !== undefined) pointerIds.current[key] = pointerId;
      if (touchId !== undefined) touchIds.current[key] = touchId;
      activeState.current[key] = true;
      triggerHaptic('light', 0.8, isIOS);
      if (key === 'l1') {
        setL1Pressed(true);
      } else {
        setR1Pressed(true);
      }
      onBumperChange(key, true);
    },
    [isIOS, onBumperChange]
  );

  const pressTrigger = useCallback(
    (key: 'l2' | 'r2', clientY: number, pointerId?: number, touchId?: number) => {
      if (pointerId !== undefined) pointerIds.current[key] = pointerId;
      if (touchId !== undefined) touchIds.current[key] = touchId;
      activeState.current[key] = true;
      triggerStartY.current[key] = clientY;
      triggerHaptic('heavy', 0.9, isIOS);
      if (key === 'l2') {
        setL2Value(1.0);
      } else {
        setR2Value(1.0);
      }
      onTriggerChange(key, 1.0);
    },
    [isIOS, onTriggerChange]
  );

  const moveTrigger = useCallback(
    (key: 'l2' | 'r2', clientY: number) => {
      const delta = clientY - triggerStartY.current[key];
      // Deadzone 8px before varying analog pressure on pull-down
      const normalized = delta <= 8 ? 1.0 : Math.max(0.1, Math.min(1.0, 1.0 - (delta - 8) / 50));
      if (key === 'l2') {
        setL2Value(normalized);
      } else {
        setR2Value(normalized);
      }
      onTriggerChange(key, normalized);
    },
    [onTriggerChange]
  );

  const makeBumperEvents = (key: 'l1' | 'r1') => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (touchIds.current[key] !== null) return;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
      pressBumper(key, e.pointerId, undefined);
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (pointerIds.current[key] !== null && pointerIds.current[key] === e.pointerId) {
        releaseControl(key);
      }
    },
    onPointerCancel: (e: React.PointerEvent) => {
      if (pointerIds.current[key] !== null && pointerIds.current[key] === e.pointerId) {
        releaseControl(key);
      }
    },
    onTouchStart: (e: React.TouchEvent) => {
      if (touchIds.current[key] !== null || e.changedTouches.length === 0) return;
      const t = e.changedTouches[0];
      pressBumper(key, undefined, t.identifier);
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const tid = touchIds.current[key];
      if (tid === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === tid) {
          releaseControl(key);
          return;
        }
      }
    },
    onTouchCancel: () => releaseControl(key),
  });

  const makeTriggerEvents = (key: 'l2' | 'r2') => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (touchIds.current[key] !== null) return;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
      pressTrigger(key, e.clientY, e.pointerId, undefined);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (pointerIds.current[key] !== null && pointerIds.current[key] === e.pointerId) {
        moveTrigger(key, e.clientY);
      }
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (pointerIds.current[key] !== null && pointerIds.current[key] === e.pointerId) {
        releaseControl(key);
      }
    },
    onPointerCancel: (e: React.PointerEvent) => {
      if (pointerIds.current[key] !== null && pointerIds.current[key] === e.pointerId) {
        releaseControl(key);
      }
    },
    onTouchStart: (e: React.TouchEvent) => {
      if (touchIds.current[key] !== null || e.changedTouches.length === 0) return;
      const t = e.changedTouches[0];
      pressTrigger(key, t.clientY, undefined, t.identifier);
    },
    onTouchMove: (e: React.TouchEvent) => {
      const tid = touchIds.current[key];
      if (tid === null) return;
      for (let i = 0; i < e.touches.length; i++) {
        if (e.touches[i].identifier === tid) {
          moveTrigger(key, e.touches[i].clientY);
          return;
        }
      }
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const tid = touchIds.current[key];
      if (tid === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === tid) {
          releaseControl(key);
          return;
        }
      }
    },
    onTouchCancel: () => releaseControl(key),
  });

  const resetAll = useCallback(() => {
    const keys: ShoulderKey[] = ['l1', 'r1', 'l2', 'r2'];
    for (const k of keys) {
      releaseControl(k);
    }
  }, [releaseControl]);

  useEffect(() => {
    const keys: ShoulderKey[] = ['l1', 'r1', 'l2', 'r2'];

    const handleGlobalPointerRelease = (e: PointerEvent) => {
      for (const k of keys) {
        if (pointerIds.current[k] !== null && pointerIds.current[k] === e.pointerId) {
          releaseControl(k);
        }
      }
    };

    const handleGlobalTouchCheck = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        resetAll();
        return;
      }
      for (const k of keys) {
        const tid = touchIds.current[k];
        if (tid !== null) {
          let found = false;
          for (let i = 0; i < e.touches.length; i++) {
            if (e.touches[i].identifier === tid) {
              found = true;
              break;
            }
          }
          if (!found) {
            releaseControl(k);
          }
        }
      }
    };

    window.addEventListener('pointerup', handleGlobalPointerRelease, { passive: true });
    window.addEventListener('pointercancel', handleGlobalPointerRelease, { passive: true });
    window.addEventListener('touchend', handleGlobalTouchCheck, { passive: true });
    window.addEventListener('touchcancel', handleGlobalTouchCheck, { passive: true });
    window.addEventListener('touchmove', handleGlobalTouchCheck, { passive: true });
    window.addEventListener('blur', resetAll);
    window.addEventListener('contextmenu', resetAll);
    document.addEventListener('visibilitychange', resetAll);
    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerRelease);
      window.removeEventListener('pointercancel', handleGlobalPointerRelease);
      window.removeEventListener('touchend', handleGlobalTouchCheck);
      window.removeEventListener('touchcancel', handleGlobalTouchCheck);
      window.removeEventListener('touchmove', handleGlobalTouchCheck);
      window.removeEventListener('blur', resetAll);
      window.removeEventListener('contextmenu', resetAll);
      document.removeEventListener('visibilitychange', resetAll);
    };
  }, [releaseControl, resetAll]);

  // Progressive LED segment bar
  const renderLedSegments = (val: number) => {
    const segments = 6;
    const activeCount = Math.round(val * segments);
    return (
      <div className="flex gap-0.5 mt-0.5">
        {Array.from({ length: segments }).map((_, i) => (
          <div
            key={i}
            className={`w-1 h-1 rounded-xs transition-all duration-75 ${
              i < activeCount
                ? i >= 5
                  ? 'bg-rose-400 shadow-[0_0_6px_rgba(244,63,94,0.9)]'
                  : 'bg-cyan-400 shadow-[0_0_6px_rgba(0,240,255,0.9)]'
                : 'bg-slate-800/80'
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="w-full flex items-center justify-between px-3 sm:px-6 pt-1.5 pb-1 select-none touch-none z-20">
      {/* Left Shoulder Pod: Ergonomic L2 Trigger & L1 Bumper */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* L2 Analog Trigger Pedal - Sculpted Shoulder Contour */}
        <div
          {...makeTriggerEvents('l2')}
          className={`relative min-w-[58px] px-3.5 py-1.5 rounded-tl-2xl rounded-tr-lg rounded-bl-xl rounded-br-md border flex flex-col items-center justify-center font-bold text-xs select-none touch-none overflow-hidden transition-all duration-100 ${
            l2Value > 0
              ? 'border-cyan-400 bg-gradient-to-b from-cyan-950 via-cyan-900/50 to-slate-950 text-cyan-200 shadow-[0_0_24px_rgba(0,240,255,0.7)] scale-95 ring-1 ring-cyan-300/40'
              : 'border-slate-700/80 bg-gradient-to-b from-[#222E44] via-[#101726] to-[#070B14] text-slate-300 hover:border-slate-500 shadow-[0_6px_16px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.2)] active:scale-95'
          }`}
        >
          {/* Pressure Fill Glow */}
          <div
            style={{ height: `${l2Value * 100}%` }}
            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-cyan-400/60 via-cyan-500/25 to-transparent pointer-events-none transition-all"
          />
          <div className="relative z-10 flex items-center gap-1.5">
            <span className="font-black tracking-wider text-xs drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">L2</span>
            {l2Value > 0 && (
              <span className="text-[9px] font-mono text-cyan-300 font-bold">
                {Math.round(l2Value * 100)}%
              </span>
            )}
          </div>
          {renderLedSegments(l2Value)}
        </div>

        {/* L1 Tactile Bumper */}
        <button
          type="button"
          {...makeBumperEvents('l1')}
          className={`min-w-[52px] px-4 py-2 rounded-xl border font-black text-xs tracking-wider select-none touch-none transition-all ${
            l1Pressed
              ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 border-white shadow-[0_0_25px_rgba(0,240,255,1)] scale-95 ring-1 ring-white/50'
              : 'bg-gradient-to-b from-[#283752] via-[#121A2A] to-[#080D18] text-slate-200 border-slate-700/80 hover:border-slate-500 shadow-[0_6px_16px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.25)] active:scale-95'
          }`}
        >
          L1
        </button>
      </div>

      {/* Center Section: Compact Status & Fullscreen */}
      {children && (
        <div className="flex items-center justify-center px-1">
          {children}
        </div>
      )}

      {/* Right Shoulder Pod: Ergonomic R1 Bumper & R2 Trigger */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* R1 Tactile Bumper */}
        <button
          type="button"
          {...makeBumperEvents('r1')}
          className={`min-w-[52px] px-4 py-2 rounded-xl border font-black text-xs tracking-wider select-none touch-none transition-all ${
            r1Pressed
              ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 border-white shadow-[0_0_25px_rgba(0,240,255,1)] scale-95 ring-1 ring-white/50'
              : 'bg-gradient-to-b from-[#283752] via-[#121A2A] to-[#080D18] text-slate-200 border-slate-700/80 hover:border-slate-500 shadow-[0_6px_16px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.25)] active:scale-95'
          }`}
        >
          R1
        </button>

        {/* R2 Analog Trigger Pedal - Sculpted Shoulder Contour */}
        <div
          {...makeTriggerEvents('r2')}
          className={`relative min-w-[58px] px-3.5 py-1.5 rounded-tr-2xl rounded-tl-lg rounded-br-xl rounded-bl-md border flex flex-col items-center justify-center font-bold text-xs select-none touch-none overflow-hidden transition-all duration-100 ${
            r2Value > 0
              ? 'border-cyan-400 bg-gradient-to-b from-cyan-950 via-cyan-900/50 to-slate-950 text-cyan-200 shadow-[0_0_24px_rgba(0,240,255,0.7)] scale-95 ring-1 ring-cyan-300/40'
              : 'border-slate-700/80 bg-gradient-to-b from-[#222E44] via-[#101726] to-[#070B14] text-slate-300 hover:border-slate-500 shadow-[0_6px_16px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.2)] active:scale-95'
          }`}
        >
          {/* Pressure Fill Glow */}
          <div
            style={{ height: `${r2Value * 100}%` }}
            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-cyan-400/60 via-cyan-500/25 to-transparent pointer-events-none transition-all"
          />
          <div className="relative z-10 flex items-center gap-1.5">
            <span className="font-black tracking-wider text-xs drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">R2</span>
            {r2Value > 0 && (
              <span className="text-[9px] font-mono text-cyan-300 font-bold">
                {Math.round(r2Value * 100)}%
              </span>
            )}
          </div>
          {renderLedSegments(r2Value)}
        </div>
      </div>
    </div>
  );
};
