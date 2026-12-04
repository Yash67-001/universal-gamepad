import React, { useRef, useState, useCallback, useEffect } from 'react';
import { ControllerProfileType } from '@universal-gamepad/shared-protocol';
import { triggerHaptic } from '../utils/haptics';

interface ActionButtonsProps {
  layout: ControllerProfileType;
  onButtonChange: (button: 'a' | 'b' | 'x' | 'y', pressed: boolean) => void;
  size?: number; // default 165px
  isIOS?: boolean;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({
  layout,
  onButtonChange,
  size = 165,
  isIOS = false,
}) => {
  const [pressed, setPressed] = useState<{ a: boolean; b: boolean; x: boolean; y: boolean }>({
    a: false,
    b: false,
    x: false,
    y: false,
  });

  const buttonPointers = useRef<{ [key: string]: number | null }>({
    a: null,
    b: null,
    x: null,
    y: null,
  });

  const buttonTouches = useRef<{ [key: string]: number | null }>({
    a: null,
    b: null,
    x: null,
    y: null,
  });

  const activeState = useRef<{ [key: string]: boolean }>({
    a: false,
    b: false,
    x: false,
    y: false,
  });

  const releaseButton = useCallback(
    (buttonKey: 'a' | 'b' | 'x' | 'y') => {
      const wasActive =
        activeState.current[buttonKey] ||
        buttonPointers.current[buttonKey] !== null ||
        buttonTouches.current[buttonKey] !== null;
      buttonPointers.current[buttonKey] = null;
      buttonTouches.current[buttonKey] = null;
      activeState.current[buttonKey] = false;
      if (!wasActive) return;

      setPressed((prev) => {
        if (!prev[buttonKey]) return prev;
        return { ...prev, [buttonKey]: false };
      });
      onButtonChange(buttonKey, false);
    },
    [onButtonChange]
  );

  const pressButton = useCallback(
    (buttonKey: 'a' | 'b' | 'x' | 'y', pointerId?: number, touchId?: number) => {
      if (pointerId !== undefined) buttonPointers.current[buttonKey] = pointerId;
      if (touchId !== undefined) buttonTouches.current[buttonKey] = touchId;
      activeState.current[buttonKey] = true;
      triggerHaptic(18, 0.9, isIOS);

      setPressed((prev) => {
        if (prev[buttonKey]) return prev;
        return { ...prev, [buttonKey]: true };
      });
      onButtonChange(buttonKey, true);
    },
    [isIOS, onButtonChange]
  );

  const handlePointerDown = (buttonKey: 'a' | 'b' | 'x' | 'y', e: React.PointerEvent<HTMLButtonElement>) => {
    if (buttonTouches.current[buttonKey] !== null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    pressButton(buttonKey, e.pointerId, undefined);
  };

  const handlePointerUp = (buttonKey: 'a' | 'b' | 'x' | 'y', e: React.PointerEvent<HTMLButtonElement>) => {
    if (buttonPointers.current[buttonKey] !== null && buttonPointers.current[buttonKey] === e.pointerId) {
      releaseButton(buttonKey);
    }
  };

  const handleTouchStart = (buttonKey: 'a' | 'b' | 'x' | 'y', e: React.TouchEvent<HTMLButtonElement>) => {
    if (buttonTouches.current[buttonKey] !== null || e.changedTouches.length === 0) return;
    const touch = e.changedTouches[0];
    pressButton(buttonKey, undefined, touch.identifier);
  };

  const handleTouchEnd = (buttonKey: 'a' | 'b' | 'x' | 'y', e: React.TouchEvent<HTMLButtonElement>) => {
    const tid = buttonTouches.current[buttonKey];
    if (tid === null) {
      releaseButton(buttonKey);
      return;
    }
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === tid) {
        releaseButton(buttonKey);
        return;
      }
    }
  };

  const resetAll = useCallback(() => {
    const keys: Array<'a' | 'b' | 'x' | 'y'> = ['a', 'b', 'x', 'y'];
    for (const k of keys) {
      releaseButton(k);
    }
  }, [releaseButton]);

  useEffect(() => {
    const handleGlobalPointerRelease = (e: PointerEvent) => {
      const keys: Array<'a' | 'b' | 'x' | 'y'> = ['a', 'b', 'x', 'y'];
      for (const k of keys) {
        if (buttonPointers.current[k] === e.pointerId) {
          releaseButton(k);
        }
      }
    };

    const handleGlobalTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        resetAll();
        return;
      }
      const keys: Array<'a' | 'b' | 'x' | 'y'> = ['a', 'b', 'x', 'y'];
      for (const k of keys) {
        const tid = buttonTouches.current[k];
        if (tid !== null) {
          let found = false;
          for (let i = 0; i < e.touches.length; i++) {
            if (e.touches[i].identifier === tid) {
              found = true;
              break;
            }
          }
          if (!found) {
            releaseButton(k);
          }
        }
      }
    };

    const handleGlobalTouchMove = (e: TouchEvent) => {
      const keys: Array<'a' | 'b' | 'x' | 'y'> = ['a', 'b', 'x', 'y'];
      for (const k of keys) {
        const tid = buttonTouches.current[k];
        if (tid !== null) {
          let found = false;
          for (let i = 0; i < e.touches.length; i++) {
            if (e.touches[i].identifier === tid) {
              found = true;
              break;
            }
          }
          if (!found) {
            releaseButton(k);
          }
        }
      }
    };

    window.addEventListener('pointerup', handleGlobalPointerRelease, { passive: true });
    window.addEventListener('pointercancel', handleGlobalPointerRelease, { passive: true });
    window.addEventListener('touchend', handleGlobalTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleGlobalTouchEnd, { passive: true });
    window.addEventListener('touchmove', handleGlobalTouchMove, { passive: true });
    window.addEventListener('blur', resetAll);
    document.addEventListener('visibilitychange', resetAll);

    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerRelease);
      window.removeEventListener('pointercancel', handleGlobalPointerRelease);
      window.removeEventListener('touchend', handleGlobalTouchEnd);
      window.removeEventListener('touchcancel', handleGlobalTouchEnd);
      window.removeEventListener('touchmove', handleGlobalTouchMove);
      window.removeEventListener('blur', resetAll);
      document.removeEventListener('visibilitychange', resetAll);
    };
  }, [releaseButton, resetAll]);

  // Button labels and matte pressed/idle finishes per profile
  const getLabels = () => {
    if (layout === 'playstation') {
      return {
        bottom: {
          key: 'a' as const,
          label: '✕',
          color: 'text-blue-400',
          glow: 'bg-blue-500 border-blue-300 text-white shadow-md',
          border: 'border-blue-500/35',
          ambientGlow: 'bg-blue-500/10',
        },
        right: {
          key: 'b' as const,
          label: '○',
          color: 'text-rose-400',
          glow: 'bg-rose-500 border-rose-300 text-white shadow-md',
          border: 'border-rose-500/35',
          ambientGlow: 'bg-rose-500/10',
        },
        left: {
          key: 'x' as const,
          label: '□',
          color: 'text-fuchsia-400',
          glow: 'bg-fuchsia-500 border-fuchsia-300 text-white shadow-md',
          border: 'border-fuchsia-500/35',
          ambientGlow: 'bg-fuchsia-500/10',
        },
        top: {
          key: 'y' as const,
          label: '△',
          color: 'text-emerald-400',
          glow: 'bg-emerald-500 border-emerald-300 text-slate-950 shadow-md',
          border: 'border-emerald-500/35',
          ambientGlow: 'bg-emerald-500/10',
        },
      };
    }
    if (layout === 'nintendo') {
      return {
        bottom: {
          key: 'b' as const,
          label: 'B',
          color: 'text-amber-400',
          glow: 'bg-amber-400 border-amber-200 text-slate-950 font-black shadow-md',
          border: 'border-amber-500/35',
          ambientGlow: 'bg-amber-500/10',
        },
        right: {
          key: 'a' as const,
          label: 'A',
          color: 'text-rose-400',
          glow: 'bg-rose-500 border-rose-300 text-white font-black shadow-md',
          border: 'border-rose-500/35',
          ambientGlow: 'bg-rose-500/10',
        },
        left: {
          key: 'y' as const,
          label: 'Y',
          color: 'text-emerald-400',
          glow: 'bg-emerald-500 border-emerald-300 text-slate-950 font-black shadow-md',
          border: 'border-emerald-500/35',
          ambientGlow: 'bg-emerald-500/10',
        },
        top: {
          key: 'x' as const,
          label: 'X',
          color: 'text-sky-400',
          glow: 'bg-sky-400 border-sky-200 text-slate-950 font-black shadow-md',
          border: 'border-sky-500/35',
          ambientGlow: 'bg-sky-500/10',
        },
      };
    }
    if (layout === 'racing') {
      return {
        bottom: {
          key: 'a' as const,
          label: 'GAS',
          color: 'text-emerald-400',
          glow: 'bg-emerald-500 border-emerald-300 text-slate-950 font-black shadow-md',
          border: 'border-emerald-500/35',
          ambientGlow: 'bg-emerald-500/10',
        },
        right: {
          key: 'b' as const,
          label: 'BRK',
          color: 'text-rose-400',
          glow: 'bg-rose-500 border-rose-300 text-white font-black shadow-md',
          border: 'border-rose-500/35',
          ambientGlow: 'bg-rose-500/10',
        },
        left: {
          key: 'x' as const,
          label: 'NITRO',
          color: 'text-sky-400',
          glow: 'bg-sky-400 border-sky-200 text-slate-950 font-black shadow-md',
          border: 'border-sky-500/35',
          ambientGlow: 'bg-sky-500/10',
        },
        top: {
          key: 'y' as const,
          label: 'CAM',
          color: 'text-amber-400',
          glow: 'bg-amber-400 border-amber-200 text-slate-950 font-black shadow-md',
          border: 'border-amber-500/35',
          ambientGlow: 'bg-amber-500/10',
        },
      };
    }
    if (layout === 'kbm') {
      return {
        bottom: {
          key: 'a' as const,
          label: 'SPACE',
          color: 'text-emerald-400',
          glow: 'bg-emerald-500 border-emerald-300 text-slate-950 font-black shadow-md',
          border: 'border-emerald-500/35',
          ambientGlow: 'bg-emerald-500/10',
        },
        right: {
          key: 'b' as const,
          label: 'CTRL',
          color: 'text-rose-400',
          glow: 'bg-rose-500 border-rose-300 text-white font-black shadow-md',
          border: 'border-rose-500/35',
          ambientGlow: 'bg-rose-500/10',
        },
        left: {
          key: 'x' as const,
          label: 'SHIFT',
          color: 'text-sky-400',
          glow: 'bg-sky-400 border-sky-200 text-slate-950 font-black shadow-md',
          border: 'border-sky-500/35',
          ambientGlow: 'bg-sky-500/10',
        },
        top: {
          key: 'y' as const,
          label: 'E',
          color: 'text-amber-400',
          glow: 'bg-amber-400 border-amber-200 text-slate-950 font-black shadow-md',
          border: 'border-amber-500/35',
          ambientGlow: 'bg-amber-500/10',
        },
      };
    }
    if (layout === 'arcade') {
      return {
        bottom: {
          key: 'a' as const,
          label: '1',
          color: 'text-emerald-400',
          glow: 'bg-emerald-500 border-emerald-300 text-slate-950 font-black shadow-md',
          border: 'border-emerald-500/35',
          ambientGlow: 'bg-emerald-500/10',
        },
        right: {
          key: 'b' as const,
          label: '2',
          color: 'text-rose-400',
          glow: 'bg-rose-500 border-rose-300 text-white font-black shadow-md',
          border: 'border-rose-500/35',
          ambientGlow: 'bg-rose-500/10',
        },
        left: {
          key: 'x' as const,
          label: '3',
          color: 'text-sky-400',
          glow: 'bg-sky-400 border-sky-200 text-slate-950 font-black shadow-md',
          border: 'border-sky-500/35',
          ambientGlow: 'bg-sky-500/10',
        },
        top: {
          key: 'y' as const,
          label: '4',
          color: 'text-amber-400',
          glow: 'bg-amber-400 border-amber-200 text-slate-950 font-black shadow-md',
          border: 'border-amber-500/35',
          ambientGlow: 'bg-amber-500/10',
        },
      };
    }
    if (layout === 'generic') {
      return {
        bottom: {
          key: 'a' as const,
          label: 'S',
          color: 'text-emerald-400',
          glow: 'bg-emerald-500 border-emerald-300 text-slate-950 font-black shadow-md',
          border: 'border-emerald-500/35',
          ambientGlow: 'bg-emerald-500/10',
        },
        right: {
          key: 'b' as const,
          label: 'E',
          color: 'text-rose-400',
          glow: 'bg-rose-500 border-rose-300 text-white font-black shadow-md',
          border: 'border-rose-500/35',
          ambientGlow: 'bg-rose-500/10',
        },
        left: {
          key: 'x' as const,
          label: 'W',
          color: 'text-sky-400',
          glow: 'bg-sky-400 border-sky-200 text-slate-950 font-black shadow-md',
          border: 'border-sky-500/35',
          ambientGlow: 'bg-sky-500/10',
        },
        top: {
          key: 'y' as const,
          label: 'N',
          color: 'text-amber-400',
          glow: 'bg-amber-400 border-amber-200 text-slate-950 font-black shadow-md',
          border: 'border-amber-500/35',
          ambientGlow: 'bg-amber-500/10',
        },
      };
    }
    // Default Xbox
    return {
      bottom: {
        key: 'a' as const,
        label: 'A',
        color: 'text-emerald-400',
        glow: 'bg-emerald-500 border-emerald-300 text-slate-950 font-black shadow-md',
        border: 'border-emerald-500/35',
        ambientGlow: 'bg-emerald-500/10',
      },
      right: {
        key: 'b' as const,
        label: 'B',
        color: 'text-rose-400',
        glow: 'bg-rose-500 border-rose-300 text-white font-black shadow-md',
        border: 'border-rose-500/35',
        ambientGlow: 'bg-rose-500/10',
      },
      left: {
        key: 'x' as const,
        label: 'X',
        color: 'text-sky-400',
        glow: 'bg-sky-400 border-sky-200 text-slate-950 font-black shadow-md',
        border: 'border-sky-500/35',
        ambientGlow: 'bg-sky-500/10',
      },
      top: {
        key: 'y' as const,
        label: 'Y',
        color: 'text-amber-400',
        glow: 'bg-amber-400 border-amber-200 text-slate-950 font-black shadow-md',
        border: 'border-amber-500/35',
        ambientGlow: 'bg-amber-500/10',
      },
    };
  };

  const labels = getLabels();
  // Inset button sizing: comfortable 33% diameter leaves 34% center clearance and guaranteed outer breathing room
  const btnSize = Math.max(34, Math.round(size * 0.33));
  const fontSize = Math.max(13, Math.round(btnSize * 0.44));

  const renderButton = (
    item: {
      key: 'a' | 'b' | 'x' | 'y';
      label: string;
      color: string;
      glow: string;
      border: string;
      ambientGlow: string;
    },
    posClass: string
  ) => {
    const isBtnPressed = pressed[item.key];
    const len = item.label.length;
    const dynamicFontSize =
      len >= 5
        ? Math.max(7, Math.round(btnSize * 0.22))
        : len >= 3
        ? Math.max(8, Math.round(btnSize * 0.27))
        : fontSize;
    return (
      <div
        key={item.key}
        style={{ width: `${btnSize}px`, height: `${btnSize}px` }}
        className={`absolute ${posClass} flex items-center justify-center`}
      >
        <button
          type="button"
          onPointerDown={(e) => handlePointerDown(item.key, e)}
          onPointerUp={(e) => handlePointerUp(item.key, e)}
          onPointerCancel={(e) => handlePointerUp(item.key, e)}
          onTouchStart={(e) => handleTouchStart(item.key, e)}
          onTouchEnd={(e) => handleTouchEnd(item.key, e)}
          onTouchCancel={() => releaseButton(item.key)}
          style={{ width: `${btnSize}px`, height: `${btnSize}px`, fontSize: `${dynamicFontSize}px` }}
          className={`relative rounded-full border flex items-center justify-center select-none touch-none transition-all duration-75 active:scale-90 ${
            isBtnPressed
              ? `${item.glow} scale-90 border-white/80`
              : `bg-[#1B1F29] ${item.color} border-white/15 shadow-md hover:border-white/25`
          }`}
        >
          <span className="font-bold tracking-tight">
            {item.label}
          </span>
        </button>
      </div>
    );
  };

  return (
    <div
      style={{ width: `${size}px`, height: `${size}px` }}
      className="relative select-none touch-none flex items-center justify-center shrink-0"
    >
      <div className="absolute w-[66%] h-[66%] border border-white/[0.06] rotate-45 pointer-events-none rounded-2xl bg-[#10131B]" />

      {renderButton(labels.top, 'top-[5%] left-1/2 -translate-x-1/2')}
      {renderButton(labels.bottom, 'bottom-[5%] left-1/2 -translate-x-1/2')}
      {renderButton(labels.left, 'left-[5%] top-1/2 -translate-y-1/2')}
      {renderButton(labels.right, 'right-[5%] top-1/2 -translate-y-1/2')}
    </div>
  );
};
