import React from 'react';
import { ConnectionStatus, LatencyReport } from '@universal-gamepad/shared-protocol';
import { Maximize2, Minimize2, Wifi, Usb, Bluetooth } from 'lucide-react';

interface ConnectionStatusBarProps {
  status: ConnectionStatus;
  latency: LatencyReport;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onDisconnect?: () => void;
  compact?: boolean;
  transport?: 'wifi' | 'usb' | 'bluetooth';
}

export const ConnectionStatusBar: React.FC<ConnectionStatusBarProps> = ({
  status,
  latency,
  isFullscreen,
  onToggleFullscreen,
  onDisconnect,
  compact = false,
  transport = 'wifi',
}) => {
  const getStatusBadge = () => {
    switch (status) {
      case 'connected':
        return {
          label: 'Connected',
          color: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
          dot: 'bg-emerald-400',
        };
      case 'pairing':
      case 'reconnecting':
        return {
          label: 'Connecting',
          color: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
          dot: 'bg-amber-400',
        };
      default:
        return {
          label: 'Offline',
          color: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
          dot: 'bg-rose-400',
        };
    }
  };

  const badge = getStatusBadge();

  return (
    <div className={`flex items-center gap-1.5 text-[11px] select-none ${compact ? '' : 'w-full justify-between px-4 py-1.5 bg-[#12151C] border-b border-white/10'}`}>
      <div className="flex items-center gap-1.5">
        <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border ${badge.color}`}>
          <div className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
          <span className="font-medium text-[10px]">{badge.label}</span>
        </div>

        {status === 'connected' && (
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#161922] border border-white/10 text-[10px] text-zinc-300">
            {transport === 'usb' && <Usb className="w-2.5 h-2.5 text-emerald-400" />}
            {transport === 'bluetooth' && <Bluetooth className="w-2.5 h-2.5 text-sky-400" />}
            {transport === 'wifi' && <Wifi className="w-2.5 h-2.5 text-zinc-400" />}
            <span className="font-mono text-[10px]">
              {latency.rttMs < 1 ? '<1' : latency.rttMs.toFixed(0)}ms
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleFullscreen}
          className="flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-white/10 bg-[#161922] hover:bg-[#1E2330] text-zinc-200 text-[10px] font-medium transition-colors active:scale-95"
          title="Toggle Fullscreen"
        >
          {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          <span>{isFullscreen ? 'Exit' : 'Full'}</span>
        </button>

        {status === 'connected' && onDisconnect && (
          <button
            type="button"
            onClick={onDisconnect}
            className="text-[10px] font-medium text-rose-300 border border-rose-500/30 hover:bg-rose-950/50 px-2 py-0.5 rounded-full transition-colors active:scale-95"
          >
            Leave
          </button>
        )}
      </div>
    </div>
  );
};
