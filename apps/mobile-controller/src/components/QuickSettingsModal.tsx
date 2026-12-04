import React from 'react';
import {
  ControllerProfileType,
  JoystickConfig,
  MotionConfig,
  MotionMode,
} from '@universal-gamepad/shared-protocol';
import { X, Smartphone, Volume2, Gamepad2, Compass, RotateCcw, Lock } from 'lucide-react';
import { MotionTelemetry } from '../hooks/useMotionController';

interface QuickSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  layout: ControllerProfileType;
  onLayoutChange: (layout: ControllerProfileType) => void;
  leftStickConfig: JoystickConfig;
  onLeftStickConfigChange: (cfg: JoystickConfig) => void;
  rightStickConfig: JoystickConfig;
  onRightStickConfigChange: (cfg: JoystickConfig) => void;
  motionConfig: MotionConfig;
  motionTelemetry: MotionTelemetry;
  onToggleMotion: () => void;
  onMotionConfigChange: (cfg: MotionConfig) => void;
  onRecenterMotion: () => void;
  onSwitchToHttps?: () => void;
  hapticEnabled: boolean;
  onHapticToggle: (enabled: boolean) => void;
  isIOS: boolean;
  isPWA: boolean;
}

export const QuickSettingsModal: React.FC<QuickSettingsModalProps> = ({
  isOpen,
  onClose,
  layout,
  onLayoutChange,
  leftStickConfig,
  onLeftStickConfigChange,
  rightStickConfig,
  onRightStickConfigChange,
  motionConfig,
  motionTelemetry,
  onToggleMotion,
  onMotionConfigChange,
  onRecenterMotion,
  onSwitchToHttps,
  hapticEnabled,
  onHapticToggle,
  isIOS,
  isPWA,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#14171F] border border-white/10 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden text-zinc-100 shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Gamepad2 className="w-5 h-5 text-sky-400" />
            <h3 className="font-semibold text-base text-white">Controller Settings</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-5 text-xs">
          {/* Motion Controller */}
          <div className="p-4 bg-[#0E1117] rounded-xl border border-amber-400/25 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="font-semibold text-white text-xs">Motion Control</div>
                  <div className="text-[11px] text-zinc-400">
                    Use phone tilt or gyro for steering, aiming, or mouse
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleMotion}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all active:scale-95 ${
                  motionConfig.enabled
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-[#191D26] text-zinc-300 border-white/10 hover:border-white/25'
                }`}
              >
                {motionConfig.enabled ? 'On' : 'Off'}
              </button>
            </div>

            {(motionTelemetry.needsHttps || motionTelemetry.permissionError) && (
              <div className="p-3 rounded-xl bg-amber-950/35 border border-amber-500/35 text-amber-200 text-xs space-y-2">
                <div>{motionTelemetry.permissionError}</div>
                {motionTelemetry.needsHttps && onSwitchToHttps && (
                  <button
                    type="button"
                    onClick={onSwitchToHttps}
                    className="w-full py-2 px-3 rounded-lg bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-amber-300 transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Open HTTPS Mode (Port 8443) for Sensors</span>
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'steering' as MotionMode, title: 'Tilt Steer', sub: 'Left Stick X' },
                { id: 'aim' as MotionMode, title: 'Gyro Aim', sub: 'Right Stick' },
                { id: 'mouse' as MotionMode, title: 'Air Mouse', sub: 'Mac Cursor' },
              ].map((m) => {
                const active = motionConfig.mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onMotionConfigChange({ ...motionConfig, mode: m.id })}
                    className={`p-2.5 rounded-xl border text-center transition-all active:scale-95 ${
                      active
                        ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                        : 'border-white/10 bg-[#14171F] text-zinc-400 hover:border-white/20'
                    }`}
                  >
                    <div className="font-semibold text-xs">{m.title}</div>
                    <div className="text-[10px] opacity-75 mt-0.5">{m.sub}</div>
                  </button>
                );
              })}
            </div>

            {motionConfig.enabled && (
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#14171F] border border-white/10 text-xs font-mono">
                <span className="text-zinc-400">
                  Roll: <strong className="text-amber-300">{motionTelemetry.rollDeg}°</strong> · Pitch:{' '}
                  <strong className="text-sky-300">{motionTelemetry.pitchDeg}°</strong>
                </span>
                <button
                  type="button"
                  onClick={onRecenterMotion}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 text-white font-sans font-medium text-[11px]"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Recenter</span>
                </button>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex justify-between text-zinc-400">
                <span>Sensitivity</span>
                <span className="text-zinc-200 font-mono">{motionConfig.sensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.5"
                step="0.1"
                value={motionConfig.sensitivity}
                onChange={(e) =>
                  onMotionConfigChange({ ...motionConfig, sensitivity: parseFloat(e.target.value) })
                }
                className="w-full accent-amber-400"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-zinc-400">
                <span>Deadzone</span>
                <span className="text-zinc-200 font-mono">{motionConfig.deadzoneDeg}°</span>
              </div>
              <input
                type="range"
                min="2"
                max="15"
                step="1"
                value={motionConfig.deadzoneDeg}
                onChange={(e) =>
                  onMotionConfigChange({ ...motionConfig, deadzoneDeg: parseInt(e.target.value, 10) })
                }
                className="w-full accent-amber-400"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-zinc-300 pt-1">
              <input
                type="checkbox"
                checked={motionConfig.invertY}
                onChange={(e) =>
                  onMotionConfigChange({ ...motionConfig, invertY: e.target.checked })
                }
                className="rounded accent-amber-400"
              />
              Invert vertical pitch
            </label>
          </div>

          {/* Button Layout Selector */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="font-semibold text-white text-xs">Button Layout</span>
              <span className="text-[11px] text-zinc-400 capitalize">{layout}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: 'xbox' as ControllerProfileType, title: 'Xbox', desc: 'A B X Y layout', pills: ['A', 'B', 'X', 'Y'] },
                { id: 'playstation' as ControllerProfileType, title: 'PlayStation', desc: 'Cross / Circle / Square / Triangle', pills: ['✕', '○', '□', '△'] },
                { id: 'nintendo' as ControllerProfileType, title: 'Nintendo', desc: 'Swapped B/A and Y/X', pills: ['B', 'A', 'Y', 'X'] },
                { id: 'racing' as ControllerProfileType, title: 'Racing', desc: 'Gas, Brake, Nitro & Camera', pills: ['GAS', 'BRK', 'NITRO', 'CAM'] },
                { id: 'arcade' as ControllerProfileType, title: 'Arcade', desc: 'Classic 1-2-3-4 keys', pills: ['1', '2', '3', '4'] },
                { id: 'kbm' as ControllerProfileType, title: 'Keyboard', desc: 'Space, Ctrl, Shift & E', pills: ['SPACE', 'CTRL', 'SHIFT', 'E'] },
              ].map((p) => {
                const isSelected = layout === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onLayoutChange(p.id)}
                    className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition-all active:scale-95 ${
                      isSelected
                        ? 'border-sky-400/70 bg-sky-500/10 text-white'
                        : 'border-white/10 bg-[#0E1117] text-zinc-400 hover:border-white/20'
                    }`}
                  >
                    <div className="font-semibold text-xs text-white mb-0.5">{p.title}</div>
                    <div className="text-[10px] text-zinc-400 mb-2 leading-tight">{p.desc}</div>
                    <div className="flex flex-wrap items-center gap-1 mt-auto">
                      {p.pills.map((pill, idx) => (
                        <span
                          key={idx}
                          className={`text-[9px] font-medium px-1.5 py-0.5 rounded border ${
                            isSelected
                              ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                              : 'border-white/10 bg-[#161922] text-zinc-300'
                          }`}
                        >
                          {pill}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Left Stick */}
          <div className="p-3.5 bg-[#0E1117] rounded-xl border border-white/10 space-y-3">
            <span className="font-semibold text-white text-xs">Left Stick</span>
            <div className="space-y-1">
              <div className="flex justify-between text-zinc-400">
                <span>Deadzone</span>
                <span className="text-zinc-200 font-mono">{Math.round(leftStickConfig.deadzone * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.02"
                max="0.30"
                step="0.01"
                value={leftStickConfig.deadzone}
                onChange={(e) =>
                  onLeftStickConfigChange({ ...leftStickConfig, deadzone: parseFloat(e.target.value) })
                }
                className="w-full accent-sky-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-zinc-400">
                <span>Sensitivity</span>
                <span className="text-zinc-200 font-mono">{leftStickConfig.sensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={leftStickConfig.sensitivity}
                onChange={(e) =>
                  onLeftStickConfigChange({ ...leftStickConfig, sensitivity: parseFloat(e.target.value) })
                }
                className="w-full accent-sky-400"
              />
            </div>
          </div>

          {/* Right Stick */}
          <div className="p-3.5 bg-[#0E1117] rounded-xl border border-white/10 space-y-3">
            <span className="font-semibold text-white text-xs">Right Stick</span>
            <div className="space-y-1">
              <div className="flex justify-between text-zinc-400">
                <span>Deadzone</span>
                <span className="text-zinc-200 font-mono">{Math.round(rightStickConfig.deadzone * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.02"
                max="0.30"
                step="0.01"
                value={rightStickConfig.deadzone}
                onChange={(e) =>
                  onRightStickConfigChange({ ...rightStickConfig, deadzone: parseFloat(e.target.value) })
                }
                className="w-full accent-sky-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-zinc-400">
                <span>Sensitivity</span>
                <span className="text-zinc-200 font-mono">{rightStickConfig.sensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={rightStickConfig.sensitivity}
                onChange={(e) =>
                  onRightStickConfigChange({ ...rightStickConfig, sensitivity: parseFloat(e.target.value) })
                }
                className="w-full accent-sky-400"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-zinc-300 pt-1">
              <input
                type="checkbox"
                checked={rightStickConfig.invertY}
                onChange={(e) =>
                  onRightStickConfigChange({ ...rightStickConfig, invertY: e.target.checked })
                }
                className="rounded accent-sky-400"
              />
              Invert Y-Axis
            </label>
          </div>

          {/* Haptics */}
          <div className="flex items-center justify-between p-3.5 bg-[#0E1117] rounded-xl border border-white/10">
            <div className="flex items-center gap-2.5">
              <Volume2 className="w-4 h-4 text-sky-400" />
              <div>
                <div className="font-semibold text-white">
                  {isIOS ? 'Tactile Click Sound' : 'Haptic Feedback'}
                </div>
                <div className="text-[11px] text-zinc-400">
                  {isIOS ? 'Subtle acoustic click on button press' : 'Vibration feedback on touch'}
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={hapticEnabled}
              onChange={(e) => onHapticToggle(e.target.checked)}
              className="w-4 h-4 accent-sky-400 cursor-pointer"
            />
          </div>

          {!isPWA && (
            <div className="p-3.5 bg-[#0E1117] rounded-xl border border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-white font-semibold">
                <Smartphone className="w-4 h-4 text-sky-400" />
                <span>Full-Screen Tip</span>
              </div>
              <p className="text-zinc-400 leading-relaxed text-[11px]">
                {isIOS
                  ? 'In Safari, tap Share then "Add to Home Screen" to play full-screen without the browser bar.'
                  : 'Add this page to your home screen for edge-to-edge full screen.'}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold rounded-xl text-xs transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
