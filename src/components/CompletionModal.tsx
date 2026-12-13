import React, { useEffect, useRef } from 'react';
import { ArrowRight, Download, Eye, Home, RotateCcw, Share2, Star, X } from 'lucide-react';
import { Language, TRANSLATIONS } from '@/src/i18n/translations';

interface CompletionModalProps {
  isOpen: boolean;
  language: Language;
  artworkName: string;
  previewImageUrl: string;
  starsEarned: number;
  completionPercent: number;
  onReplay: () => void;
  onSavePng: () => void;
  onShare: () => void;
  onNextArtwork: () => void;
  onReturnHome: () => void;
  onClose: () => void;
}

export const CompletionModal: React.FC<CompletionModalProps> = ({
  isOpen,
  language,
  artworkName,
  previewImageUrl,
  starsEarned,
  completionPercent,
  onReplay,
  onSavePng,
  onShare,
  onNextArtwork,
  onReturnHome,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  const confettiRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = confettiRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);
    const colors = ['#FF6B6B', '#FACC15', '#4ECDC4', '#A855F7', '#38BDF8', '#22C55E'];
    const particles = Array.from({ length: 70 }, () => ({
      x: Math.random() * w,
      y: -20 - Math.random() * 200,
      vx: (Math.random() - 0.5) * 4,
      vy: 2.5 + Math.random() * 4,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      if (now - start > 3400) {
        ctx.clearRect(0, 0, w, h);
        return;
      }
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        p.vy += 0.04;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <canvas ref={confettiRef} className="pointer-events-none fixed inset-0 z-0" />
      <div
        className="relative z-10 w-full max-w-md rounded-3xl p-5 sm:p-6 shadow-2xl border"
        style={{
          backgroundColor: 'var(--cj-surface)',
          borderColor: 'var(--cj-border)',
          color: 'var(--cj-text)',
        }}
      >
        <button
          onClick={onClose}
          aria-label={t.viewArtwork}
          className="absolute top-4 end-4 w-10 h-10 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity"
          style={{ backgroundColor: 'var(--cj-surface-alt)' }}
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-1.5 mb-2">
            {[1, 2, 3].map((idx) => (
              <Star
                key={idx}
                className={`w-8 h-8 ${
                  idx <= starsEarned
                    ? 'fill-amber-400 text-amber-500'
                    : 'text-slate-300'
                }`}
              />
            ))}
          </div>

          <h2 className="font-display text-2xl font-bold">{t.completeTitle}</h2>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--cj-muted)' }}>
            {t.completeSub}
          </p>

          <div
            className="mt-4 w-44 h-44 sm:w-48 sm:h-48 rounded-2xl overflow-hidden border shadow-sm bg-white flex items-center justify-center"
            style={{ borderColor: 'var(--cj-border)' }}
          >
            {previewImageUrl ? (
              <img
                src={previewImageUrl}
                alt={artworkName}
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            ) : null}
          </div>

          <div className="mt-3 text-xs sm:text-sm font-semibold tabular-nums">
            <span>{artworkName}</span>
            <span className="mx-2 opacity-40">·</span>
            <span className="text-emerald-600 dark:text-emerald-400">
              {completionPercent}%
            </span>
            <span className="mx-2 opacity-40">·</span>
            <span className="text-amber-600 dark:text-amber-400">
              +{starsEarned} {t.starsEarned}
            </span>
          </div>

          {/* Primary Requested Post-Completion Actions */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 w-full">
            <button
              onClick={onClose}
              className="h-11 flex items-center justify-center gap-1.5 px-3 rounded-2xl font-bold text-xs sm:text-sm active:scale-95 transition-transform"
              style={{
                backgroundColor: 'var(--cj-surface-alt)',
                color: 'var(--cj-text)',
              }}
            >
              <Eye className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.viewArtwork}</span>
            </button>

            <button
              onClick={onShare}
              className="h-11 flex items-center justify-center gap-1.5 px-3 rounded-2xl font-bold text-xs sm:text-sm text-white bg-emerald-500 hover:bg-emerald-600 active:scale-95 transition-transform"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.shareArt}</span>
            </button>

            <button
              onClick={onNextArtwork}
              className="h-11 flex items-center justify-center gap-1.5 px-3 rounded-2xl font-bold text-xs sm:text-sm text-white active:scale-95 transition-transform"
              style={{ backgroundColor: 'var(--cj-accent)' }}
            >
              <ArrowRight className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.nextArtwork}</span>
            </button>

            <button
              onClick={onReturnHome}
              className="h-11 flex items-center justify-center gap-1.5 px-3 rounded-2xl font-bold text-xs sm:text-sm active:scale-95 transition-transform"
              style={{
                backgroundColor: 'var(--cj-surface-alt)',
                color: 'var(--cj-text)',
              }}
            >
              <Home className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.returnHome}</span>
            </button>
          </div>

          <div className="mt-2.5 flex items-center justify-center gap-4 text-xs font-bold" style={{ color: 'var(--cj-muted)' }}>
            <button onClick={onSavePng} className="inline-flex items-center gap-1 py-1 hover:opacity-100">
              <Download className="w-3.5 h-3.5" />
              <span>{t.saveExport}</span>
            </button>
            <button onClick={onReplay} className="inline-flex items-center gap-1 py-1 hover:opacity-100">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.replay}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
