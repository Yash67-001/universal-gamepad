import React, { useRef, useState, useCallback, useEffect } from 'react';
import { triggerHaptic } from '../utils/haptics';
import { MousePointer, ChevronUp, ChevronDown, X } from 'lucide-react';

interface TouchpadProps {
  onMouseMove: (dx: number, dy: number) => void;
  onMouseClick: (button: 'left' | 'right', down: boolean) => void;
  onMouseScroll?: (deltaY: number) => void;
  onClose?: () => void;
  isIOS?: boolean;
  width?: number | string;
  height?: number | string;
}

export const Touchpad: React.FC<TouchpadProps> = ({
  onMouseMove,
  onMouseClick,
  onMouseScroll,
  onClose,
  isIOS = false,
  width = '100%',
  height = '100%',
}) => {
  const padRef = useRef<HTMLDivElement>(null);
  const pointerPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerStartTime = useRef<number>(0);
  const totalTravel = useRef<number>(0);
  const lastHapticDist = useRef<number>(0);
  const activePointerId = useRef<number | null>(null);
  const activePadTouches = useRef<Set<number>>(new Set());
  const maxFingerCount = useRef<number>(0);

  const leftTouchId = useRef<number | null>(null);
  const leftPointerId = useRef<number | null>(null);
  const rightTouchId = useRef<number | null>(null);
  const rightPointerId = useRef<number | null>(null);

  const [isHovered, setIsHovered] = useState(false);
  const [leftClickDown, setLeftClickDown] = useState(false);
  const [rightClickDown, setRightClickDown] = useState(false);
  const [telemetry, setTelemetry] = useState<string>('Ready');

  // Reticle feedback DOM ref for 120Hz smooth zero-react-render tracking
  const reticleRef = useRef<HTMLDivElement>(null);

  const onStartInteraction = (clientX: number, clientY: number, pointerId?: number) => {
    if (pointerId !== undefined) {
      activePointerId.current = pointerId;
    }
    pointerPos.current = { x: clientX, y: clientY };
    pointerStartTime.current = Date.now();
    totalTravel.current = 0;
    lastHapticDist.current = 0;
    setIsHovered(true);

    if (reticleRef.current && padRef.current) {
      const rect = padRef.current.getBoundingClientRect();
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      reticleRef.current.style.transform = `translate3d(${localX}px, ${localY}px, 0)`;
      reticleRef.current.style.opacity = '1';
    }
  };

  const onMoveInteraction = (clientX: number, clientY: number, pointerId?: number) => {
    if (pointerId !== undefined && activePointerId.current !== pointerId) {
      return;
    }

    const rawDx = clientX - pointerPos.current.x;
    const rawDy = clientY - pointerPos.current.y;
    pointerPos.current = { x: clientX, y: clientY };

    const dist = Math.hypot(rawDx, rawDy);
    totalTravel.current += dist;

    // Subtle tactile selection tick every ~45px of glide across trackpad
    if (totalTravel.current - lastHapticDist.current >= 45) {
      lastHapticDist.current = totalTravel.current;
      triggerHaptic('selection', 0.6, isIOS);
    }

    // Ballistic acceleration curve for desktop mouse control
    const accel = Math.min(4.8, 2.4 + dist * 0.12);
    const scaledDx = rawDx * accel;
    const scaledDy = rawDy * accel;

    // Check if touch is on right 15% edge for vertical scrolling
    if (padRef.current && onMouseScroll) {
      const rect = padRef.current.getBoundingClientRect();
      const relativeX = (clientX - rect.left) / rect.width;
      if (relativeX > 0.85) {
        onMouseScroll(-rawDy * 3.5);
        setTelemetry(`Scroll ${(-rawDy).toFixed(0)}px`);
        return;
      }
    }

    onMouseMove(scaledDx, scaledDy);
    setTelemetry(
      `${scaledDx > 0 ? '+' : ''}${scaledDx.toFixed(0)}, ${scaledDy > 0 ? '+' : ''}${scaledDy.toFixed(0)}`
    );

    if (reticleRef.current && padRef.current) {
      const rect = padRef.current.getBoundingClientRect();
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      reticleRef.current.style.transform = `translate3d(${localX}px, ${localY}px, 0)`;
    }
  };

  const onEndInteraction = (fingerCount: number) => {
    activePointerId.current = null;
    setIsHovered(false);

    if (reticleRef.current) {
      reticleRef.current.style.opacity = '0';
    }

    // Tap-to-Click detection: 1-finger tap = Left Click, 2-finger tap = Right Click
    const duration = Date.now() - pointerStartTime.current;
    const travelThreshold = fingerCount >= 2 ? 24 : 18;
    if (duration < 340 && totalTravel.current < travelThreshold) {
      if (fingerCount >= 2) {
        triggerHaptic('heavy', 1.0, isIOS);
        onMouseClick('right', true);
        setTimeout(() => onMouseClick('right', false), 45);
        setTelemetry('Right Click');
      } else {
        triggerHaptic('heavy', 1.0, isIOS);
        onMouseClick('left', true);
        setTimeout(() => onMouseClick('left', false), 45);
        setTelemetry('Left Click');
      }
    } else {
      setTelemetry('Ready');
    }
  };

  // Mouse/Pen Pointer Event Handlers (ignore touch to avoid double-firing with Touch Events)
  const handlePadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    onStartInteraction(e.clientX, e.clientY, e.pointerId);
  };

  const handlePadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    onMoveInteraction(e.clientX, e.clientY, e.pointerId);
  };

  const handlePadPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (activePointerId.current === e.pointerId) {
      onEndInteraction(1);
    }
  };

  // Direct Touch Event Handlers on Pad Surface
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const wasEmpty = activePadTouches.current.size === 0;
    for (let i = 0; i < e.changedTouches.length; i++) {
      activePadTouches.current.add(e.changedTouches[i].identifier);
    }
    maxFingerCount.current = Math.max(maxFingerCount.current, activePadTouches.current.size);

    if (wasEmpty && e.changedTouches.length > 0) {
      const t = e.changedTouches[0];
      onStartInteraction(t.clientX, t.clientY);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (activePadTouches.current.size === 0) return;
    maxFingerCount.current = Math.max(maxFingerCount.current, activePadTouches.current.size);
    // Track primary finger for smooth cursor motion when 1 finger is gliding
    if (activePadTouches.current.size === 1 && e.touches.length > 0) {
      const t = e.touches[0];
      onMoveInteraction(t.clientX, t.clientY);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      activePadTouches.current.delete(e.changedTouches[i].identifier);
    }
    if (activePadTouches.current.size === 0) {
      const count = Math.max(1, maxFingerCount.current);
      maxFingerCount.current = 0;
      onEndInteraction(count);
    }
  };

  const handleTouchCancel = () => {
    activePadTouches.current.clear();
    maxFingerCount.current = 0;
    activePointerId.current = null;
    setIsHovered(false);
    if (reticleRef.current) reticleRef.current.style.opacity = '0';
  };

  // Dedicated Bottom Button Handlers (Isolated per touchId / pointerType to prevent double clicks)
  const triggerLeftDown = useCallback(() => {
    setLeftClickDown(true);
    triggerHaptic('heavy', 1.0, isIOS);
    onMouseClick('left', true);
  }, [isIOS, onMouseClick]);

  const triggerLeftUp = useCallback(() => {
    setLeftClickDown((prev) => {
      if (!prev) return prev;
      onMouseClick('left', false);
      return false;
    });
  }, [onMouseClick]);

  const triggerRightDown = useCallback(() => {
    setRightClickDown(true);
    triggerHaptic('heavy', 1.0, isIOS);
    onMouseClick('right', true);
  }, [isIOS, onMouseClick]);

  const triggerRightUp = useCallback(() => {
    setRightClickDown((prev) => {
      if (!prev) return prev;
      onMouseClick('right', false);
      return false;
    });
  }, [onMouseClick]);

  // Safety flush on blur
  useEffect(() => {
    const handleReset = () => {
      activePointerId.current = null;
      activePadTouches.current.clear();
      maxFingerCount.current = 0;
      leftTouchId.current = null;
      leftPointerId.current = null;
      rightTouchId.current = null;
      rightPointerId.current = null;
      setIsHovered(false);
      triggerLeftUp();
      triggerRightUp();
    };
    window.addEventListener('blur', handleReset);
    return () => window.removeEventListener('blur', handleReset);
  }, [triggerLeftUp, triggerRightUp]);

  return (
    <div
      style={{ width, height }}
      className="flex flex-col rounded-2xl border border-white/10 bg-[#14171F] overflow-hidden select-none touch-none relative"
    >
      {/* Top Trackpad Header Strip */}
      <div className="w-full flex items-center justify-between px-3 py-1.5 bg-[#10131A] border-b border-white/10 text-[10px]">
        <div className="flex items-center gap-1.5 text-zinc-200">
          <MousePointer className="w-3 h-3 text-sky-400" />
          <span className="font-semibold">Trackpad</span>
          <span className="text-zinc-600">·</span>
          <span className="text-zinc-400 font-mono text-[10px]">{telemetry}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[9px] text-zinc-500 hidden sm:inline">Tap = Click · 2-Finger = Right</span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-0.5 rounded text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Close Trackpad"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Touch Sensing Surface */}
      <div
        ref={padRef}
        onPointerDown={handlePadPointerDown}
        onPointerMove={handlePadPointerMove}
        onPointerUp={handlePadPointerUp}
        onPointerCancel={handlePadPointerUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        className={`flex-1 relative touch-none cursor-crosshair overflow-hidden transition-colors ${
          isHovered ? 'bg-sky-500/5' : 'bg-[#0E1117]'
        }`}
      >
        {/* Subtle touch indicator dot */}
        <div
          ref={reticleRef}
          style={{ transform: 'translate3d(0px, 0px, 0)', opacity: 0 }}
          className="absolute -top-3 -left-3 w-6 h-6 rounded-full border border-sky-400/70 bg-sky-400/15 pointer-events-none transition-opacity duration-150 z-20 flex items-center justify-center"
        >
          <div className="w-1.5 h-1.5 rounded-full bg-white" />
        </div>

        {/* Right Edge Scroll Strip */}
        <div className="absolute right-0 top-0 bottom-0 w-[14%] bg-white/[0.02] border-l border-white/5 pointer-events-none flex flex-col items-center justify-between py-2 text-[8px] text-zinc-500 font-medium">
          <ChevronUp className="w-3 h-3" />
          <span className="rotate-90 tracking-widest uppercase">Scroll</span>
          <ChevronDown className="w-3 h-3" />
        </div>
      </div>

      {/* Bottom Click Bar */}
      <div className="w-full flex items-stretch border-t border-white/10 bg-[#10131A]">
        <button
          type="button"
          onPointerDown={(e) => {
            if (e.pointerType === 'touch') return;
            e.stopPropagation();
            leftPointerId.current = e.pointerId;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {}
            triggerLeftDown();
          }}
          onPointerUp={(e) => {
            if (e.pointerType === 'touch') return;
            e.stopPropagation();
            if (leftPointerId.current === e.pointerId) {
              leftPointerId.current = null;
              triggerLeftUp();
            }
          }}
          onPointerCancel={() => {
            leftPointerId.current = null;
            triggerLeftUp();
          }}
          onTouchStart={(e) => {
            e.stopPropagation();
            if (leftTouchId.current !== null || e.changedTouches.length === 0) return;
            leftTouchId.current = e.changedTouches[0].identifier;
            triggerLeftDown();
          }}
          onTouchEnd={(e) => {
            e.stopPropagation();
            for (let i = 0; i < e.changedTouches.length; i++) {
              if (e.changedTouches[i].identifier === leftTouchId.current) {
                leftTouchId.current = null;
                triggerLeftUp();
                return;
              }
            }
          }}
          onTouchCancel={() => {
            leftTouchId.current = null;
            triggerLeftUp();
          }}
          className={`flex-1 py-2 flex items-center justify-center gap-1.5 text-[10px] font-semibold border-r border-white/10 select-none touch-none transition-colors ${
            leftClickDown
              ? 'bg-sky-400 text-slate-950'
              : 'bg-[#161922] text-zinc-200 hover:bg-[#1E2330]'
          }`}
        >
          <span>Left Click</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            if (e.pointerType === 'touch') return;
            e.stopPropagation();
            rightPointerId.current = e.pointerId;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {}
            triggerRightDown();
          }}
          onPointerUp={(e) => {
            if (e.pointerType === 'touch') return;
            e.stopPropagation();
            if (rightPointerId.current === e.pointerId) {
              rightPointerId.current = null;
              triggerRightUp();
            }
          }}
          onPointerCancel={() => {
            rightPointerId.current = null;
            triggerRightUp();
          }}
          onTouchStart={(e) => {
            e.stopPropagation();
            if (rightTouchId.current !== null || e.changedTouches.length === 0) return;
            rightTouchId.current = e.changedTouches[0].identifier;
            triggerRightDown();
          }}
          onTouchEnd={(e) => {
            e.stopPropagation();
            for (let i = 0; i < e.changedTouches.length; i++) {
              if (e.changedTouches[i].identifier === rightTouchId.current) {
                rightTouchId.current = null;
                triggerRightUp();
                return;
              }
            }
          }}
          onTouchCancel={() => {
            rightTouchId.current = null;
            triggerRightUp();
          }}
          className={`flex-1 py-2 flex items-center justify-center gap-1.5 text-[10px] font-semibold select-none touch-none transition-colors ${
            rightClickDown
              ? 'bg-sky-400 text-slate-950'
              : 'bg-[#161922] text-zinc-200 hover:bg-[#1E2330]'
          }`}
        >
          <span>Right Click</span>
        </button>
      </div>
    </div>
  );
};
