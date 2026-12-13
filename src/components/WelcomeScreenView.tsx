import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Language } from '@/src/i18n/translations';
import { resolveWelcomeArtworkUrl, WelcomeArtworkItem } from '@/src/data/welcomeArtworks';
import { PrismLogo } from './PrismLogo';

interface WelcomeScreenViewProps {
  artwork: WelcomeArtworkItem;
  message: { en: string; ur: string };
  language: Language;
  appReady: boolean;
  onContinue: () => void;
}

export const WelcomeScreenView: React.FC<WelcomeScreenViewProps> = ({
  artwork,
  message,
  language,
  appReady,
  onContinue,
}) => {
  const [imageUrl, setImageUrl] = useState<string>(artwork.imageUrl || '');
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    let active = true;
    resolveWelcomeArtworkUrl(artwork).then((url) => {
      if (active && url) setImageUrl(url);
    });
    return () => {
      active = false;
    };
  }, [artwork]);

  useEffect(() => {
    if (!appReady) return;
    const autoTimer = window.setTimeout(() => {
      setFadingOut(true);
      window.setTimeout(onContinue, 280);
    }, 2400);
    return () => window.clearTimeout(autoTimer);
  }, [appReady, onContinue]);

  const handleTapContinue = () => {
    if (!appReady || fadingOut) return;
    setFadingOut(true);
    window.setTimeout(onContinue, 220);
  };

  return (
    <div
      onClick={handleTapContinue}
      className={`fixed inset-0 z-40 flex flex-col justify-between overflow-hidden transition-opacity duration-300 select-none cursor-pointer ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ backgroundColor: '#120E2D' }}
    >
      {/* Full-Screen 3D Welcome Artwork */}
      <div className="absolute inset-0">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={language === 'ur' ? artwork.titleUr : artwork.title}
            className="w-full h-full object-cover object-center transition-opacity duration-500"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div
            className="w-full h-full"
            style={{
              background: `radial-gradient(circle at 50% 35%, ${artwork.accent}, #1E1B4B 75%)`,
            }}
          />
        )}
        {/* Measured scrim for crisp 4.5:1 text legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-950/28 to-slate-950/55" />
      </div>

      {/* Top Brand Strip */}
      <div className="relative z-10 safe-pt px-5 pt-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <PrismLogo className="w-9 h-9" />
          <div>
            <div className="font-display font-bold text-lg text-white leading-none">PrismArt</div>
            <div className="text-[11px] font-semibold text-white/75 mt-0.5">
              3D Color by Number Studio
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Message Overlay + Initialization Progress */}
      <div className="relative z-10 safe-pb px-6 pb-8 space-y-4 text-center max-w-lg mx-auto w-full">
        <div className="space-y-2">
          <p className="text-xs font-bold tracking-wider text-amber-300">
            {language === 'ur' ? artwork.titleUr : artwork.title}
          </p>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white leading-snug text-balance drop-shadow-md">
            {language === 'ur' ? message.ur : message.en}
          </h2>
        </div>

        {!appReady ? (
          <div className="flex flex-col items-center gap-2 pt-1">
            <div className="w-40 h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div className="h-full w-2/3 rounded-full bg-amber-300 animate-pulse" />
            </div>
            <span className="text-xs font-semibold text-white/80">
              {language === 'ur' ? 'اسٹوڈیو تیار ہو رہا ہے...' : 'Preparing your studio...'}
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleTapContinue();
            }}
            className="mx-auto inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-display font-bold text-sm text-slate-950 bg-amber-300 hover:bg-amber-200 shadow-lg active:scale-95 transition-transform"
          >
            <span>{language === 'ur' ? 'آگے بڑھیں' : 'Enter Studio'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
