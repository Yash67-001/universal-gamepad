import React from 'react';

/**
 * Full-bleed desaturated sumi-e ink-wash landscape:
 * misty mountain ridges, bamboo silhouettes on the left,
 * and a lone samurai silhouette with katana on the right.
 */
export const SumiBackdrop: React.FC = () => {
  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#121417]"
      aria-hidden="true"
    >
      <img
        src="./sumi-wallpaper.jpg"
        alt=""
        className="w-full h-full object-cover object-center opacity-85 select-none"
      />

      {/* Subtle desaturated slate wash & edge vignette for crisp foreground contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(18,20,23,0.18) 0%, rgba(18,20,23,0.12) 45%, rgba(18,20,23,0.52) 100%), radial-gradient(ellipse at center, transparent 42%, rgba(12,14,17,0.68) 100%)',
        }}
      />
    </div>
  );
};

/** 5-petal subtle sakura blossom mark */
export const SakuraIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 2.2c1.2 1.8 1.9 3.8 1.4 5.5-.6.4-2.2.4-2.8 0-.5-1.7.2-3.7 1.4-5.5zm8.7 5.7c-.9 2-2.5 3.3-4.3 3.4-.5-.5-.9-2-.6-2.7 1.4-1.1 3.2-1.2 4.9-.7zm-2.9 10.6c-1.8-.3-3.4-1.4-4-3 .3-.6 1.5-1.5 2.2-1.4 1.4 1 1.9 2.6 1.8 4.4zm-11.6 0c-.1-1.8.4-3.4 1.8-4.4.7-.1 1.9.8 2.2 1.4-.6 1.6-2.2 2.7-4 3zM3.3 7.9c1.7-.5 3.5-.4 4.9.7.3.7-.1 2.2-.6 2.7-1.8-.1-3.4-1.4-4.3-3.4z" />
    <circle cx="12" cy="12" r="1.4" opacity="0.65" />
  </svg>
);

/** Clean diagonal katana slash mark */
export const KatanaMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className={className} aria-hidden="true">
    <path d="M4 20 L19.5 4.5" />
    <path d="M7.5 14 L10 16.5" strokeWidth="2" />
  </svg>
);

/** Minimal samurai kabuto helmet emblem */
export const KabutoIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M12 10 L7.5 4.5 M12 10 L16.5 4.5" />
    <path d="M6 15a6 6 0 0 1 12 0" />
    <path d="M3.5 17.5 L6 15 L18 15 L20.5 17.5 Z" fill="currentColor" fillOpacity="0.2" />
  </svg>
);

interface KumikoCardFrameProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Shared Slate Ink glassmorphic card with minimalist kumiko corner brackets
 */
export const KumikoCardFrame: React.FC<KumikoCardFrameProps> = ({ children, className = '' }) => {
  return (
    <div className={`relative sumi-card rounded-2xl shadow-[0_8px_28px_rgba(0,0,0,0.42)] ${className}`}>
      {/* Kumiko Geometric Corner Brackets */}
      <span className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t border-l border-[#9AA8B6]/45 rounded-tl-[2px]" />
      <span className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t border-r border-[#9AA8B6]/45 rounded-tr-[2px]" />
      <span className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b border-l border-[#9AA8B6]/45 rounded-bl-[2px]" />
      <span className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b border-r border-[#9AA8B6]/45 rounded-br-[2px]" />
      {children}
    </div>
  );
};
