import React from 'react';
import { Smartphone, Activity, Radio } from 'lucide-react';
import { KumikoCardFrame, SakuraIcon } from './SumiMotifs';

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
      <KumikoCardFrame className="p-6 flex flex-col items-center justify-center text-center min-h-[148px]">
        <div className="w-11 h-11 rounded-full sumi-recessed flex items-center justify-center text-[#9AA8B6] mb-3">
          <Smartphone className="w-5 h-5" />
        </div>
        <h3 className="font-medium text-sm text-[#E6E2DC]">No controller connected</h3>
        <p className="text-xs text-[#8E949C] max-w-xs mt-1">
          Scan the QR code or open the URL on your phone to connect.
        </p>
      </KumikoCardFrame>
    );
  }

  const getLatencyColor = (rtt: number) => {
    if (rtt <= 5) return 'text-[#E6E2DC]';
    if (rtt <= 15) return 'text-[#9AA8B6]';
    if (rtt <= 30) return 'text-[#D4B483]';
    return 'text-[#E07A82]';
  };

  return (
    <KumikoCardFrame className="p-5 border-[#D4A5A5]/45">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[rgba(212,165,165,0.12)] border border-[#D4A5A5]/40 flex items-center justify-center text-[#D4A5A5]">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-medium text-[#D4A5A5] flex items-center gap-1.5">
              <SakuraIcon className="w-3 h-3" />
              <span>Player 1 active</span>
            </div>
            <div className="font-semibold text-sm text-[#E6E2DC] flex items-center gap-2">
              <span>{device.os}</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[rgba(154,168,182,0.14)] text-[#9AA8B6] font-mono">
                {device.browser}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onDisconnect}
          className="px-3 py-1.5 rounded-lg border border-[#E07A82]/35 text-[#E07A82] hover:bg-[rgba(224,122,130,0.12)] text-xs font-medium transition-colors"
        >
          Disconnect
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 pt-1">
        <div className="p-3 rounded-xl sumi-recessed">
          <div className="flex items-center gap-1.5 text-[#8E949C] text-[11px] font-medium">
            <Activity className="w-3.5 h-3.5 text-[#9AA8B6]" />
            <span>Latency</span>
          </div>
          <div className={`text-lg font-semibold font-mono tabular-lining mt-1 ${getLatencyColor(metrics.rttMs)}`}>
            {metrics.rttMs.toFixed(1)} <span className="text-xs font-normal text-[#8E949C]">ms</span>
          </div>
        </div>

        <div className="p-3 rounded-xl sumi-recessed">
          <div className="flex items-center gap-1.5 text-[#8E949C] text-[11px] font-medium">
            <Radio className="w-3.5 h-3.5 text-[#9AA8B6]" />
            <span>Packets</span>
          </div>
          <div className="text-lg font-semibold font-mono tabular-lining text-[#E6E2DC] mt-1">
            {metrics.packetCount.toLocaleString()}
          </div>
        </div>

        <div className="p-3 rounded-xl sumi-recessed">
          <div className="text-[#8E949C] text-[11px] font-medium">Device IP</div>
          <div className="text-xs font-mono text-[#E6E2DC] mt-2 truncate">
            {device.ip.replace('::ffff:', '')}
          </div>
        </div>
      </div>
    </KumikoCardFrame>
  );
};
