import React from 'react';
import { Gamepad2, Cpu } from 'lucide-react';
import { ConnectionStatus } from '@universal-gamepad/shared-protocol';
import { KatanaMark, SakuraIcon } from './SumiMotifs';

interface HeaderProps {
  status: ConnectionStatus;
  driverReport?: {
    platform: string;
    mode: string;
    isDriverInstalled: boolean;
    driverName: string;
    statusMessage: string;
  };
}

export const Header: React.FC<HeaderProps> = ({ status, driverReport }) => {
  return (
    <header className="w-full border-b border-[#3A3F45]/80 bg-[#1A1D21]/65 backdrop-blur-md px-6 py-3.5 flex items-center justify-between">
      <div className="flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-[rgba(154,168,182,0.12)] border border-[#3A3F45] flex items-center justify-center text-[#9AA8B6]">
          <Gamepad2 className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-serif text-xl font-semibold tracking-wide text-[#E6E2DC] flex items-center gap-2 leading-tight">
            <span>Universal Gamepad</span>
            <span className="inline-flex items-center gap-1 text-[#9AA8B6]/80">
              <KatanaMark className="w-3.5 h-3.5" />
              <SakuraIcon className="w-3.5 h-3.5 text-[#D4A5A5]" />
            </span>
          </h1>
          <p className="text-xs text-[#8E949C]">Desktop receiver &amp; input monitor</p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {driverReport && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#121417]/75 border border-[#3A3F45] text-xs">
            <Cpu className="w-3.5 h-3.5 text-[#9AA8B6]" />
            <span className="text-[#8E949C]">Mode:</span>
            <span className="font-medium text-[#E6E2DC]">
              {driverReport.mode === 'mode_a_virtual_gamepad' ? 'Virtual Gamepad' : 'Input Synthesis'}
            </span>
          </div>
        )}

        <div
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-medium transition-colors ${
            status === 'connected'
              ? 'bg-[rgba(212,165,165,0.14)] border-[#D4A5A5]/50 text-[#E6E2DC]'
              : status === 'pairing'
              ? 'bg-[rgba(212,180,131,0.14)] border-[#D4B483]/50 text-[#E6E2DC]'
              : 'bg-[rgba(154,168,182,0.1)] border-[#3A3F45] text-[#E6E2DC]'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              status === 'connected'
                ? 'bg-[#D4A5A5]'
                : status === 'pairing'
                ? 'bg-[#D4B483]'
                : 'bg-[#D4A5A5]'
            }`}
          />
          <span>
            {status === 'connected'
              ? 'Connected'
              : status === 'pairing'
              ? 'Pairing'
              : 'Waiting'}
          </span>
        </div>
      </div>
    </header>
  );
};
