import React, { useState } from 'react';
import { ControllerState } from '@universal-gamepad/shared-protocol';
import { LayoutGrid, Eye } from 'lucide-react';
import { KumikoCardFrame, SakuraIcon } from './SumiMotifs';

interface GamepadVisualizerProps {
  state: ControllerState;
}

export const GamepadVisualizer: React.FC<GamepadVisualizerProps> = ({ state }) => {
  const { buttons, axes, triggers } = state;
  const [viewMode, setViewMode] = useState<'visual' | 'tester'>('visual');

  // Standard W3C mapping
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
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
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
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
              viewMode === 'tester'
                ? 'bg-[rgba(154,168,182,0.18)] text-[#E6E2DC] border border-[#9AA8B6]/45'
                : 'text-[#8E949C] hover:text-[#E6E2DC] border border-transparent'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Values</span>
          </button>
        </div>
      </div>

      {viewMode === 'visual' && (
        <div className="relative w-full p-5 rounded-2xl sumi-recessed flex flex-col gap-5">
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2.5">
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
                className={`px-4 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  buttons.l1
                    ? 'bg-[rgba(212,165,165,0.22)] text-[#E6E2DC] border-[#D4A5A5]'
                    : 'bg-[#1A1D21]/90 text-[#8E949C] border-[#3A3F45]'
                }`}
              >
                L1
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
                  buttons.select
                    ? 'bg-[rgba(212,165,165,0.22)] text-[#E6E2DC] border-[#D4A5A5]'
                    : 'bg-[#1A1D21]/90 text-[#8E949C] border-[#3A3F45]'
                }`}
              >
                SELECT
              </span>
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border transition-colors ${
                  buttons.home
                    ? 'bg-[rgba(212,165,165,0.24)] text-[#D4A5A5] border-[#D4A5A5]'
                    : 'bg-[#1A1D21]/90 text-[#8E949C] border-[#3A3F45]'
                }`}
              >
                ❖
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
                  buttons.start
                    ? 'bg-[rgba(212,165,165,0.22)] text-[#E6E2DC] border-[#D4A5A5]'
                    : 'bg-[#1A1D21]/90 text-[#8E949C] border-[#3A3F45]'
                }`}
              >
                START
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <div
                className={`px-4 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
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

          <div className="flex items-center justify-between gap-4 px-2">
            <div className="flex items-center gap-4">
              <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                <div
                  className={`absolute top-0 w-7 h-7 rounded-t-md flex items-center justify-center text-xs font-bold border transition-colors ${
                    buttons.dpadUp
                      ? 'bg-[rgba(212,165,165,0.24)] text-[#E6E2DC] border-[#D4A5A5]'
                      : 'bg-[#1A1D21] text-[#8E949C] border-[#3A3F45]'
                  }`}
                >
                  ▲
                </div>
                <div
                  className={`absolute bottom-0 w-7 h-7 rounded-b-md flex items-center justify-center text-xs font-bold border transition-colors ${
                    buttons.dpadDown
                      ? 'bg-[rgba(212,165,165,0.24)] text-[#E6E2DC] border-[#D4A5A5]'
                      : 'bg-[#1A1D21] text-[#8E949C] border-[#3A3F45]'
                  }`}
                >
                  ▼
                </div>
                <div
                  className={`absolute left-0 w-7 h-7 rounded-l-md flex items-center justify-center text-xs font-bold border transition-colors ${
                    buttons.dpadLeft
                      ? 'bg-[rgba(212,165,165,0.24)] text-[#E6E2DC] border-[#D4A5A5]'
                      : 'bg-[#1A1D21] text-[#8E949C] border-[#3A3F45]'
                  }`}
                >
                  ◀
                </div>
                <div
                  className={`absolute right-0 w-7 h-7 rounded-r-md flex items-center justify-center text-xs font-bold border transition-colors ${
                    buttons.dpadRight
                      ? 'bg-[rgba(212,165,165,0.24)] text-[#E6E2DC] border-[#D4A5A5]'
                      : 'bg-[#1A1D21] text-[#8E949C] border-[#3A3F45]'
                  }`}
                >
                  ▶
                </div>
                <div className="w-6 h-6 rounded-full bg-[#1A1D21] border border-[#3A3F45]" />
              </div>

              <div className="relative flex flex-col items-center shrink-0">
                {(buttons.l3 || Math.hypot(axes.leftX, axes.leftY) > 0.08) && (
                  <span className="absolute -top-4 font-serif italic text-[11px] text-[#D4A5A5] select-none pointer-events-none">
                    {buttons.l3 ? 'click!' : 'tap'}
                  </span>
                )}
                <div className="relative w-20 h-20 rounded-full bg-[#1A1D21] border border-[#3A3F45] flex items-center justify-center">
                  {/* Concentric radar & katana-hilt crosshairs */}
                  <div className="absolute w-12 h-12 rounded-full border border-[#3A3F45]/60 pointer-events-none" />
                  <div className="absolute w-full h-[1px] bg-[#9AA8B6]/20" />
                  <div className="absolute h-full w-[1px] bg-[#9AA8B6]/20" />
                  <div className="absolute w-2.5 h-2.5 rotate-45 border border-[#9AA8B6]/30 pointer-events-none" />
                  <div
                    style={{
                      transform: `translate(${axes.leftX * 24}px, ${-axes.leftY * 24}px)`,
                    }}
                    className={`w-8 h-8 rounded-full border flex items-center justify-center text-[10px] font-semibold transition-transform ${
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

            {buttons.turbo && (
              <span className="px-2.5 py-0.5 rounded bg-[rgba(212,180,131,0.16)] text-[#D4B483] border border-[#D4B483]/40 text-[10px] font-semibold shrink-0">
                TURBO ON
              </span>
            )}

            <div className="flex items-center gap-4">
              <div className="relative flex flex-col items-center shrink-0">
                {(buttons.r3 || Math.hypot(axes.rightX, axes.rightY) > 0.08) && (
                  <span className="absolute -top-4 font-serif italic text-[11px] text-[#D4A5A5] select-none pointer-events-none">
                    {buttons.r3 ? 'click!' : 'tap'}
                  </span>
                )}
                <div className="relative w-20 h-20 rounded-full bg-[#1A1D21] border border-[#3A3F45] flex items-center justify-center">
                  {/* Concentric radar & katana-hilt crosshairs */}
                  <div className="absolute w-12 h-12 rounded-full border border-[#3A3F45]/60 pointer-events-none" />
                  <div className="absolute w-full h-[1px] bg-[#9AA8B6]/20" />
                  <div className="absolute h-full w-[1px] bg-[#9AA8B6]/20" />
                  <div className="absolute w-2.5 h-2.5 rotate-45 border border-[#9AA8B6]/30 pointer-events-none" />
                  <div
                    style={{
                      transform: `translate(${axes.rightX * 24}px, ${-axes.rightY * 24}px)`,
                    }}
                    className={`w-8 h-8 rounded-full border flex items-center justify-center text-[10px] font-semibold transition-transform ${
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

              <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                <div
                  className={`absolute top-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border transition-all ${
                    buttons.y
                      ? 'bg-[rgba(212,165,165,0.28)] text-[#E6E2DC] border-[#D4A5A5] scale-105'
                      : 'bg-[#1A1D21] text-[#D4B483] border-[#3A3F45]'
                  }`}
                >
                  Y
                  {buttons.y && <SakuraIcon className="w-2.5 h-2.5 text-[#D4A5A5] absolute -top-1 -right-1" />}
                </div>
                <div
                  className={`absolute bottom-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border transition-all ${
                    buttons.a
                      ? 'bg-[rgba(212,165,165,0.28)] text-[#E6E2DC] border-[#D4A5A5] scale-105'
                      : 'bg-[#1A1D21] text-[#8DB596] border-[#3A3F45]'
                  }`}
                >
                  A
                  {buttons.a && <SakuraIcon className="w-2.5 h-2.5 text-[#D4A5A5] absolute -top-1 -right-1" />}
                </div>
                <div
                  className={`absolute left-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border transition-all ${
                    buttons.x
                      ? 'bg-[rgba(212,165,165,0.28)] text-[#E6E2DC] border-[#D4A5A5] scale-105'
                      : 'bg-[#1A1D21] text-[#9AA8B6] border-[#3A3F45]'
                  }`}
                >
                  X
                  {buttons.x && <SakuraIcon className="w-2.5 h-2.5 text-[#D4A5A5] absolute -top-1 -right-1" />}
                </div>
                <div
                  className={`absolute right-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border transition-all ${
                    buttons.b
                      ? 'bg-[rgba(212,165,165,0.28)] text-[#E6E2DC] border-[#D4A5A5] scale-105'
                      : 'bg-[#1A1D21] text-[#D4A5A5] border-[#3A3F45]'
                  }`}
                >
                  B
                  {buttons.b && <SakuraIcon className="w-2.5 h-2.5 text-[#D4A5A5] absolute -top-1 -right-1" />}
                </div>
              </div>
            </div>
          </div>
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
    </KumikoCardFrame>
  );
};
