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
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full opacity-90"
      >
        <defs>
          <radialGradient id="sumi-mist-moon" cx="52%" cy="22%" r="55%">
            <stop offset="0%" stopColor="#9AA8B6" stopOpacity="0.16" />
            <stop offset="45%" stopColor="#3A3F45" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#121417" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="sumi-fog-band" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#9AA8B6" stopOpacity="0" />
            <stop offset="50%" stopColor="#9AA8B6" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#121417" stopOpacity="0.85" />
          </linearGradient>

          <linearGradient id="sumi-mountain-far" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2A2E34" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#121417" stopOpacity="0.15" />
          </linearGradient>

          <linearGradient id="sumi-mountain-mid" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1E2226" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#121417" stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {/* Soft overcast ink sky & moonlit mist */}
        <rect width="1600" height="900" fill="#121417" />
        <rect width="1600" height="900" fill="url(#sumi-mist-moon)" />
        <circle cx="835" cy="195" r="78" fill="#E6E2DC" opacity="0.04" />

        {/* Distant misty mountains */}
        <path
          d="M0 540 L180 410 L330 475 L520 345 L690 450 L870 325 L1060 440 L1240 365 L1430 455 L1600 385 L1600 900 L0 900 Z"
          fill="url(#sumi-mountain-far)"
        />

        {/* Valley mist veil */}
        <rect x="0" y="390" width="1600" height="220" fill="url(#sumi-fog-band)" />

        {/* Midground rocky ridge */}
        <path
          d="M0 640 L140 580 L310 620 L480 540 L660 630 L850 565 L1020 645 L1210 520 L1380 570 L1600 490 L1600 900 L0 900 Z"
          fill="url(#sumi-mountain-mid)"
        />

        {/* Foreground ridge under samurai on right */}
        <path
          d="M1040 900 L1180 760 L1310 710 L1420 695 L1600 660 L1600 900 Z"
          fill="#0B0D0F"
          opacity="0.95"
        />

        {/* Bamboo silhouettes on the left */}
        <g stroke="#0A0C0E" fill="#0A0C0E" opacity="0.72">
          {/* Stalk 1 */}
          <path d="M58 900 L66 640 L74 370 L80 120" strokeWidth="7" strokeLinecap="round" fill="none" />
          <path d="M62 640 L71 640 M69 370 L79 370 M74 220 L84 220" stroke="#2D3238" strokeWidth="1.5" />
          {/* Stalk 2 */}
          <path d="M112 900 L116 610 L119 320 L115 70" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <path d="M111 610 L121 610 M114 320 L124 320" stroke="#2D3238" strokeWidth="1.3" />
          {/* Stalk 3 */}
          <path d="M158 900 L166 690 L178 460 L192 260" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.65" />

          {/* Bamboo leaf clusters */}
          <path d="M74 370 Q42 355 24 382 Q52 372 74 370 Z" />
          <path d="M74 370 Q106 348 134 366 Q102 365 74 370 Z" />
          <path d="M79 220 Q46 205 18 228 Q48 222 79 220 Z" />
          <path d="M80 140 Q112 115 144 134 Q108 135 80 140 Z" />
          <path d="M119 320 Q152 292 186 306 Q148 312 119 320 Z" />
          <path d="M116 490 Q86 472 58 494 Q90 488 116 490 Z" />
          <path d="M178 460 Q212 435 242 448 Q206 454 178 460 Z" />
        </g>

        {/* Lone samurai silhouette holding katana on right cliff */}
        <g transform="translate(1355, 505)" fill="#090B0D" opacity="0.88">
          {/* Kabuto / Straw Jingasa Silhouette & Head */}
          <path d="M22 18 L54 4 L86 18 Q54 22 22 18 Z" />
          <circle cx="54" cy="24" r="9" />
          {/* Haori cloak & torso */}
          <path d="M36 33 L72 33 L82 96 L94 148 L22 152 L28 96 Z" />
          {/* Hakama stance */}
          <path d="M28 150 L50 150 L44 195 L22 195 Z" />
          <path d="M56 150 L80 150 L88 195 L64 195 Z" />
          {/* Drawn / Held Katana */}
          <path d="M24 92 L-54 152 L-51 155 L28 96 Z" fill="#1E2228" />
          <rect x="18" y="88" width="12" height="4" transform="rotate(-37 24 90)" fill="#3A3F45" />
        </g>

        {/* Subtle drifting sakura petals */}
        <g fill="#D4A5A5" opacity="0.22">
          <ellipse cx="320" cy="180" rx="5" ry="2.5" transform="rotate(-25 320 180)" />
          <ellipse cx="485" cy="240" rx="4" ry="2" transform="rotate(35 485 240)" />
          <ellipse cx="1120" cy="290" rx="4.5" ry="2.2" transform="rotate(-40 1120 290)" />
          <ellipse cx="1260" cy="210" rx="3.5" ry="1.8" transform="rotate(20 1260 210)" />
          <ellipse cx="940" cy="145" rx="3.5" ry="1.8" transform="rotate(55 940 145)" />
        </g>
      </svg>

      {/* Soft edge vignette for focused foreground readability */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 48%, rgba(12, 14, 17, 0.65) 100%)',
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
