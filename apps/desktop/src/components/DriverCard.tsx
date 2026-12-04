import React from 'react';
import { ShieldCheck, Info, ExternalLink } from 'lucide-react';
import { DriverStatusReport } from '../server/driverManager';
import { KumikoCardFrame } from './SumiMotifs';

interface DriverCardProps {
  report?: DriverStatusReport;
}

export const DriverCard: React.FC<DriverCardProps> = ({ report }) => {
  if (!report) return null;

  return (
    <KumikoCardFrame className="p-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#9AA8B6]" />
          <h2 className="font-semibold text-sm text-[#E6E2DC]">Input Driver</h2>
        </div>
        <span
          className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium border ${
            report.mode === 'mode_a_virtual_gamepad'
              ? 'bg-[rgba(141,181,150,0.14)] text-[#E6E2DC] border-[#8DB596]/40'
              : 'bg-[rgba(154,168,182,0.14)] text-[#E6E2DC] border-[#3A3F45]'
          }`}
        >
          {report.mode === 'mode_a_virtual_gamepad' ? 'Virtual Gamepad' : 'Input Synthesis'}
        </span>
      </div>

      <div className="p-4 rounded-xl sumi-recessed space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-[#8E949C]">Engine</span>
          <span className="font-mono text-[#E6E2DC] font-medium">{report.driverName}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#8E949C]">Platform</span>
          <span className="font-mono text-[#E6E2DC] capitalize">{report.platform}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#8E949C]">Status</span>
          <span className={`font-medium ${report.permissionGranted ? 'text-[#8DB596]' : 'text-[#D4B483]'}`}>
            {report.statusMessage}
          </span>
        </div>
      </div>

      <div className="mt-3 text-xs text-[#8E949C] leading-relaxed">
        {report.platform === 'darwin' && !report.permissionGranted && (
          <div className="mb-3 p-3 bg-[rgba(212,180,131,0.1)] border border-[#D4B483]/35 rounded-xl text-[#D4B483] flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Accessibility permission needed:</strong> Enable{' '}
              <span className="font-mono text-[#E6E2DC]">Universal Gamepad</span> (or Terminal) in{' '}
              <span className="font-mono text-[#E6E2DC]">System Settings → Privacy &amp; Security → Accessibility</span>.
            </div>
          </div>
        )}
        {report.platform === 'win32' && !report.isDriverInstalled && (
          <div className="p-3 bg-[rgba(212,180,131,0.1)] border border-[#D4B483]/35 rounded-xl text-[#D4B483] flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span>Install ViGEmBus for native Xbox 360 gamepad support:</span>
              <a
                href="https://github.com/nefarius/ViGEmBus/releases"
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 font-medium text-[#9AA8B6] underline"
              >
                Download ViGEmBus <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}

        {report.platform === 'darwin' && (
          <p className="text-[11px] text-[#8E949C]">
            Uses macOS Accessibility input synthesis without third-party kernel extensions.
          </p>
        )}
      </div>
    </KumikoCardFrame>
  );
};
