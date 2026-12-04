import React, { useState } from 'react';
import { ControllerState } from '@universal-gamepad/shared-protocol';
import { LayoutGrid, Eye } from 'lucide-react';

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
    <div className="bg-[#14171F] border border-white/10 rounded-2xl p-6 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <h2 className="font-semibold text-sm text-zinc-100">Live Input Monitor</h2>
          <span className="text-[11px] font-mono text-zinc-400 bg-[#0E1117] px-2 py-0.5 rounded border border-white/10">
            Real-time
          </span>
        </div>

        <div className="flex items-center bg-[#0E1117] rounded-lg p-0.5 border border-white/10">
          <button
            type="button"
            onClick={() => setViewMode('visual')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors ${
              viewMode === 'visual'
                ? 'bg-sky-500 text-slate-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Controller</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('tester')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors ${
              viewMode === 'tester'
                ? 'bg-sky-500 text-slate-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Values</span>
          </button>
        </div>
      </div>

      {viewMode === 'visual' && (
        <div className="relative w-full max-w-xl mx-auto p-6 rounded-2xl bg-[#0E1117] border border-white/10 flex flex-col gap-6">
          <div className="flex items-center justify-between px-4">
            <div className="flex items-center gap-3">
              <div
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors ${
                  triggers.l2 > 0.05
                    ? 'bg-sky-400 text-slate-950 border-sky-300'
                    : 'bg-[#14171F] text-zinc-400 border-white/10'
                }`}
              >
                L2: {Math.round(triggers.l2 * 100)}%
              </div>
              <div
                className={`px-4 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  buttons.l1
                    ? 'bg-sky-400 text-slate-950 border-sky-300'
                    : 'bg-[#14171F] text-zinc-400 border-white/10'
                }`}
              >
                L1
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div
                className={`px-4 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  buttons.r1
                    ? 'bg-sky-400 text-slate-950 border-sky-300'
                    : 'bg-[#14171F] text-zinc-400 border-white/10'
                }`}
              >
                R1
              </div>
              <div
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors ${
                  triggers.r2 > 0.05
                    ? 'bg-sky-400 text-slate-950 border-sky-300'
                    : 'bg-[#14171F] text-zinc-400 border-white/10'
                }`}
              >
                R2: {Math.round(triggers.r2 * 100)}%
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between px-4">
            <div className="flex items-center gap-5">
              <div className="relative w-24 h-24 flex items-center justify-center">
                <div
                  className={`absolute top-0 w-7 h-7 rounded-t-md flex items-center justify-center text-xs font-bold border ${
                    buttons.dpadUp
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-[#14171F] text-zinc-500 border-white/10'
                  }`}
                >
                  ▲
                </div>
                <div
                  className={`absolute bottom-0 w-7 h-7 rounded-b-md flex items-center justify-center text-xs font-bold border ${
                    buttons.dpadDown
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-[#14171F] text-zinc-500 border-white/10'
                  }`}
                >
                  ▼
                </div>
                <div
                  className={`absolute left-0 w-7 h-7 rounded-l-md flex items-center justify-center text-xs font-bold border ${
                    buttons.dpadLeft
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-[#14171F] text-zinc-500 border-white/10'
                  }`}
                >
                  ◀
                </div>
                <div
                  className={`absolute right-0 w-7 h-7 rounded-r-md flex items-center justify-center text-xs font-bold border ${
                    buttons.dpadRight
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-[#14171F] text-zinc-500 border-white/10'
                  }`}
                >
                  ▶
                </div>
                <div className="w-6 h-6 rounded-full bg-[#14171F] border border-white/10" />
              </div>

              <div className="flex flex-col items-center">
                <div className="relative w-20 h-20 rounded-full bg-[#14171F] border border-white/10 flex items-center justify-center">
                  <div className="absolute w-full h-[1px] bg-white/5" />
                  <div className="absolute h-full w-[1px] bg-white/5" />
                  <div
                    style={{
                      transform: `translate(${axes.leftX * 24}px, ${-axes.leftY * 24}px)`,
                    }}
                    className={`w-8 h-8 rounded-full border flex items-center justify-center text-[10px] font-bold transition-transform ${
                      buttons.l3
                        ? 'bg-sky-400 text-slate-950 border-sky-300'
                        : Math.hypot(axes.leftX, axes.leftY) > 0.05
                        ? 'bg-sky-500 text-slate-950 border-sky-300'
                        : 'bg-zinc-800 text-zinc-300 border-white/15'
                    }`}
                  >
                    LS
                  </div>
                </div>
                <span className="text-[10px] font-mono text-zinc-400 mt-1">
                  {axes.leftX.toFixed(2)}, {axes.leftY.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                    buttons.select
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-[#14171F] text-zinc-400 border-white/10'
                  }`}
                >
                  SELECT
                </span>
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                    buttons.home
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-[#14171F] text-zinc-400 border-white/10'
                  }`}
                >
                  ❖
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                    buttons.start
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-[#14171F] text-zinc-400 border-white/10'
                  }`}
                >
                  START
                </span>
              </div>

              {buttons.turbo && (
                <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[9px] font-semibold">
                  TURBO ON
                </span>
              )}
            </div>

            <div className="flex items-center gap-5">
              <div className="flex flex-col items-center">
                <div className="relative w-20 h-20 rounded-full bg-[#14171F] border border-white/10 flex items-center justify-center">
                  <div className="absolute w-full h-[1px] bg-white/5" />
                  <div className="absolute h-full w-[1px] bg-white/5" />
                  <div
                    style={{
                      transform: `translate(${axes.rightX * 24}px, ${-axes.rightY * 24}px)`,
                    }}
                    className={`w-8 h-8 rounded-full border flex items-center justify-center text-[10px] font-bold transition-transform ${
                      buttons.r3
                        ? 'bg-sky-400 text-slate-950 border-sky-300'
                        : Math.hypot(axes.rightX, axes.rightY) > 0.05
                        ? 'bg-sky-500 text-slate-950 border-sky-300'
                        : 'bg-zinc-800 text-zinc-300 border-white/15'
                    }`}
                  >
                    RS
                  </div>
                </div>
                <span className="text-[10px] font-mono text-zinc-400 mt-1">
                  {axes.rightX.toFixed(2)}, {axes.rightY.toFixed(2)}
                </span>
              </div>

              <div className="relative w-24 h-24 flex items-center justify-center">
                <div
                  className={`absolute top-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border ${
                    buttons.y
                      ? 'bg-amber-400 text-slate-950 border-amber-200 scale-105'
                      : 'bg-[#14171F] text-amber-400 border-white/10'
                  }`}
                >
                  Y
                </div>
                <div
                  className={`absolute bottom-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border ${
                    buttons.a
                      ? 'bg-emerald-400 text-slate-950 border-emerald-200 scale-105'
                      : 'bg-[#14171F] text-emerald-400 border-white/10'
                  }`}
                >
                  A
                </div>
                <div
                  className={`absolute left-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border ${
                    buttons.x
                      ? 'bg-sky-400 text-slate-950 border-sky-200 scale-105'
                      : 'bg-[#14171F] text-sky-400 border-white/10'
                  }`}
                >
                  X
                </div>
                <div
                  className={`absolute right-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border ${
                    buttons.b
                      ? 'bg-rose-400 text-slate-950 border-rose-200 scale-105'
                      : 'bg-[#14171F] text-rose-400 border-white/10'
                  }`}
                >
                  B
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'tester' && (
        <div className="p-5 rounded-2xl bg-[#0E1117] border border-white/10 text-xs font-mono space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="text-zinc-300">Xbox 360 Standard Mapping</div>
            <div className="text-emerald-400">Live</div>
          </div>

          <div>
            <div className="text-zinc-400 font-semibold mb-2">Axes</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {w3cAxes.map((a, i) => (
                <div key={i} className="flex items-center justify-between bg-[#14171F] px-3 py-1.5 rounded border border-white/10">
                  <span className="text-zinc-300">{a.label}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 bg-[#0B0D11] rounded-full overflow-hidden relative border border-white/10">
                      <div
                        style={{
                          left: `${((a.val + 1) / 2) * 100}%`,
                          transform: 'translateX(-50%)',
                        }}
                        className="absolute top-0 bottom-0 w-2 bg-sky-400"
                      />
                    </div>
                    <span className="text-zinc-100 w-14 text-right">
                      {a.val >= 0 ? '+' : ''}{a.val.toFixed(3)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="text-zinc-400 font-semibold mb-2">Buttons</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {w3cButtons.map((b, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded border transition-colors ${
                    b.val > 0.05
                      ? 'bg-sky-400 text-slate-950 border-sky-300 font-semibold'
                      : 'bg-[#14171F] text-zinc-400 border-white/10'
                  }`}
                >
                  <span>{b.num}: {b.name}</span>
                  <span className="text-[11px]">{b.val.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
