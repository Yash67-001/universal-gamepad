import React from 'react';
import { ShieldCheck, Info, ExternalLink } from 'lucide-react';
import { DriverStatusReport } from '../server/driverManager';

interface DriverCardProps {
  report?: DriverStatusReport;
}

export const DriverCard: React.FC<DriverCardProps> = ({ report }) => {
  if (!report) return null;

  return (
    <div className="bg-[#14171F] border border-white/10 rounded-2xl p-6 shadow-lg">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-sky-400" />
          <h2 className="font-semibold text-sm text-zinc-100">Input Driver</h2>
        </div>
        <span
          className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium border ${
            report.mode === 'mode_a_virtual_gamepad'
              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
              : 'bg-sky-500/10 text-sky-300 border-sky-500/30'
          }`}
        >
          {report.mode === 'mode_a_virtual_gamepad' ? 'Virtual Gamepad' : 'Input Synthesis'}
        </span>
      </div>

      <div className="p-4 rounded-xl bg-[#0E1117] border border-white/10 space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-zinc-400">Engine</span>
          <span className="font-mono text-zinc-200 font-medium">{report.driverName}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-zinc-400">Platform</span>
          <span className="font-mono text-zinc-200 capitalize">{report.platform}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-zinc-400">Status</span>
          <span className={`font-medium ${report.permissionGranted ? 'text-emerald-400' : 'text-amber-400'}`}>
            {report.statusMessage}
          </span>
        </div>
      </div>

      <div className="mt-3 text-xs text-zinc-400 leading-relaxed">
        {report.platform === 'darwin' && !report.permissionGranted && (
          <div className="mb-3 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Accessibility permission needed:</strong> Enable{' '}
              <span className="font-mono text-white">Universal Gamepad</span> (or Terminal) in{' '}
              <span className="font-mono text-white">System Settings → Privacy &amp; Security → Accessibility</span>.
            </div>
          </div>
        )}
        {report.platform === 'win32' && !report.isDriverInstalled && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span>Install ViGEmBus for native Xbox 360 gamepad support:</span>
              <a
                href="https://github.com/nefarius/ViGEmBus/releases"
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 font-medium text-sky-400 underline"
              >
                Download ViGEmBus <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}

        {report.platform === 'darwin' && (
          <p className="text-[11px] text-zinc-400">
            Uses macOS Accessibility input synthesis without third-party kernel extensions.
          </p>
        )}
      </div>
    </div>
  );
};
