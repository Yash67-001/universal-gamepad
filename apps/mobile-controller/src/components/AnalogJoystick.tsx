import React, { useRef, useState, useEffect, useCallback } from 'react';
import { JoystickConfig } from '@universal-gamepad/shared-protocol';
import { applyRadialDeadzone, touchOffsetToNormalized } from '@universal-gamepad/controller-core';
import { triggerHaptic } from '../utils/haptics';

interface AnalogJoystickProps {
  label: string; // "LS" or "RS"
  clickLabel: string; // "L3" or "R3"
  config: JoystickConfig;
  onMove: (x: number, y: number) => void;
  onClickToggle: (pressed: boolean) => void;
  size?: number; // default 145px
  isIOS?: boolean;
}

export const AnalogJoystick: React.FC<AnalogJoystickProps> = ({
  label,
  clickLabel,
  config,
  onMove,
  onClickToggle,
  size = 145,
  isIOS = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGLineElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);

  const activePointerId = useRef<number | null>(null);
  const activeTouchId = useRef<number | null>(null);
  const isActiveRef = useRef(false);
  const centerPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPressed, setIsPressed] = useState(false);
  const [isStickClicked, setIsStickClicked] = useState(false);

  const maxRadius = size / 2;
  const knobRadius = size * 0.28;

  const resetStick = useCallback(() => {
    const wasActive =
      isActiveRef.current ||
      activePointerId.current !== null ||
      activeTouchId.current !== null;
    activePointerId.current = null;
    activeTouchId.current = null;
    isActiveRef.current = false;
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
    if (lineRef.current) {
      lineRef.current.setAttribute('x2', (size / 2).toString());
      lineRef.current.setAttribute('y2', (size / 2).toString());
    }
    if (hudRef.current) {
      hudRef.current.textContent = '';
    }
    if (wasActive) {
      setIsPressed(false);
      onMove(0, 0);
    }
  }, [onMove, size]);

  const updatePosition = useCallback(
    (clientX: number, clientY: number) => {
      const deltaX = clientX - centerPos.current.x;
      const deltaY = clientY - centerPos.current.y;

      const rawNormalized = touchOffsetToNormalized(deltaX, deltaY, maxRadius);
      const finalPoint = applyRadialDeadzone(rawNormalized.x, rawNormalized.y, config);

      // Visual knob offset clamped to max boundary
      const visualDist = Math.hypot(deltaX, deltaY);
      const clampedDist = Math.min(maxRadius - knobRadius * 0.45, visualDist);
      const angle = Math.atan2(deltaY, deltaX);
      const kX = Math.cos(angle) * clampedDist;
      const kY = Math.sin(angle) * clampedDist;

      // DIRECT GPU DOM UPDATE (Zero React re-render bottleneck at 120Hz!)
      if (knobRef.current) {
        knobRef.current.style.transform = `translate3d(${kX}px, ${kY}px, 0)`;
      }
      if (lineRef.current) {
        lineRef.current.setAttribute('x2', (size / 2 + kX).toString());
        lineRef.current.setAttribute('y2', (size / 2 + kY).toString());
      }
      if (hudRef.current) {
        const deg = Math.round(((angle * 180) / Math.PI + 360) % 360);
        const mag = Math.min(100, Math.round((clampedDist / (maxRadius - knobRadius * 0.45)) * 100));
        hudRef.current.textContent = `${deg}° • ${mag}%`;
      }

      onMove(finalPoint.x, finalPoint.y);
    },
    [config, maxRadius, knobRadius, onMove, size]
  );

  const startTracking = (clientX: number, clientY: number, pointerId?: number, touchId?: number) => {
    if (pointerId !== undefined) activePointerId.current = pointerId;
    if (touchId !== undefined) activeTouchId.current = touchId;
    isActiveRef.current = true;

    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      centerPos.current = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }

    setIsPressed(true);
    updatePosition(clientX, clientY);
  };

  // Pointer Event Handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // If touch was already registered, let touch handler lead
    if (activeTouchId.current !== null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    startTracking(e.clientX, e.clientY, e.pointerId, undefined);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null && activePointerId.current === e.pointerId) {
      updatePosition(e.clientX, e.clientY);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null && activePointerId.current === e.pointerId) {
      resetStick();
    }
  };

  // Touch Event Handlers (Native multi-touch on iOS Safari and Android Chrome)
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (activeTouchId.current !== null || e.changedTouches.length === 0) return;
    const touch = e.changedTouches[0];
    startTracking(touch.clientX, touch.clientY, undefined, touch.identifier);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.cancelable) e.preventDefault();
    if (activeTouchId.current === null) return;
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].identifier === activeTouchId.current) {
        updatePosition(e.touches[i].clientX, e.touches[i].clientY);
        return;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (activeTouchId.current === null) {
      resetStick();
      return;
    }
    // Check if our touch finished
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === activeTouchId.current) {
        resetStick();
        return;
      }
    }
    // Or if our touch is no longer in touches list
    let stillPresent = false;
    for (let i = 0; i < e.touches.length; i++) {
      if (e.touches[i].identifier === activeTouchId.current) {
        stillPresent = true;
        break;
      }
    }
    if (!stillPresent) {
      resetStick();
    }
  };

  const handleStickClick = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    const next = !isStickClicked;
    setIsStickClicked(next);
    triggerHaptic('medium', 1.0, isIOS);
    onClickToggle(next);
  };

  // Global Multi-layer Window & Document Failsafes
  useEffect(() => {
    const handleGlobalPointerRelease = (e: PointerEvent) => {
      if (activePointerId.current !== null && activePointerId.current === e.pointerId) {
        resetStick();
      }
    };

    const handleGlobalTouchEnd = (e: TouchEvent) => {
      // 1. If no touches remain on screen, always snap to center
      if (e.touches.length === 0) {
        resetStick();
        return;
      }

      // 2. If this stick has an active touch, check if it's still alive
      if (activeTouchId.current !== null) {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === activeTouchId.current) {
            resetStick();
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
          resetStick();
        }
      }
    };

    const handleGlobalTouchMove = (e: TouchEvent) => {
      // Self-healing check: if stick is deflected but active touch ID is missing from active touches, auto-heal!
      if (activeTouchId.current !== null) {
        let found = false;
        for (let i = 0; i < e.touches.length; i++) {
          if (e.touches[i].identifier === activeTouchId.current) {
            found = true;
            break;
          }
        }
        if (!found) {
          resetStick();
        }
      }
    };

    const handleWindowBlur = () => {
      resetStick();
      setIsStickClicked(false);
      onClickToggle(false);
    };

    window.addEventListener('pointerup', handleGlobalPointerRelease, { passive: true });
    window.addEventListener('pointercancel', handleGlobalPointerRelease, { passive: true });
    window.addEventListener('touchend', handleGlobalTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleGlobalTouchEnd, { passive: true });
    window.addEventListener('touchmove', handleGlobalTouchMove, { passive: true });
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('contextmenu', handleWindowBlur);
    document.addEventListener('visibilitychange', handleWindowBlur);

    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerRelease);
      window.removeEventListener('pointercancel', handleGlobalPointerRelease);
      window.removeEventListener('touchend', handleGlobalTouchEnd);
      window.removeEventListener('touchcancel', handleGlobalTouchEnd);
      window.removeEventListener('touchmove', handleGlobalTouchMove);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('contextmenu', handleWindowBlur);
      document.removeEventListener('visibilitychange', handleWindowBlur);
    };
  }, [resetStick, onClickToggle]);

  return (
    <div
      style={{ width: `${size}px`, height: `${size}px` }}
      className="relative select-none touch-none flex items-center justify-center shrink-0"
    >
      {/* Outer Stick Well */}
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
        className={`relative rounded-full transition-colors duration-150 touch-none flex items-center justify-center p-1.5 stick-well ${
          isPressed
            ? 'border border-sky-400/60'
            : 'border border-white/10'
        }`}
      >
        <div className="absolute inset-2 rounded-full border border-white/[0.04] pointer-events-none" />
        <div className="absolute inset-6 rounded-full border border-white/[0.03] pointer-events-none" />

        {/* Directional Alignment Ticks */}
        <div className="absolute top-1.5 w-1.5 h-0.5 bg-zinc-600 rounded-full pointer-events-none" />
        <div className="absolute bottom-1.5 w-1.5 h-0.5 bg-zinc-600 rounded-full pointer-events-none" />
        <div className="absolute left-1.5 w-0.5 h-1.5 bg-zinc-600 rounded-full pointer-events-none" />
        <div className="absolute right-1.5 w-0.5 h-1.5 bg-zinc-600 rounded-full pointer-events-none" />

        {/* Subtle Axis Crosshairs */}
        <div className="absolute w-full h-[1px] bg-white/[0.04] pointer-events-none" />
        <div className="absolute h-full w-[1px] bg-white/[0.04] pointer-events-none" />

        {/* Deflection Guide Line */}
        <svg className={`absolute inset-0 w-full h-full pointer-events-none overflow-visible z-0 ${isPressed ? 'opacity-60' : 'opacity-0'}`}>
          <line
            ref={lineRef}
            x1={size / 2}
            y1={size / 2}
            x2={size / 2}
            y2={size / 2}
            stroke="#38BDF8"
            strokeWidth="2"
          />
        </svg>

        {/* Thumbstick Angle Readout */}
        <div
          ref={hudRef}
          className={`hidden ${isPressed ? '' : ''}`}
        />

        {/* Thumbstick Cap */}
        <div
          ref={knobRef}
          style={{
            width: `${knobRadius * 2}px`,
            height: `${knobRadius * 2}px`,
            transform: 'translate3d(0px, 0px, 0)',
            willChange: 'transform',
          }}
          className={`absolute rounded-full flex flex-col items-center justify-center font-semibold pointer-events-none stick-cap z-10 ${
            isPressed
              ? 'border border-sky-400 scale-105'
              : 'border border-white/15'
          }`}
        >
          <div
            className={`w-3 h-3 rounded-full transition-colors ${
              isPressed ? 'bg-sky-400' : 'bg-zinc-600'
            }`}
          />
          <span className="text-[9px] font-mono text-zinc-300 mt-0.5">
            {label}
          </span>
        </div>
      </div>

      {/* Stick Click Pill (L3 / R3) */}
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onClick={handleStickClick}
        className={`absolute -top-1.5 right-0 z-30 px-2 py-0.5 rounded-full text-[9px] font-semibold transition-all border ${
          isStickClicked
            ? 'bg-sky-400 text-slate-950 border-sky-300'
            : 'bg-[#191D26] text-zinc-300 border-white/10 hover:border-white/25 active:scale-95'
        }`}
      >
        {clickLabel}{isStickClicked ? ' On' : ''}
      </button>
    </div>
  );
};
