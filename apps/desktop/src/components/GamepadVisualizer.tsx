import React, { useState } from 'react';
import {
  ControllerState,
  MotionTelemetryState,
  INITIAL_MOTION_TELEMETRY_STATE,
} from '@universal-gamepad/shared-protocol';
import { LayoutGrid, Eye, Compass } from 'lucide-react';
import { KumikoCardFrame, SakuraIcon } from './SumiMotifs';

interface GamepadVisualizerProps {
  state: ControllerState;
  motion?: MotionTelemetryState;
}

export const GamepadVisualizer: React.FC<GamepadVisualizerProps> = ({
  state,
  motion = INITIAL_MOTION_TELEMETRY_STATE,
}) => {
  const { buttons, axes, triggers } = state;
  const [viewMode, setViewMode] = useState<'visual' | 'tester' | 'motion'>('visual');

  const motionModeLabel =
    motion.mode === 'steering'
      ? 'Tilt Steer'
      : motion.mode === 'aim'
      ? 'Gyro Aim'
      : 'Air Mouse';

  const w3cAxes = [
    { label: 'Axis 0 (LS X)', val: axes.leftX },
    { label: 'Axis 1 (LS Y)', val: -axes.leftY },
    { label: 'Axis 2 (RS X)', val: axes.rightX },
    { label: 'Axis 3 (RS Y)', val: -axes.rightY },
  ];

  const w3cButtons = [
    { num: 'B0', name: 'A', val: buttons.a ? 1 : 0 },
    { num: 'B1', name: 'B', val: buttons.b ? 1 : 0 },
    { num: 'B2', name: 'X', val: buttons.x ? 1 : 0 },
    { num: 'B3', name: 'Y', val: buttons.y ? 1 : 0 },
    { num: 'B4', name: 'L1', val: buttons.l1 ? 1 : 0 },
    { num: 'B5', name: 'R1', val: buttons.r1 ? 1 : 0 },
    { num: 'B6', name: 'L2 (Trigger)', val: triggers.l2 },
    { num: 'B7', name: 'R2 (Trigger)', val: triggers.r2 },
    { num: 'B8', name: 'Select', val: buttons.select ? 1 : 0 },
    { num: 'B9', name: 'Start', val: buttons.start ? 1 : 0 },
    { num: 'B10', name: 'L3 (Stick)', val: buttons.l3 ? 1 : 0 },
    { num: 'B11', name: 'R3 (Stick)', val: buttons.r3 ? 1 : 0 },
    { num: 'B12', name: 'D-Pad Up', val: buttons.dpadUp ? 1 : 0 },
    { num: 'B13', name: 'D-Pad Down', val: buttons.dpadDown ? 1 : 0 },
    { num: 'B14', name: 'D-Pad Left', val: buttons.dpadLeft ? 1 : 0 },
    { num: 'B15', name: 'D-Pad Right', val: buttons.dpadRight ? 1 : 0 },
    { num: 'B16', name: 'Home ❖', val: buttons.home ? 1 : 0 },
  ];

  return (
    <KumikoCardFrame className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <h2 className="font-semibold text-sm text-[#E6E2DC]">Live Input Monitor</h2>
          <span className="text-[11px] font-mono text-[#8E949C] sumi-recessed px-2 py-0.5 rounded-md">
            Real-time
          </span>
        </div>

        <div className="flex items-center sumi-recessed rounded-lg p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('visual')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              viewMode === 'visual'
                ? 'bg-[rgba(154,168,182,0.18)] text-[#E6E2DC] border border-[#9AA8B6]/45'
                : 'text-[#8E949C] hover:text-[#E6E2DC] border border-transparent'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Controller</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('tester')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              viewMode === 'tester'
                ? 'bg-[rgba(154,168,182,0.18)] text-[#E6E2DC] border border-[#9AA8B6]/45'
                : 'text-[#8E949C] hover:text-[#E6E2DC] border border-transparent'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Values</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('motion')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              viewMode === 'motion'
                ? 'bg-[rgba(212,165,165,0.2)] text-[#E6E2DC] border border-[#D4A5A5]/50'
                : 'text-[#8E949C] hover:text-[#E6E2DC] border border-transparent'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-[#D4A5A5]" />
            <span>Motion</span>
            {motion.enabled && <span className="w-1.5 h-1.5 rounded-full bg-[#D4A5A5]" />}
          </button>
        </div>
      </div>

      {viewMode === 'visual' && (
        <div className="relative w-full p-5 rounded-2xl sumi-recessed flex flex-col gap-5">
          {/* Shoulder & Trigger Row */}
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <div
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold tabular-lining transition-colors ${
                  triggers.l2 > 0.05
                    ? 'bg-[rgba(212,165,165,0.22)] text-[#E6E2DC] border-[#D4A5A5]'
                    : 'bg-[#1A1D21]/90 text-[#8E949C] border-[#3A3F45]'
                }`}
              >
                L2: {Math.round(triggers.l2 * 100)}%
              </div>
              <div
                className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  buttons.l1
                    ? 'bg-[rgba(212,165,165,0.22)] text-[#E6E2DC] border-[#D4A5A5]'
                    : 'bg-[#1A1D21]/90 text-[#8E949C] border-[#3A3F45]'
                }`}
              >
                L1
              </div>
            </div>

            {buttons.turbo && (
              <span className="px-2.5 py-0.5 rounded bg-[rgba(212,180,131,0.16)] text-[#D4B483] border border-[#D4B483]/40 text-[10px] font-semibold">
                TURBO ON
              </span>
            )}

            <div className="flex items-center gap-2">
              <div
                className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  buttons.r1
                    ? 'bg-[rgba(212,165,165,0.22)] text-[#E6E2DC] border-[#D4A5A5]'
                    : 'bg-[#1A1D21]/90 text-[#8E949C] border-[#3A3F45]'
                }`}
              >
                R1
              </div>
              <div
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold tabular-lining transition-colors ${
                  triggers.r2 > 0.05
                    ? 'bg-[rgba(212,165,165,0.22)] text-[#E6E2DC] border-[#D4A5A5]'
                    : 'bg-[#1A1D21]/90 text-[#8E949C] border-[#3A3F45]'
                }`}
              >
                R2: {Math.round(triggers.r2 * 100)}%
              </div>
            </div>
          </div>

          {/* Main Schematic Row: [D-Pad + LS] -- [SELECT ❖ START] -- [RS + ABXY] */}
          <div className="flex items-center justify-between gap-2 px-1">
            {/* Left Wing */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                <div
                  className={`absolute top-0 w-6 h-6 rounded-t-md flex items-center justify-center text-[11px] font-bold border transition-colors ${
                    buttons.dpadUp
                      ? 'bg-[rgba(212,165,165,0.24)] text-[#E6E2DC] border-[#D4A5A5]'
                      : 'bg-[#1A1D21] text-[#8E949C] border-[#3A3F45]'
                  }`}
                >
                  ▲
                </div>
                <div
                  className={`absolute bottom-0 w-6 h-6 rounded-b-md flex items-center justify-center text-[11px] font-bold border transition-colors ${
                    buttons.dpadDown
                      ? 'bg-[rgba(212,165,165,0.24)] text-[#E6E2DC] border-[#D4A5A5]'
                      : 'bg-[#1A1D21] text-[#8E949C] border-[#3A3F45]'
                  }`}
                >
                  ▼
                </div>
                <div
                  className={`absolute left-0 w-6 h-6 rounded-l-md flex items-center justify-center text-[11px] font-bold border transition-colors ${
                    buttons.dpadLeft
                      ? 'bg-[rgba(212,165,165,0.24)] text-[#E6E2DC] border-[#D4A5A5]'
                      : 'bg-[#1A1D21] text-[#8E949C] border-[#3A3F45]'
                  }`}
                >
                  ◀
                </div>
                <div
                  className={`absolute right-0 w-6 h-6 rounded-r-md flex items-center justify-center text-[11px] font-bold border transition-colors ${
                    buttons.dpadRight
                      ? 'bg-[rgba(212,165,165,0.24)] text-[#E6E2DC] border-[#D4A5A5]'
                      : 'bg-[#1A1D21] text-[#8E949C] border-[#3A3F45]'
                  }`}
                >
                  ▶
                </div>
                <div className="w-5 h-5 rounded-full bg-[#1A1D21] border border-[#3A3F45]" />
              </div>

              <div className="relative flex flex-col items-center shrink-0">
                {(buttons.l3 || Math.hypot(axes.leftX, axes.leftY) > 0.08) && (
                  <span className="absolute -top-4 right-0 font-serif italic text-[11px] text-[#D4A5A5] select-none pointer-events-none">
                    {buttons.l3 ? 'click!' : 'tilt'}
                  </span>
                )}
                <div className="relative w-16 h-16 rounded-full bg-[#1A1D21] border border-[#3A3F45] flex items-center justify-center">
                  <div className="absolute w-10 h-10 rounded-full border border-[#3A3F45]/70 pointer-events-none" />
                  {/* Subtle katana blade diagonal slash across radar */}
                  <svg viewBox="0 0 64 64" className="absolute inset-0 w-full h-full pointer-events-none opacity-35">
                    <line x1="10" y1="54" x2="54" y2="10" stroke="#9AA8B6" strokeWidth="1" />
                    <line x1="32" y1="4" x2="32" y2="60" stroke="#3A3F45" strokeWidth="0.75" />
                    <line x1="4" y1="32" x2="60" y2="32" stroke="#3A3F45" strokeWidth="0.75" />
                  </svg>
                  <div
                    style={{
                      transform: `translate(${axes.leftX * 18}px, ${-axes.leftY * 18}px)`,
                    }}
                    className={`relative z-10 w-7 h-7 rounded-full border flex items-center justify-center text-[10px] font-semibold transition-transform ${
                      buttons.l3
                        ? 'bg-[rgba(212,165,165,0.28)] text-[#E6E2DC] border-[#D4A5A5]'
                        : Math.hypot(axes.leftX, axes.leftY) > 0.05
                        ? 'bg-[rgba(154,168,182,0.28)] text-[#E6E2DC] border-[#9AA8B6]'
                        : 'bg-[#252A30] text-[#E6E2DC] border-[#3A3F45]'
                    }`}
                  >
                    LS
                  </div>
                </div>
                <span className="text-[10px] font-mono tabular-lining text-[#8E949C] mt-1">
                  {axes.leftX.toFixed(2)}, {axes.leftY.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Center Cluster (Compact, zero overlap with LS or RS) */}
            <div className="flex items-center gap-1.5 shrink-0 px-1">
              <span
                className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border transition-colors ${
                  buttons.select
                    ? 'bg-[rgba(212,165,165,0.22)] text-[#E6E2DC] border-[#D4A5A5]'
                    : 'bg-[#1A1D21]/90 text-[#8E949C] border-[#3A3F45]'
                }`}
              >
                SELECT
              </span>
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold border transition-colors ${
                  buttons.home
                    ? 'bg-[rgba(212,165,165,0.24)] text-[#D4A5A5] border-[#D4A5A5]'
                    : 'bg-[#1A1D21]/90 text-[#8E949C] border-[#3A3F45]'
                }`}
              >
                ❖
              </span>
              <span
                className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border transition-colors ${
                  buttons.start
                    ? 'bg-[rgba(212,165,165,0.22)] text-[#E6E2DC] border-[#D4A5A5]'
                    : 'bg-[#1A1D21]/90 text-[#8E949C] border-[#3A3F45]'
                }`}
              >
                START
              </span>
            </div>

            {/* Right Wing */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="relative flex flex-col items-center shrink-0">
                {(buttons.r3 || Math.hypot(axes.rightX, axes.rightY) > 0.08) && (
                  <span className="absolute -top-4 left-0 font-serif italic text-[11px] text-[#D4A5A5] select-none pointer-events-none">
                    {buttons.r3 ? 'click!' : 'tap!'}
                  </span>
                )}
                <div className="relative w-16 h-16 rounded-full bg-[#1A1D21] border border-[#3A3F45] flex items-center justify-center">
                  <div className="absolute w-10 h-10 rounded-full border border-[#3A3F45]/70 pointer-events-none" />
                  {/* Subtle opposite diagonal katana slash */}
                  <svg viewBox="0 0 64 64" className="absolute inset-0 w-full h-full pointer-events-none opacity-35">
                    <line x1="10" y1="10" x2="54" y2="54" stroke="#9AA8B6" strokeWidth="1" />
                    <line x1="32" y1="4" x2="32" y2="60" stroke="#3A3F45" strokeWidth="0.75" />
                    <line x1="4" y1="32" x2="60" y2="32" stroke="#3A3F45" strokeWidth="0.75" />
                  </svg>
                  <div
                    style={{
                      transform: `translate(${axes.rightX * 18}px, ${-axes.rightY * 18}px)`,
                    }}
                    className={`relative z-10 w-7 h-7 rounded-full border flex items-center justify-center text-[10px] font-semibold transition-transform ${
                      buttons.r3
                        ? 'bg-[rgba(212,165,165,0.28)] text-[#E6E2DC] border-[#D4A5A5]'
                        : Math.hypot(axes.rightX, axes.rightY) > 0.05
                        ? 'bg-[rgba(154,168,182,0.28)] text-[#E6E2DC] border-[#9AA8B6]'
                        : 'bg-[#252A30] text-[#E6E2DC] border-[#3A3F45]'
                    }`}
                  >
                    RS
                  </div>
                </div>
                <span className="text-[10px] font-mono tabular-lining text-[#8E949C] mt-1">
                  {axes.rightX.toFixed(2)}, {axes.rightY.toFixed(2)}
                </span>
              </div>

              <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                <div
                  className={`absolute top-0 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold border transition-all ${
                    buttons.y
                      ? 'bg-[rgba(212,165,165,0.28)] text-[#E6E2DC] border-[#D4A5A5] shadow-[0_0_14px_rgba(212,165,165,0.45)] scale-105'
                      : 'bg-[#1A1D21] text-[#D4B483] border-[#3A3F45]'
                  }`}
                >
                  Y
                  {buttons.y && <SakuraIcon className="w-2.5 h-2.5 text-[#D4A5A5] -top-1.5 -right-1.5 absolute" />}
                </div>
                <div
                  className={`absolute bottom-0 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold border transition-all ${
                    buttons.a
                      ? 'bg-[rgba(212,165,165,0.28)] text-[#E6E2DC] border-[#D4A5A5] shadow-[0_0_14px_rgba(212,165,165,0.45)] scale-105'
                      : 'bg-[#1A1D21] text-[#8DB596] border-[#3A3F45]'
                  }`}
                >
                  A
                  {buttons.a && <SakuraIcon className="w-2.5 h-2.5 text-[#D4A5A5] -top-1.5 -right-1.5 absolute" />}
                </div>
                <div
                  className={`absolute left-0 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold border transition-all ${
                    buttons.x
                      ? 'bg-[rgba(212,165,165,0.28)] text-[#E6E2DC] border-[#D4A5A5] shadow-[0_0_14px_rgba(212,165,165,0.45)] scale-105'
                      : 'bg-[#1A1D21] text-[#9AA8B6] border-[#3A3F45]'
                  }`}
                >
                  X
                  {buttons.x && <SakuraIcon className="w-2.5 h-2.5 text-[#D4A5A5] -top-1.5 -right-1.5 absolute" />}
                </div>
                <div
                  className={`absolute right-0 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold border transition-all ${
                    buttons.b
                      ? 'bg-[rgba(212,165,165,0.28)] text-[#E6E2DC] border-[#D4A5A5] shadow-[0_0_14px_rgba(212,165,165,0.45)] scale-105'
                      : 'bg-[#1A1D21] text-[#D4A5A5] border-[#3A3F45]'
                  }`}
                >
                  B
                  {buttons.b && <SakuraIcon className="w-2.5 h-2.5 text-[#D4A5A5] -top-1.5 -right-1.5 absolute" />}
                </div>
              </div>
            </div>
          </div>

          {/* Inline Motion Strip (click to open dedicated Motion Gyro Monitor) */}
          <button
            type="button"
            onClick={() => setViewMode('motion')}
            className="w-full px-3 py-2 rounded-xl bg-[#1A1D21]/80 border border-[#3A3F45] hover:border-[#9AA8B6]/50 flex items-center justify-between text-xs transition-colors"
          >
            <span className="flex items-center gap-2 text-[#8E949C]">
              <Compass className={`w-3.5 h-3.5 ${motion.enabled ? 'text-[#D4A5A5]' : 'text-[#9AA8B6]'}`} />
              <span className="text-[#E6E2DC] font-medium">Motion</span>
              <span>·</span>
              <span>{motion.enabled ? motionModeLabel : 'Standby'}</span>
            </span>
            <span className="font-mono tabular-lining text-[11px] text-[#9AA8B6]">
              {motion.enabled
                ? `Roll ${motion.rollDeg > 0 ? '+' : ''}${motion.rollDeg}° · Pitch ${motion.pitchDeg > 0 ? '+' : ''}${motion.pitchDeg}°`
                : 'Open Motion Monitor →'}
            </span>
          </button>
        </div>
      )}

      {viewMode === 'tester' && (
        <div className="p-5 rounded-2xl sumi-recessed text-xs font-mono space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#3A3F45]">
            <div className="text-[#E6E2DC]">Xbox 360 Standard Mapping</div>
            <div className="text-[#D4A5A5] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4A5A5]" />
              <span>Live</span>
            </div>
          </div>

          <div>
            <div className="text-[#8E949C] font-semibold mb-2">Axes</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {w3cAxes.map((a, i) => (
                <div key={i} className="flex items-center justify-between bg-[#1A1D21] px-3 py-1.5 rounded border border-[#3A3F45]">
                  <span className="text-[#E6E2DC]">{a.label}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 bg-[#121417] rounded-full overflow-hidden relative border border-[#3A3F45]">
                      <div
                        style={{
                          left: `${((a.val + 1) / 2) * 100}%`,
                          transform: 'translateX(-50%)',
                        }}
                        className="absolute top-0 bottom-0 w-2 bg-[#9AA8B6]"
                      />
                    </div>
                    <span className="text-[#E6E2DC] tabular-lining w-14 text-right">
                      {a.val >= 0 ? '+' : ''}{a.val.toFixed(3)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[#8E949C] font-semibold mb-2">Buttons</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {w3cButtons.map((b, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded border transition-colors ${
                    b.val > 0.05
                      ? 'bg-[rgba(212,165,165,0.22)] text-[#E6E2DC] border-[#D4A5A5] font-semibold'
                      : 'bg-[#1A1D21] text-[#8E949C] border-[#3A3F45]'
                  }`}
                >
                  <span>{b.num}: {b.name}</span>
                  <span className="text-[11px] tabular-lining">{b.val.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {viewMode === 'motion' && (
        <div className="p-5 rounded-2xl sumi-recessed space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#3A3F45] text-xs">
            <div className="flex items-center gap-2 text-[#E6E2DC] font-medium">
              <Compass className="w-4 h-4 text-[#D4A5A5]" />
              <span>Motion &amp; Gyroscope Telemetry</span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${
                  motion.enabled && motion.sensorReceiving
                    ? 'bg-[rgba(212,165,165,0.16)] border-[#D4A5A5]/50 text-[#E6E2DC]'
                    : motion.enabled
                    ? 'bg-[rgba(212,180,131,0.14)] border-[#D4B483]/45 text-[#D4B483]'
                    : 'bg-[#1A1D21] border-[#3A3F45] text-[#8E949C]'
                }`}
              >
                {motion.enabled
                  ? motion.sensorReceiving
                    ? `${motionModeLabel} • Receiving`
                    : `${motionModeLabel} • Waiting for sensor`
                  : 'Off on phone'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            {/* Horizon Tilt Dial */}
            <div className="sm:col-span-5 flex flex-col items-center justify-center py-2">
              <div className="relative w-32 h-32 rounded-full bg-[#1A1D21] border border-[#3A3F45] flex items-center justify-center overflow-hidden">
                <div className="absolute w-20 h-20 rounded-full border border-[#3A3F45]/70 pointer-events-none" />
                <div className="absolute inset-x-3 h-[1px] bg-[#3A3F45]/60 pointer-events-none" />
                <div className="absolute inset-y-3 w-[1px] bg-[#3A3F45]/60 pointer-events-none" />
                {/* Rotating Horizon Line */}
                <div
                  style={{
                    transform: `translateY(${Math.max(-36, Math.min(36, motion.pitchDeg * 0.7))}px) rotate(${motion.rollDeg}deg)`,
                  }}
                  className="w-24 h-0.5 bg-[#D4A5A5] transition-transform duration-75 relative"
                >
                  <span className="w-2 h-2 rounded-full bg-[#E6E2DC] border border-[#D4A5A5] absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
              </div>
              <span className="text-[11px] font-mono text-[#8E949C] mt-2">
                Horizon ({motion.enabled ? motionModeLabel : 'Inactive'})
              </span>
            </div>

            {/* Live Angles & Steer Output */}
            <div className="sm:col-span-7 space-y-2.5 text-xs font-mono">
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-xl bg-[#1A1D21] border border-[#3A3F45]">
                  <div className="text-[10px] text-[#8E949C] font-sans">Roll</div>
                  <div className="text-base font-semibold text-[#E6E2DC] tabular-lining mt-0.5">
                    {motion.rollDeg > 0 ? `+${motion.rollDeg}` : motion.rollDeg}°
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#1A1D21] border border-[#3A3F45]">
                  <div className="text-[10px] text-[#8E949C] font-sans">Pitch</div>
                  <div className="text-base font-semibold text-[#E6E2DC] tabular-lining mt-0.5">
                    {motion.pitchDeg > 0 ? `+${motion.pitchDeg}` : motion.pitchDeg}°
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#1A1D21] border border-[#3A3F45]">
                  <div className="text-[10px] text-[#8E949C] font-sans">Yaw</div>
                  <div className="text-base font-semibold text-[#E6E2DC] tabular-lining mt-0.5">
                    {motion.yawDeg > 0 ? `+${motion.yawDeg}` : motion.yawDeg}°
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#1A1D21] border border-[#3A3F45] space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#8E949C] font-sans">
                    {motion.mode === 'mouse' ? 'Air Mouse Gyro' : 'Motion Axis Output'}
                  </span>
                  <span className="text-[#E6E2DC] tabular-lining">
                    {motion.mode === 'mouse'
                      ? motion.sensorReceiving
                        ? 'Streaming cursor deltas'
                        : 'Standby'
                      : `${motion.steerValue >= 0 ? '+' : ''}${motion.steerValue.toFixed(3)}`}
                  </span>
                </div>
                <div className="w-full h-2 bg-[#121417] rounded-full overflow-hidden relative border border-[#3A3F45]">
                  <div
                    style={{
                      left: `${((motion.steerValue + 1) / 2) * 100}%`,
                      transform: 'translateX(-50%)',
                    }}
                    className="absolute top-0 bottom-0 w-3 bg-[#D4A5A5] transition-all duration-75"
                  />
                </div>
              </div>

              <p className="text-[11px] font-sans text-[#8E949C]">
                On iPhone/Android, open via <span className="font-mono text-[#E6E2DC]">Motion HTTPS (port 8443)</span> and tap Motion on the phone controller.
              </p>
            </div>
          </div>
        </div>
      )}
    </KumikoCardFrame>
  );
};
