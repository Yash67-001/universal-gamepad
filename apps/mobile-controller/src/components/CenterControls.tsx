import React, { useState, useRef, useCallback, useEffect } from 'react';
import { MotionMode } from '@universal-gamepad/shared-protocol';
import { triggerHaptic } from '../utils/haptics';
import { MousePointer, Compass, RotateCcw, Settings, Home } from 'lucide-react';

interface CenterControlsProps {
  onButtonChange: (btn: 'select' | 'start' | 'home' | 'turbo', pressed: boolean) => void;
  onOpenSettings: () => void;
  onToggleTouchpad?: () => void;
  isTouchpadOpen?: boolean;
  onToggleMotion?: () => void;
  onRecenterMotion?: () => void;
  motionEnabled?: boolean;
  motionMode?: MotionMode;
  isIOS?: boolean;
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

  const motionLabel = motionEnabled
    ? motionMode === 'steering'
      ? 'Steer On'
      : motionMode === 'aim'
      ? 'Aim On'
      : 'Air Mouse'
    : 'Motion';

  return (
    <div className="flex flex-col items-center gap-1.5 select-none touch-none surface-panel p-2.5 rounded-2xl min-w-[132px] max-w-[158px]">
      {/* Select & Start */}
      <div className="w-full flex items-center justify-between gap-1.5">
        <button
          type="button"
          {...makeHandlers('select')}
          className={`flex-1 py-1.5 rounded-lg border text-[10px] font-semibold tracking-wide select-none touch-none transition-all ${
            selectPressed
              ? 'bg-sky-400 text-slate-950 border-sky-300 scale-95'
              : 'bg-[#1D212B] text-zinc-300 border-white/10 hover:text-white active:scale-95'
          }`}
        >
          SELECT
        </button>

        <button
          type="button"
          {...makeHandlers('start')}
          className={`flex-1 py-1.5 rounded-lg border text-[10px] font-semibold tracking-wide select-none touch-none transition-all ${
            startPressed
              ? 'bg-sky-400 text-slate-950 border-sky-300 scale-95'
              : 'bg-[#1D212B] text-zinc-300 border-white/10 hover:text-white active:scale-95'
          }`}
        >
          START
        </button>
      </div>

      {/* Turbo, Guide/Home, Settings */}
      <div className="w-full flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={handleTurboToggle}
          className={`px-2 py-1 rounded-lg border text-[9px] font-semibold tracking-wide transition-all ${
            turboActive
              ? 'bg-amber-400 text-slate-950 border-amber-300'
              : 'bg-[#191D26] text-zinc-400 border-white/10 hover:text-zinc-200'
          }`}
          title="Rapid-Fire Turbo"
        >
          TURBO
        </button>

        <button
          type="button"
          {...makeHandlers('home')}
          className={`w-8 h-8 rounded-full border flex items-center justify-center select-none touch-none transition-all shrink-0 ${
            homePressed
              ? 'bg-sky-400 text-slate-950 border-sky-200 scale-90'
              : 'bg-[#1D212B] text-zinc-200 border-white/15 hover:border-white/30'
          }`}
          title="Home / Guide"
        >
          <Home className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="px-2 py-1 rounded-lg border border-white/10 bg-[#191D26] text-zinc-300 hover:text-white hover:border-white/25 transition-all active:scale-95"
          title="Settings"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Trackpad Button */}
      {onToggleTouchpad && (
        <button
          type="button"
          onClick={handleTouchpadClick}
          className={`w-full py-1.5 px-2 rounded-lg border text-[10px] font-medium select-none touch-none transition-all flex items-center justify-center gap-1.5 ${
            isTouchpadOpen
              ? 'bg-sky-400 text-slate-950 border-sky-300 scale-[0.98]'
              : 'bg-[#1A1F2A] text-zinc-200 border-white/10 hover:border-sky-400/50 active:scale-95'
          }`}
        >
          <MousePointer className="w-3 h-3" />
          <span>{isTouchpadOpen ? 'Close Pad' : 'Trackpad'}</span>
        </button>
      )}

      {/* Motion / Gyro Toggle + Quick Zero */}
      {onToggleMotion && (
        <div className="w-full flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(15, 0.8, isIOS);
              onToggleMotion();
            }}
            className={`flex-1 py-1.5 px-2 rounded-lg border text-[10px] font-medium select-none touch-none transition-all flex items-center justify-center gap-1.5 ${
              motionEnabled
                ? 'bg-amber-400 text-slate-950 border-amber-300 font-semibold scale-[0.98]'
                : 'bg-[#1A1F2A] text-zinc-300 border-white/10 hover:border-amber-400/50 hover:text-amber-200 active:scale-95'
            }`}
            title="Toggle Motion / Gyro Controller"
          >
            <Compass className="w-3 h-3" />
            <span>{motionLabel}</span>
          </button>

          {motionEnabled && onRecenterMotion && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light', 0.9, isIOS);
                onRecenterMotion();
              }}
              className="p-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 active:scale-90 transition-all"
              title="Recenter Zero"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
