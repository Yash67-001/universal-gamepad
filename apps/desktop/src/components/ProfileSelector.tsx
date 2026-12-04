import React from 'react';
import { ControllerProfileType } from '@universal-gamepad/shared-protocol';
import { SlidersHorizontal } from 'lucide-react';
import { KumikoCardFrame, KabutoIcon } from './SumiMotifs';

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
    <KumikoCardFrame className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <SlidersHorizontal className="w-4 h-4 text-[#9AA8B6]" />
        <h2 className="font-semibold text-sm text-[#E6E2DC]">Controller Profile</h2>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {profiles.map((p) => {
          const isSelected = currentProfile === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectProfile(p.id)}
              className={`relative p-3.5 rounded-xl border text-left transition-colors ${
                isSelected
                  ? 'border-[#9AA8B6] bg-[rgba(154,168,182,0.14)]'
                  : 'border-[#3A3F45] bg-[rgba(18,20,23,0.72)] hover:border-[#9AA8B6]/50'
              }`}
            >
              <div className={`font-semibold text-xs ${isSelected ? 'text-[#E6E2DC]' : 'text-[#E6E2DC]/90'}`}>
                {p.label}
              </div>
              <div className="text-[11px] text-[#8E949C] mt-1 pr-5 leading-snug">{p.desc}</div>
              {isSelected && (
                <KabutoIcon className="w-3.5 h-3.5 text-[#9AA8B6]/80 absolute bottom-2.5 right-2.5" />
              )}
            </button>
          );
        })}
      </div>
    </KumikoCardFrame>
  );
};
