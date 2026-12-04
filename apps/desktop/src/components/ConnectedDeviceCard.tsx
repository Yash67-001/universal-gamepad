import React from 'react';
import { Smartphone, Activity, Radio } from 'lucide-react';

interface ConnectedDeviceCardProps {
  device?: {
    browser: string;
    os: string;
    ip: string;
    connectedAt: number;
  };
  metrics: {
    rttMs: number;
    packetCount: number;
    lastSequence: number;
  };
  onDisconnect: () => void;
}

export const ConnectedDeviceCard: React.FC<ConnectedDeviceCardProps> = ({
  device,
  metrics,
  onDisconnect,
}) => {
  if (!device) {
    return (
      <div className="bg-[#14171F] border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-lg min-h-[150px]">
        <div className="w-11 h-11 rounded-full bg-[#0E1117] border border-white/10 flex items-center justify-center text-zinc-500 mb-3">
          <Smartphone className="w-5 h-5" />
        </div>
        <h3 className="font-semibold text-sm text-zinc-200">No controller connected</h3>
        <p className="text-xs text-zinc-400 max-w-xs mt-1">
          Scan the QR code or open the URL on your phone to connect.
        </p>
      </div>
    );
  }

  const getLatencyColor = (rtt: number) => {
    if (rtt <= 5) return 'text-emerald-400';
    if (rtt <= 15) return 'text-sky-400';
    if (rtt <= 30) return 'text-amber-400';
    return 'text-rose-400';
  };

  return (
    <div className="bg-[#14171F] border border-emerald-500/30 rounded-2xl p-5 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-medium text-emerald-400">Player 1 active</div>
            <div className="font-semibold text-sm text-zinc-100 flex items-center gap-2">
              <span>{device.os}</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-zinc-300 font-mono">
                {device.browser}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onDisconnect}
          className="px-3 py-1.5 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/10 text-xs font-medium transition-colors"
        >
          Disconnect
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 pt-1">
        <div className="p-3 rounded-xl bg-[#0E1117] border border-white/10">
          <div className="flex items-center gap-1.5 text-zinc-400 text-[11px] font-medium">
            <Activity className="w-3.5 h-3.5 text-sky-400" />
            <span>Latency</span>
          </div>
          <div className={`text-lg font-bold font-mono mt-1 ${getLatencyColor(metrics.rttMs)}`}>
            {metrics.rttMs.toFixed(1)} <span className="text-xs font-normal text-zinc-400">ms</span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#0E1117] border border-white/10">
          <div className="flex items-center gap-1.5 text-zinc-400 text-[11px] font-medium">
            <Radio className="w-3.5 h-3.5 text-sky-400" />
            <span>Packets</span>
          </div>
          <div className="text-lg font-bold font-mono text-zinc-100 mt-1">
            {metrics.packetCount.toLocaleString()}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#0E1117] border border-white/10">
          <div className="text-zinc-400 text-[11px] font-medium">Device IP</div>
          <div className="text-xs font-mono text-zinc-200 mt-2 truncate">
            {device.ip.replace('::ffff:', '')}
          </div>
        </div>
      </div>
    </div>
  );
};
