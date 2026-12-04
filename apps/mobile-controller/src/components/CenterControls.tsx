import React, { useState, useRef, useCallback, useEffect } from 'react';
import { MotionMode } from '@universal-gamepad/shared-protocol';
import { triggerHaptic } from '../utils/haptics';
import { MousePointer, Compass, RotateCcw } from 'lucide-react';

interface CenterControlsProps {
  onButtonChange: (btn: 'select' | 'start' | 'home' | 'turbo', pressed: boolean) => void;
  onOpenSettings: () => void;
  onToggleTouchpad?: () => void;
  isTouchpadOpen?: boolean;
  onToggleMotion?: () => void;
  onRecenterMotion?: () => void;
  motionEnabled?: boolean;
  motionMode?: MotionMode;
  onReplayBoot?: () => void;
  isIOS?: boolean;
  compact?: boolean;
}

type CenterBtn = 'select' | 'start' | 'home';

export const CenterControls: React.FC<CenterControlsProps> = ({
  onButtonChange,
  onOpenSettings,
  onToggleTouchpad,
  isTouchpadOpen = false,
  onToggleMotion,
  onRecenterMotion,
  motionEnabled = false,
  motionMode = 'steering',
  isIOS = false,
}) => {
  const [selectPressed, setSelectPressed] = useState(false);
  const [startPressed, setStartPressed] = useState(false);
  const [homePressed, setHomePressed] = useState(false);
  const [turboActive, setTurboActive] = useState(false);

  const pointerIds = useRef<Record<CenterBtn, number | null>>({ select: null, start: null, home: null });
  const touchIds = useRef<Record<CenterBtn, number | null>>({ select: null, start: null, home: null });
  const activeState = useRef<Record<CenterBtn, boolean>>({ select: false, start: false, home: false });

  const setVisualState = (btn: CenterBtn, pressed: boolean) => {
    if (btn === 'select') setSelectPressed(pressed);
    else if (btn === 'start') setStartPressed(pressed);
    else setHomePressed(pressed);
  };

  const releaseBtn = useCallback(
    (btn: CenterBtn) => {
      const wasActive =
        activeState.current[btn] ||
        pointerIds.current[btn] !== null ||
        touchIds.current[btn] !== null;
      pointerIds.current[btn] = null;
      touchIds.current[btn] = null;
      activeState.current[btn] = false;
      if (!wasActive) return;

      setVisualState(btn, false);
      onButtonChange(btn, false);
    },
    [onButtonChange]
  );

  const pressBtn = useCallback(
    (btn: CenterBtn, pointerId?: number, touchId?: number) => {
      if (pointerId !== undefined) pointerIds.current[btn] = pointerId;
      if (touchId !== undefined) touchIds.current[btn] = touchId;
      activeState.current[btn] = true;
      triggerHaptic(15, 0.7, isIOS);
      setVisualState(btn, true);
      onButtonChange(btn, true);
    },
    [isIOS, onButtonChange]
  );

  const makeHandlers = (btn: CenterBtn) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (touchIds.current[btn] !== null) return;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
      pressBtn(btn, e.pointerId, undefined);
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (pointerIds.current[btn] !== null && pointerIds.current[btn] === e.pointerId) {
        releaseBtn(btn);
      }
    },
    onPointerCancel: (e: React.PointerEvent) => {
      if (pointerIds.current[btn] !== null && pointerIds.current[btn] === e.pointerId) {
        releaseBtn(btn);
      }
    },
    onTouchStart: (e: React.TouchEvent) => {
      if (touchIds.current[btn] !== null || e.changedTouches.length === 0) return;
      const t = e.changedTouches[0];
      pressBtn(btn, undefined, t.identifier);
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const tid = touchIds.current[btn];
      if (tid === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === tid) {
          releaseBtn(btn);
          return;
        }
      }
    },
    onTouchCancel: () => releaseBtn(btn),
  });

  useEffect(() => {
    const keys: CenterBtn[] = ['select', 'start', 'home'];

    const handleGlobalPointerRelease = (e: PointerEvent) => {
      for (const k of keys) {
        if (pointerIds.current[k] !== null && pointerIds.current[k] === e.pointerId) {
          releaseBtn(k);
        }
      }
    };

    const handleGlobalTouchCheck = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        for (const k of keys) releaseBtn(k);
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
          if (!found) releaseBtn(k);
        }
      }
    };

    const handleBlur = () => {
      for (const k of keys) releaseBtn(k);
    };

    window.addEventListener('pointerup', handleGlobalPointerRelease, { passive: true });
    window.addEventListener('pointercancel', handleGlobalPointerRelease, { passive: true });
    window.addEventListener('touchend', handleGlobalTouchCheck, { passive: true });
    window.addEventListener('touchcancel', handleGlobalTouchCheck, { passive: true });
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleBlur);
    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerRelease);
      window.removeEventListener('pointercancel', handleGlobalPointerRelease);
      window.removeEventListener('touchend', handleGlobalTouchCheck);
      window.removeEventListener('touchcancel', handleGlobalTouchCheck);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleBlur);
    };
  }, [releaseBtn]);

  const handleTurboToggle = () => {
    const next = !turboActive;
    setTurboActive(next);
    triggerHaptic(20, 1.0, isIOS);
    onButtonChange('turbo', next);
  };

  const handleTouchpadClick = () => {
    triggerHaptic(15, 0.8, isIOS);
    if (onToggleTouchpad) {
      onToggleTouchpad();
    }
  };

  return (
    <div className="flex flex-col items-center gap-1.5 select-none touch-none bg-gradient-to-b from-[#111A2E]/90 to-[#070C18]/95 p-2 sm:p-2.5 rounded-2xl border border-slate-700/70 backdrop-blur-md shadow-[0_12px_28px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.15)] min-w-[125px] max-w-[155px]">
      {/* Top Rocker Row: SELECT & START */}
      <div className="w-full flex items-center justify-between gap-1.5">
        <button
          type="button"
          {...makeHandlers('select')}
          className={`flex-1 py-1 rounded-lg border text-[9px] font-black tracking-wider select-none touch-none transition-all flex items-center justify-center gap-1 ${
            selectPressed
              ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow-[0_0_15px_rgba(0,240,255,1)] scale-95'
              : 'bg-[#0E1524]/90 text-slate-300 border-slate-700/80 hover:text-white active:scale-95 shadow-sm'
          }`}
        >
          <div className={`w-1 h-1 rounded-full ${selectPressed ? 'bg-black' : 'bg-cyan-400'}`} />
          <span>SELECT</span>
        </button>

        <button
          type="button"
          {...makeHandlers('start')}
          className={`flex-1 py-1 rounded-lg border text-[9px] font-black tracking-wider select-none touch-none transition-all flex items-center justify-center gap-1 ${
            startPressed
              ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow-[0_0_15px_rgba(0,240,255,1)] scale-95'
              : 'bg-[#0E1524]/90 text-slate-300 border-slate-700/80 hover:text-white active:scale-95 shadow-sm'
          }`}
        >
          <span>START</span>
          <div className={`w-1 h-1 rounded-full ${startPressed ? 'bg-black' : 'bg-cyan-400'}`} />
        </button>
      </div>

      {/* Center Console Row: TURBO, Reactor Orb (Home), SETTINGS */}
      <div className="w-full flex items-center justify-between gap-1.5">
        {/* Turbo Mode Switch */}
        <button
          type="button"
          onClick={handleTurboToggle}
          className={`px-2 py-1 rounded-lg border text-[8px] font-black tracking-wider transition-all flex items-center gap-1 ${
            turboActive
              ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-[0_0_15px_rgba(245,158,11,1)]'
              : 'bg-[#0E1524]/70 text-slate-400 border-slate-700/60 hover:text-slate-200'
          }`}
        >
          <div className={`w-1 h-1 rounded-full ${turboActive ? 'bg-black' : 'bg-amber-400/50'}`} />
          <span>TRB</span>
        </button>

        {/* Console Guide Reactor Orb */}
        <button
          type="button"
          {...makeHandlers('home')}
          className={`w-9 h-9 rounded-full border-2 flex items-center justify-center font-black select-none touch-none transition-all relative shrink-0 ${
            homePressed
              ? 'bg-gradient-to-tr from-cyan-400 via-fuchsia-500 to-amber-400 text-slate-950 border-white shadow-[0_0_25px_rgba(0,240,255,1)] scale-90'
              : 'bg-gradient-to-br from-[#1E293B] via-[#0E1524] to-[#070B14] text-cyan-300 border-cyan-500/60 shadow-[0_0_18px_rgba(0,240,255,0.35)] hover:border-cyan-300 hover:scale-105'
          }`}
          title="Home / Guide"
        >
          <div className="absolute inset-0.5 rounded-full border border-cyan-400/25 pointer-events-none" />
          <span className="text-sm drop-shadow-[0_0_8px_rgba(0,240,255,0.9)]">❖</span>
        </button>

        {/* Settings Button */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="px-2 py-1 rounded-lg border border-slate-700/60 bg-[#0E1524]/70 text-slate-300 hover:text-white hover:border-cyan-400/50 text-[11px] flex items-center justify-center transition-all active:scale-95"
          title="Controller Settings"
        >
          ⚙
        </button>
      </div>

      {/* Row 3: Pop-Out Touchpad Button (Does not shift any layout) */}
      {onToggleTouchpad && (
        <button
          type="button"
          onClick={handleTouchpadClick}
          className={`w-full py-1 px-2 rounded-lg border text-[9px] font-mono font-bold tracking-wider select-none touch-none transition-all flex items-center justify-center gap-1.5 ${
            isTouchpadOpen
              ? 'bg-gradient-to-r from-cyan-400 to-cyan-500 text-slate-950 border-white shadow-[0_0_15px_rgba(0,240,255,1)] scale-95'
              : 'bg-cyan-950/30 text-cyan-300 border-cyan-500/40 hover:border-cyan-400 hover:bg-cyan-950/60 active:scale-95 shadow-sm'
          }`}
        >
          <MousePointer className="w-2.5 h-2.5 text-cyan-400" />
          <span>{isTouchpadOpen ? 'CLOSE PAD' : '🖱️ MOUSE PAD'}</span>
        </button>
      )}

      {/* Row 4: Motion / Gyro Controller Quick Toggle + Instant Zero */}
      {onToggleMotion && (
        <div className="w-full flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(15, 0.8, isIOS);
              onToggleMotion();
            }}
            className={`flex-1 py-1 px-1.5 rounded-lg border text-[8.5px] font-mono font-bold tracking-wider select-none touch-none transition-all flex items-center justify-center gap-1 ${
              motionEnabled
                ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 border-white shadow-[0_0_14px_rgba(16,185,129,0.9)] scale-[0.98]'
                : 'bg-[#0E1524]/80 text-slate-300 border-slate-700/70 hover:border-emerald-400/60 hover:text-emerald-300 active:scale-95'
            }`}
            title="Toggle Gyro / Tilt Motion Controller"
          >
            <Compass className={`w-2.5 h-2.5 ${motionEnabled ? 'text-slate-950 animate-spin' : 'text-emerald-400'}`} />
            <span>
              {motionEnabled
                ? motionMode === 'steering'
                  ? 'GYRO: STEER'
                  : motionMode === 'aim'
                  ? 'GYRO: AIM'
                  : 'GYRO: AIR'
                : 'MOTION'}
            </span>
          </button>

          {motionEnabled && onRecenterMotion && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light', 0.9, isIOS);
                onRecenterMotion();
              }}
              className="p-1 rounded-lg border border-emerald-400/50 bg-emerald-950/60 text-emerald-300 hover:text-white active:scale-90 transition-all"
              title="Recenter Gyro Zero"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
