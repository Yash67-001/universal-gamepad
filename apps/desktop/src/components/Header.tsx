import React from 'react';
import { Gamepad2, Cpu } from 'lucide-react';
import { ConnectionStatus } from '@universal-gamepad/shared-protocol';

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
    <header className="w-full border-b border-white/10 bg-[#14171F]/90 backdrop-blur-md px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400">
          <Gamepad2 className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-base font-bold tracking-tight text-zinc-100">
            Universal Gamepad
          </h1>
          <p className="text-xs text-zinc-400">Desktop receiver &amp; input monitor</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {driverReport && (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0E1117] border border-white/10 text-xs">
            <Cpu className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-zinc-400">Driver:</span>
            <span className="font-medium text-zinc-200">
              {driverReport.mode === 'mode_a_virtual_gamepad' ? 'Virtual Gamepad' : 'Input Synthesis'}
            </span>
          </div>
        )}

        <div
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors ${
            status === 'connected'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : status === 'pairing'
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
              : 'bg-white/5 border-white/10 text-zinc-300'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              status === 'connected'
                ? 'bg-emerald-400'
                : status === 'pairing'
                ? 'bg-amber-400'
                : 'bg-sky-400'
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
