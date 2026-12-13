import React from 'react';
import { Camera, FolderHeart, Grid, Play, Sparkles, Star } from 'lucide-react';
import { ALL_BUILT_IN_PICTURES, BUILT_IN_BY_ID, CATEGORIES, getDailyPicture } from '@/src/data/pictures';
import { Language, TRANSLATIONS } from '@/src/i18n/translations';
import { BuiltInPicture, ProjectRecord } from '@/src/types/coloring';
import { soundEngine } from '@/src/utils/audio';
import { PictureThumbnail } from './PictureThumbnail';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeScreenProps {
  language: Language;
  starsTotal: number;
  projects: ProjectRecord[];
  onStartBuiltIn: (picture: BuiltInPicture) => void;
  onResumeProject: (project: ProjectRecord) => void;
  onNavigate: (screen: 'gallery' | 'photos' | 'creations') => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  language,
  starsTotal,
  projects,
  onStartBuiltIn,
  onResumeProject,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];
  const dailyPicture = getDailyPicture();
  const latestProject = projects[0];
  const recentProjects = projects.slice(0, 8);

  const dailyExisting = projects.find((p) => p.builtInId === dailyPicture.id);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 space-y-6">
      {/* Hero Banner with Custom PrismArt Logo + Primary Start Action */}
      <section
        className="rounded-3xl p-5 sm:p-7 border shadow-sm flex flex-col md:flex-row items-center justify-between gap-6"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        <div className="flex-1 text-center md:text-start space-y-3">
          <div className="flex items-center justify-center md:justify-start gap-3">
            {/* Sleek PrismArt Geometric Prism SVG Logo */}
            <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
              <defs>
                <linearGradient id="prismBg" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0F172A" />
                  <stop offset="100%" stopColor="#1E293B" />
                </linearGradient>
              </defs>
              <rect width="64" height="64" rx="18" fill="url(#prismBg)" />
              <polygon points="32,10 12,48 32,40" fill="#38BDF8" />
              <polygon points="32,10 52,48 32,40" fill="#A855F7" />
              <polygon points="12,48 32,40 52,48 32,54" fill="#F43F5E" />
              <polygon points="32,10 24,28 32,40 40,28" fill="#FDE047" opacity="0.92" />
            </svg>
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                {t.appName}
              </h1>
              <p className="text-sm font-semibold" style={{ color: 'var(--cj-muted)' }}>
                {t.tagline}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-2">
            <button
              onClick={() => {
                soundEngine.playClick();
                if (latestProject) {
                  onResumeProject(latestProject);
                } else {
                  onStartBuiltIn(dailyPicture);
                }
              }}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl text-white font-display font-bold text-base shadow-md transition-transform active:scale-95"
              style={{ backgroundColor: 'var(--cj-accent)' }}
            >
              <Play className="w-5 h-5 fill-current" />
              <span>{latestProject ? t.continueLast : t.startColoring}</span>
            </button>

            <PWAInstallButton language={language} />

            <div className="flex items-center gap-1.5 text-sm font-bold tabular-nums px-2">
              <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
              <span>{starsTotal}</span>
              <span style={{ color: 'var(--cj-muted)' }}>{t.totalStars}</span>
            </div>
          </div>
        </div>

        {/* Daily Coloring Featured Card */}
        <button
          onClick={() => {
            soundEngine.playClick();
            if (dailyExisting) {
              onResumeProject(dailyExisting);
            } else {
              onStartBuiltIn(dailyPicture);
            }
          }}
          className="w-full md:w-72 rounded-2xl p-4 border text-start transition-transform hover:-translate-y-0.5 active:scale-98 flex items-center gap-4"
          style={{ backgroundColor: 'var(--cj-surface-alt)', borderColor: 'var(--cj-border)' }}
        >
          <div className="w-24 h-24 rounded-2xl overflow-hidden bg-white border border-slate-200 shrink-0 shadow-sm">
            <PictureThumbnail
              picture={dailyPicture}
              filledRegions={dailyExisting?.filledRegions}
              previewColored={!dailyExisting}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.dailyColoring}</span>
            </div>
            <div className="font-display font-bold text-lg truncate mt-0.5">
              {language === 'ur' ? dailyPicture.titleUr : dailyPicture.title}
            </div>
            <div className="text-xs mt-1 tabular-nums" style={{ color: 'var(--cj-muted)' }}>
              {dailyPicture.kind === 'hd3d' || dailyPicture.kind === 'cgi3d' ? (
                <span>{t.hd3dLabel}</span>
              ) : (
                <>
                  {dailyPicture.regions.length} {t.regionsLabel}
                  <span className="mx-1.5">·</span>
                  {dailyPicture.palette.length} {t.colorsLabel}
                </>
              )}
            </div>
          </div>
        </button>
      </section>

      {/* Primary Quick Navigation Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          onClick={() => {
            soundEngine.playClick();
            onNavigate('gallery');
          }}
          className="rounded-3xl p-5 border text-start transition-transform hover:-translate-y-0.5 active:scale-98 flex items-center gap-4"
          style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
        >
          <div className="w-14 h-14 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
            <Grid className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-lg truncate">{t.explorePictures}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--cj-muted)' }}>
              {CATEGORIES.length} · {ALL_BUILT_IN_PICTURES.length} 3D
            </p>
          </div>
        </button>

        <button
          onClick={() => {
            soundEngine.playClick();
            onNavigate('photos');
          }}
          className="rounded-3xl p-5 border text-start transition-transform hover:-translate-y-0.5 active:scale-98 flex items-center gap-4"
          style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
        >
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Camera className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-lg truncate">{t.createFromPhoto}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--cj-muted)' }}>
              JPG · PNG · WEBP
            </p>
          </div>
        </button>

        <button
          onClick={() => {
            soundEngine.playClick();
            onNavigate('creations');
          }}
          className="rounded-3xl p-5 border text-start transition-transform hover:-translate-y-0.5 active:scale-98 flex items-center gap-4"
          style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
        >
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <FolderHeart className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-lg truncate">{t.viewCreations}</h2>
            <p className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--cj-muted)' }}>
              {projects.length} {t.projectsSaved}
            </p>
          </div>
        </button>
      </section>

      {/* Recently Played */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-xl">{t.recentlyPlayed}</h2>
          {recentProjects.length > 0 && (
            <button
              onClick={() => onNavigate('creations')}
              className="text-sm font-bold hover:underline"
              style={{ color: 'var(--cj-accent)' }}
            >
              {t.viewCreations}
            </button>
          )}
        </div>

        {recentProjects.length === 0 ? (
          <div
            className="rounded-3xl p-6 border text-center text-sm"
            style={{
              backgroundColor: 'var(--cj-surface)',
              borderColor: 'var(--cj-border)',
              color: 'var(--cj-muted)',
            }}
          >
            {t.noRecent}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {recentProjects.map((proj) => {
              const bi = proj.builtInId ? BUILT_IN_BY_ID[proj.builtInId] : undefined;
              return (
                <button
                  key={proj.id}
                  onClick={() => {
                    soundEngine.playClick();
                    onResumeProject(proj);
                  }}
                  className="rounded-2xl p-3 border text-start transition-transform hover:-translate-y-0.5 active:scale-98 flex flex-col"
                  style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
                >
                  <div className="aspect-square w-full rounded-xl overflow-hidden bg-white border border-slate-200 mb-2">
                    {proj.thumbnailDataUrl ? (
                      <img
                        src={proj.thumbnailDataUrl}
                        alt={proj.name}
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    ) : bi ? (
                      <PictureThumbnail picture={bi} filledRegions={proj.filledRegions} />
                    ) : null}
                  </div>
                  <div className="font-display font-bold text-sm truncate">
                    {bi && language === 'ur' ? bi.titleUr : proj.name}
                  </div>
                  <div className="text-xs tabular-nums mt-0.5" style={{ color: 'var(--cj-muted)' }}>
                    {proj.completionPercent}% {t.completePercent}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
