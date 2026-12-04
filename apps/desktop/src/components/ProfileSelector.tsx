import React from 'react';
import { ControllerProfileType } from '@universal-gamepad/shared-protocol';
import { Settings2 } from 'lucide-react';

interface ProfileSelectorProps {
  currentProfile: ControllerProfileType;
  onSelectProfile: (profile: ControllerProfileType) => void;
}

export const ProfileSelector: React.FC<ProfileSelectorProps> = ({
  currentProfile,
  onSelectProfile,
}) => {
  const profiles: { id: ControllerProfileType; label: string; desc: string }[] = [
    {
      id: 'xbox',
      label: 'Xbox',
      desc: 'Standard ABXY layout for PC and browser games',
    },
    {
      id: 'playstation',
      label: 'PlayStation',
      desc: 'Cross, Circle, Square, Triangle face buttons',
    },
    {
      id: 'nintendo',
      label: 'Nintendo',
      desc: 'Swapped A/B and X/Y face buttons',
    },
    {
      id: 'racing',
      label: 'Racing',
      desc: 'GAS, BRK, NITRO, and CAM controls',
    },
    {
      id: 'arcade',
      label: 'Arcade',
      desc: 'Numbered 1–4 fighter buttons',
    },
    {
      id: 'kbm',
      label: 'Keyboard & Mouse',
      desc: 'WASD movement and mouse actions',
    },
  ];

  return (
    <div className="bg-[#14171F] border border-white/10 rounded-2xl p-6 shadow-lg">
      <div className="flex items-center gap-2 mb-4">
        <Settings2 className="w-4 h-4 text-sky-400" />
        <h2 className="font-semibold text-sm text-zinc-100">Controller Profile</h2>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {profiles.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelectProfile(p.id)}
            className={`p-3.5 rounded-xl border text-left transition-colors ${
              currentProfile === p.id
                ? 'border-sky-400/60 bg-sky-500/10'
                : 'border-white/10 bg-[#0E1117] hover:border-white/20 text-zinc-400'
            }`}
          >
            <div className={`font-semibold text-xs ${currentProfile === p.id ? 'text-sky-300' : 'text-zinc-200'}`}>
              {p.label}
            </div>
            <div className="text-[11px] text-zinc-400 mt-1 leading-snug">{p.desc}</div>
          </button>
        ))}
      </div>
    </div>
  );
};
