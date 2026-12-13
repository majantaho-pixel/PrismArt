import React, { useEffect, useState } from 'react';
import { PrismLogo } from './PrismLogo';

interface SplashScreenViewProps {
  onComplete: () => void;
}

const PARTICLES = [
  { left: '14%', top: '22%', size: 8, color: '#67E8F9', delay: '0ms' },
  { left: '82%', top: '18%', size: 10, color: '#FDE047', delay: '180ms' },
  { left: '24%', top: '74%', size: 7, color: '#F472B6', delay: '320ms' },
  { left: '78%', top: '68%', size: 9, color: '#C084FC', delay: '120ms' },
  { left: '48%', top: '14%', size: 6, color: '#34D399', delay: '260ms' },
  { left: '64%', top: '84%', size: 8, color: '#38BDF8', delay: '400ms' },
  { left: '12%', top: '52%', size: 6, color: '#FBBF24', delay: '220ms' },
  { left: '89%', top: '46%', size: 7, color: '#FB7185', delay: '80ms' },
];

export const SplashScreenView: React.FC<SplashScreenViewProps> = ({ onComplete }) => {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFadingOut(true), 1250);
    const doneTimer = window.setTimeout(onComplete, 1600);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden transition-opacity duration-300 select-none ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background: 'radial-gradient(circle at 50% 34%, #3B1E8A 0%, #1E1B4B 48%, #0B1026 100%)',
      }}
    >
      {/* Soft luminous prism aura */}
      <div
        className="pointer-events-none absolute w-80 h-80 rounded-full blur-3xl opacity-45 animate-pulse"
        style={{
          background: 'radial-gradient(circle, rgba(192,132,252,0.55), rgba(56,189,248,0.2), transparent 70%)',
        }}
      />

      {/* Subtle floating colorful particles */}
      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className="pointer-events-none absolute rounded-full opacity-75 animate-bounce"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            boxShadow: `0 0 14px ${p.color}`,
            animationDuration: `${2.2 + (idx % 3) * 0.6}s`,
            animationDelay: p.delay,
          }}
        />
      ))}

      {/* Center PrismArt Crystal Logo & Identity */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 animate-[regionPop_480ms_cubic-bezier(0.16,1,0.3,1)]">
        <div className="p-2 rounded-[28px] bg-white/10 backdrop-blur-md border border-white/20 shadow-2xl">
          <PrismLogo className="w-24 h-24 sm:w-28 sm:h-28" glow />
        </div>

        <h1 className="font-display font-bold text-4xl sm:text-5xl tracking-wider text-white mt-6">
          PRISMART
        </h1>
        <p className="text-xs sm:text-sm font-extrabold tracking-[0.22em] text-sky-200 mt-2">
          3D COLOR BY NUMBER STUDIO
        </p>
        <p className="text-[11px] sm:text-xs font-bold tracking-[0.26em] text-amber-200/90 mt-2.5">
          IMAGINE • COLOR • CREATE
        </p>
      </div>
    </div>
  );
};
