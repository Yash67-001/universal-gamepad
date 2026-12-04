import React, { useState } from 'react';
import {
  KeyRound,
  Maximize,
  Minimize,
  AlertCircle,
  RefreshCw,
  Wifi,
  Usb,
  Bluetooth,
  ArrowRight,
  ChevronDown,
} from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

interface PinEntryScreenProps {
  defaultHost: string;
  defaultPort: number;
  isPairing: boolean;
  errorMessage: string | null;
  onSubmitPin: (pin: string, host: string, port: number) => void;
  onToggleFullscreen: () => void;
  isFullscreen: boolean;
  isIOS: boolean;
  onConnectBluetooth?: () => void;
  isBluetoothSupported?: boolean;
}

export const PinEntryScreen: React.FC<PinEntryScreenProps> = ({
  defaultHost,
  defaultPort,
  isPairing,
  errorMessage,
  onSubmitPin,
  onToggleFullscreen,
  isFullscreen,
  isIOS,
  onConnectBluetooth,
  isBluetoothSupported,
}) => {
  const [pin, setPin] = useState('');
  const [host, setHost] = useState(defaultHost);
  const [port, setPort] = useState(defaultPort.toString());
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [transportMode, setTransportMode] = useState<'wifi' | 'usb' | 'bluetooth'>('wifi');

  const handleKeyPress = (num: string) => {
    if (pin.length < 4) {
      const next = pin + num;
      setPin(next);
      triggerHaptic('light', 0.8, isIOS);
      if (next.length === 4) {
        setTimeout(() => {
          onSubmitPin(next, host, parseInt(port, 10) || 8080);
        }, 120);
      }
    }
  };

  const handleBackspace = () => {
    if (pin.length > 0) {
      setPin(pin.slice(0, -1));
      triggerHaptic('light', 0.6, isIOS);
    }
  };

  const handleClear = () => {
    setPin('');
    triggerHaptic('light', 0.6, isIOS);
  };

  const handleSelectTransport = (mode: 'wifi' | 'usb' | 'bluetooth') => {
    setTransportMode(mode);
    triggerHaptic('light', 0.5, isIOS);

    if (mode === 'usb') {
      setHost(isIOS ? '172.20.10.1' : 'localhost');
    } else if (mode === 'wifi') {
      setHost(defaultHost || window.location.hostname || '127.0.0.1');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B0D11] flex flex-col justify-between p-4 sm:p-6 text-zinc-100 select-none overflow-y-auto">
      {/* Header */}
      <div className="w-full flex items-center justify-between border-b border-white/10 pb-3">
        <span className="font-semibold text-sm tracking-tight text-white">
          Universal Gamepad
        </span>

        <button
          type="button"
          onClick={onToggleFullscreen}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-[#161922] hover:bg-[#1E222E] text-zinc-200 text-xs font-medium transition-colors active:scale-95"
        >
          {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
          <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
        </button>
      </div>

      {/* Main Content */}
      <div className="w-full max-w-2xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-8 my-auto py-3">
        {/* Left: Transport & PIN Readout */}
        <div className="flex flex-col items-center sm:items-start text-center sm:text-left w-full max-w-xs">
          <div className="flex items-center gap-1 p-1 bg-[#14171F] border border-white/10 rounded-xl mb-4 w-full">
            <button
              type="button"
              onClick={() => handleSelectTransport('wifi')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
                transportMode === 'wifi'
                  ? 'bg-[#232836] text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>Wi-Fi</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectTransport('usb')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
                transportMode === 'usb'
                  ? 'bg-[#232836] text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Usb className="w-3.5 h-3.5" />
              <span>USB</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectTransport('bluetooth')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors ${
                transportMode === 'bluetooth'
                  ? 'bg-[#232836] text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Bluetooth className="w-3.5 h-3.5" />
              <span>Bluetooth</span>
            </button>
          </div>

          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-400/30 flex items-center justify-center text-sky-400">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Enter Pairing PIN</h2>
              <p className="text-xs text-zinc-400">
                {transportMode === 'usb'
                  ? 'Connect via USB cable hotspot'
                  : transportMode === 'bluetooth'
                  ? 'Connect over Bluetooth'
                  : '4-digit code shown on your Mac'}
              </p>
            </div>
          </div>

          {transportMode === 'bluetooth' && isBluetoothSupported && onConnectBluetooth && (
            <button
              type="button"
              onClick={onConnectBluetooth}
              className="w-full mb-3 py-2 px-3 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300 font-medium text-xs hover:bg-sky-500/25 transition-colors"
            >
              Pair via Web Bluetooth
            </button>
          )}

          {/* PIN Digits */}
          <div className="flex items-center gap-2.5 my-2">
            {[0, 1, 2, 3].map((idx) => {
              const digit = pin[idx] || '';
              const isActive = pin.length === idx;
              return (
                <div
                  key={idx}
                  className={`w-12 h-14 rounded-xl border flex items-center justify-center text-2xl font-mono font-semibold transition-all ${
                    digit
                      ? 'border-sky-400 bg-sky-500/10 text-white'
                      : isActive
                      ? 'border-sky-400/60 bg-[#14171F] text-zinc-500'
                      : 'border-white/10 bg-[#14171F] text-zinc-600'
                  }`}
                >
                  {digit || '•'}
                </div>
              );
            })}
          </div>

          {errorMessage && (
            <div className="flex items-center gap-2 text-rose-300 text-xs mt-2 bg-rose-950/50 border border-rose-500/40 px-3 py-2 rounded-xl w-full">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Host Address Override */}
          <div className="mt-3 w-full">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors flex items-center gap-1"
            >
              <span>Host: <span className="font-mono text-zinc-200">{host}:{port}</span></span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
            </button>

            {showAdvanced && (
              <div className="mt-2 p-2.5 bg-[#14171F] rounded-xl border border-white/10 flex gap-2">
                <input
                  type="text"
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                  placeholder="Computer IP"
                  className="w-2/3 px-2.5 py-1.5 bg-[#0B0D11] border border-white/10 rounded-lg text-xs font-mono text-zinc-100 outline-none focus:border-sky-400"
                />
                <input
                  type="text"
                  value={port}
                  onChange={(e) => setPort(e.target.value)}
                  placeholder="Port"
                  className="w-1/3 px-2.5 py-1.5 bg-[#0B0D11] border border-white/10 rounded-lg text-xs font-mono text-zinc-100 outline-none focus:border-sky-400"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right: Numeric Keypad */}
        <div className="flex flex-col items-center w-full max-w-[250px]">
          <div className="w-full grid grid-cols-3 gap-2 mb-3">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleKeyPress(digit)}
                disabled={isPairing}
                className="h-11 rounded-xl bg-[#161922] border border-white/10 hover:bg-[#1E2330] active:bg-sky-400 active:text-slate-950 font-mono font-semibold text-lg text-zinc-100 transition-all active:scale-95"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClear}
              className="h-11 rounded-xl bg-[#12151C] border border-white/5 hover:border-white/15 text-xs font-medium text-zinc-400 active:scale-95 transition-all"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleKeyPress('0')}
              disabled={isPairing}
              className="h-11 rounded-xl bg-[#161922] border border-white/10 hover:bg-[#1E2330] active:bg-sky-400 active:text-slate-950 font-mono font-semibold text-lg text-zinc-100 transition-all active:scale-95"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="h-11 rounded-xl bg-[#12151C] border border-white/5 hover:border-white/15 text-xs font-medium text-zinc-400 active:scale-95 transition-all"
            >
              Back
            </button>
          </div>

          <button
            type="button"
            disabled={pin.length < 4 || isPairing}
            onClick={() => onSubmitPin(pin, host, parseInt(port, 10) || 8080)}
            className="w-full py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 active:scale-[0.98] text-slate-950 font-semibold text-sm transition-all disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isPairing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Connecting...</span>
              </>
            ) : (
              <>
                <span>Connect</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="w-full text-center text-[11px] text-zinc-500 border-t border-white/5 pt-2.5">
        <span>Works over local Wi-Fi, USB, or Bluetooth</span>
      </div>
    </div>
  );
};
