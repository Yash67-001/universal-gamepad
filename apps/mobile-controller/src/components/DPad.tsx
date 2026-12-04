import React, { useRef, useState, useCallback, useEffect } from 'react';
import { triggerHaptic } from '../utils/haptics';

interface DPadProps {
  onDirectionChange: (dir: { up: boolean; down: boolean; left: boolean; right: boolean }) => void;
  size?: number; // default 155px
  isIOS?: boolean;
}

export const DPad: React.FC<DPadProps> = ({ onDirectionChange, size = 155, isIOS = false }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const activePointerId = useRef<number | null>(null);
  const activeTouchId = useRef<number | null>(null);
  const isActiveRef = useRef(false);
  const [activeDirs, setActiveDirs] = useState({ up: false, down: false, left: false, right: false });

  const updateDirectionsFromPoint = useCallback(
    (clientX: number, clientY: number) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;

      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = clientX - centerX;
      const dy = clientY - centerY;
      const dist = Math.hypot(dx, dy);

      // Deadzone at center
      if (dist < (size / 2) * 0.18) {
        const none = { up: false, down: false, left: false, right: false };
        setActiveDirs(none);
        onDirectionChange(none);
        return;
      }

      const angle = Math.atan2(dy, dx);
      const deg = (angle * 180) / Math.PI;

      const right = deg >= -67.5 && deg <= 67.5;
      const down = deg >= 22.5 && deg <= 157.5;
      const left = deg >= 112.5 || deg <= -112.5;
      const up = deg >= -157.5 && deg <= -22.5;

      const newDirs = { up, down, left, right };
      setActiveDirs(newDirs);
      onDirectionChange(newDirs);
    },
    [onDirectionChange, size]
  );

  const resetDPad = useCallback(() => {
    const wasActive =
      isActiveRef.current ||
      activePointerId.current !== null ||
      activeTouchId.current !== null;
    activePointerId.current = null;
    activeTouchId.current = null;
    isActiveRef.current = false;
    if (wasActive) {
      const none = { up: false, down: false, left: false, right: false };
      setActiveDirs(none);
      onDirectionChange(none);
    }
  }, [onDirectionChange]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeTouchId.current !== null) return;
    activePointerId.current = e.pointerId;
    isActiveRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    triggerHaptic(15, 0.8, isIOS);
    updateDirectionsFromPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null && activePointerId.current === e.pointerId) {
      updateDirectionsFromPoint(e.clientX, e.clientY);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null && activePointerId.current === e.pointerId) {
      resetDPad();
    }
  };

  // Touch Event Handlers for iOS Safari multi-touch
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (activeTouchId.current !== null || e.changedTouches.length === 0) return;
    const touch = e.changedTouches[0];
    activeTouchId.current = touch.identifier;
    isActiveRef.current = true;
    triggerHaptic(15, 0.8, isIOS);
    updateDirectionsFromPoint(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.cancelable) e.preventDefault();
    if (activeTouchId.current === null) return;
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].identifier === activeTouchId.current) {
        updateDirectionsFromPoint(e.touches[i].clientX, e.touches[i].clientY);
        return;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (activeTouchId.current === null) {
      resetDPad();
      return;
    }
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === activeTouchId.current) {
        resetDPad();
        return;
      }
    }
    let found = false;
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].identifier === activeTouchId.current) {
        found = true;
        break;
      }
    }
    if (!found) {
      resetDPad();
    }
  };

  useEffect(() => {
    const handleGlobalPointerRelease = (e: PointerEvent) => {
      if (activePointerId.current !== null && activePointerId.current === e.pointerId) {
        resetDPad();
      }
    };

    const handleGlobalTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        resetDPad();
        return;
      }
      if (activeTouchId.current !== null) {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === activeTouchId.current) {
            resetDPad();
            return;
          }
        }
        let found = false;
        for (let i = 0; i < e.touches.length; i++) {
          if (e.touches[i].identifier === activeTouchId.current) {
            found = true;
            break;
          }
        }
        if (!found) {
          resetDPad();
        }
      }
    };

    const handleGlobalTouchMove = (e: TouchEvent) => {
      if (activeTouchId.current !== null) {
        let found = false;
        for (let i = 0; i < e.touches.length; i++) {
          if (e.touches[i].identifier === activeTouchId.current) {
            found = true;
            break;
          }
        }
        if (!found) {
          resetDPad();
        }
      }
    };

    const handleCancel = () => resetDPad();

    window.addEventListener('pointerup', handleGlobalPointerRelease, { passive: true });
    window.addEventListener('pointercancel', handleGlobalPointerRelease, { passive: true });
    window.addEventListener('touchend', handleGlobalTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleGlobalTouchEnd, { passive: true });
    window.addEventListener('touchmove', handleGlobalTouchMove, { passive: true });
    window.addEventListener('blur', handleCancel);
    document.addEventListener('visibilitychange', handleCancel);

    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerRelease);
      window.removeEventListener('pointercancel', handleGlobalPointerRelease);
      window.removeEventListener('touchend', handleGlobalTouchEnd);
      window.removeEventListener('touchcancel', handleGlobalTouchEnd);
      window.removeEventListener('touchmove', handleGlobalTouchMove);
      window.removeEventListener('blur', handleCancel);
      document.removeEventListener('visibilitychange', handleCancel);
    };
  }, [resetDPad]);

  const isAnyActive = activeDirs.up || activeDirs.down || activeDirs.left || activeDirs.right;

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      style={{ width: `${size}px`, height: `${size}px` }}
      className="relative select-none touch-none flex items-center justify-center p-1 shrink-0"
    >
      {/* Molded Cross Pad */}
      <div className="absolute w-[34%] h-[86%] bg-[#171A23] rounded-xl border border-white/10 shadow-md" />
      <div className="absolute h-[34%] w-[86%] bg-[#171A23] rounded-xl border border-white/10 shadow-md" />

      {/* Up */}
      <div
        className={`absolute top-[7%] w-[34%] h-[29%] rounded-t-xl flex items-center justify-center transition-all ${
          activeDirs.up
            ? 'bg-sky-400 text-slate-950 scale-95'
            : 'text-zinc-400'
        }`}
      >
        <span className="font-bold text-xs">▲</span>
      </div>

      {/* Down */}
      <div
        className={`absolute bottom-[7%] w-[34%] h-[29%] rounded-b-xl flex items-center justify-center transition-all ${
          activeDirs.down
            ? 'bg-sky-400 text-slate-950 scale-95'
            : 'text-zinc-400'
        }`}
      >
        <span className="font-bold text-xs">▼</span>
      </div>

      {/* Left */}
      <div
        className={`absolute left-[7%] h-[34%] w-[29%] rounded-l-xl flex items-center justify-center transition-all ${
          activeDirs.left
            ? 'bg-sky-400 text-slate-950 scale-95'
            : 'text-zinc-400'
        }`}
      >
        <span className="font-bold text-xs">◀</span>
      </div>

      {/* Right */}
      <div
        className={`absolute right-[7%] h-[34%] w-[29%] rounded-r-xl flex items-center justify-center transition-all ${
          activeDirs.right
            ? 'bg-sky-400 text-slate-950 scale-95'
            : 'text-zinc-400'
        }`}
      >
        <span className="font-bold text-xs">▶</span>
      </div>

      {/* Center Pivot */}
      <div className="absolute w-[28%] h-[28%] rounded-full bg-[#11141B] border border-white/10 flex items-center justify-center pointer-events-none">
        <div
          className={`w-2 h-2 rounded-full transition-colors ${
            isAnyActive ? 'bg-sky-400' : 'bg-zinc-700'
          }`}
        />
      </div>
    </div>
  );
};
