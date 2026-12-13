import React from 'react';

interface PrismLogoProps {
  className?: string;
  glow?: boolean;
}

export const PrismLogo: React.FC<PrismLogoProps> = ({ className = 'w-12 h-12', glow = false }) => (
  <svg
    viewBox="0 0 64 64"
    className={`${className} ${glow ? 'drop-shadow-[0_0_22px_rgba(168,85,247,0.65)]' : ''}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="prismartCrystalBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1E1B4B" />
        <stop offset="55%" stopColor="#312E81" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
      <linearGradient id="prismartFacetTop" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
      <linearGradient id="prismartFacetLeft" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#67E8F9" />
        <stop offset="100%" stopColor="#0284C7" />
      </linearGradient>
      <linearGradient id="prismartFacetRight" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#E879F9" />
        <stop offset="100%" stopColor="#7C3AED" />
      </linearGradient>
      <linearGradient id="prismartFacetBase" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#FB7185" />
        <stop offset="100%" stopColor="#E11D48" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="18" fill="url(#prismartCrystalBg)" />
    <rect
      x="1.5"
      y="1.5"
      width="61"
      height="61"
      rx="16.5"
      fill="none"
      stroke="rgba(255,255,255,0.22)"
      strokeWidth="1.5"
    />
    <polygon points="32,9 11,47 32,39" fill="url(#prismartFacetLeft)" />
    <polygon points="32,9 53,47 32,39" fill="url(#prismartFacetRight)" />
    <polygon points="11,47 32,39 53,47 32,55" fill="url(#prismartFacetBase)" />
    <polygon points="32,9 23,28 32,39 41,28" fill="url(#prismartFacetTop)" opacity="0.95" />
    <polygon points="32,9 32,39 41,28" fill="#FFFFFF" opacity="0.32" />
  </svg>
);
