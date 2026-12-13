import React, { useEffect, useState } from 'react';
import {
  Award,
  Camera,
  FolderHeart,
  Grid,
  Image as ImageIcon,
  Play,
  Settings,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { ALL_BUILT_IN_PICTURES, BUILT_IN_BY_ID, getDailyPicture } from '@/src/data/pictures';
import {
  resolveWelcomeArtworkUrl,
  WelcomeArtworkItem,
} from '@/src/data/welcomeArtworks';
import { Language, TRANSLATIONS } from '@/src/i18n/translations';
import { AppScreen, BuiltInPicture, ProjectRecord } from '@/src/types/coloring';
import { soundEngine } from '@/src/utils/audio';
import { PictureThumbnail } from './PictureThumbnail';
import { PrismLogo } from './PrismLogo';

interface HomeScreenProps {
  language: Language;
  starsTotal: number;
  projects: ProjectRecord[];
  importedPhotoCount: number;
  welcomeArtwork: WelcomeArtworkItem;
  onStartBuiltIn: (picture: BuiltInPicture, existing?: ProjectRecord) => void;
  onResumeProject: (project: ProjectRecord) => void;
  onNavigate: (screen: Exclude<AppScreen, 'play'>, subTab?: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  language,
  starsTotal,
  projects,
  importedPhotoCount,
  welcomeArtwork,
  onStartBuiltIn,
  onResumeProject,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];
  const dailyPicture = getDailyPicture();
  const dailyExisting = projects.find((p) => p.builtInId === dailyPicture.id);
  const unfinishedProject = projects.find((p) => p.completionPercent < 100);
  const recentProjects = projects.slice(0, 10);

  const [miniCharUrl, setMiniCharUrl] = useState<string>(welcomeArtwork.imageUrl || '');

  useEffect(() => {
    let active = true;
    resolveWelcomeArtworkUrl(welcomeArtwork).then((url) => {
      if (active && url) setMiniCharUrl(url);
    });
    return () => {
      active = false;
    };
  }, [welcomeArtwork]);

  const gameMenuTiles: Array<{
    id: string;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    bg: string;
    iconColor: string;
    onClick: () => void;
  }> = [
    {
      id: 'gallery',
      title: t.explorePictures,
      subtitle: `${ALL_BUILT_IN_PICTURES.length} ${t.hd3dLabel}`,
      icon: <Grid className="w-6 h-6" />,
      bg: 'bg-sky-100 dark:bg-sky-900/40',
      iconColor: 'text-sky-600 dark:text-sky-300',
      onClick: () => onNavigate('gallery'),
    },
    {
      id: 'photo-art',
      title: t.createFromPhoto,
      subtitle: t.photoToArtSub,
      icon: <Camera className="w-6 h-6" />,
      bg: 'bg-amber-100 dark:bg-amber-900/40',
      iconColor: 'text-amber-600 dark:text-amber-300',
      onClick: () => onNavigate('photos', 'studio'),
    },
    {
      id: 'creations',
      title: t.viewCreations,
      subtitle: `${projects.length} ${t.projectsSaved}`,
      icon: <FolderHeart className="w-6 h-6" />,
      bg: 'bg-emerald-100 dark:bg-emerald-900/40',
      iconColor: 'text-emerald-600 dark:text-emerald-300',
      onClick: () => onNavigate('creations'),
    },
    {
      id: 'my-photos',
      title: t.myPhotos,
      subtitle: `${importedPhotoCount} ${t.photosSaved}`,
      icon: <ImageIcon className="w-6 h-6" />,
      bg: 'bg-rose-100 dark:bg-rose-900/40',
      iconColor: 'text-rose-600 dark:text-rose-300',
      onClick: () => onNavigate('photos', 'originals'),
    },
    {
      id: 'challenges',
      title: t.dailyChallenges,
      subtitle: t.dailyChallengesSub,
      icon: <Trophy className="w-6 h-6" />,
      bg: 'bg-violet-100 dark:bg-violet-900/40',
      iconColor: 'text-violet-600 dark:text-violet-300',
      onClick: () => onNavigate('challenges', 'daily'),
    },
    {
      id: 'rewards',
      title: t.rewardsTitle,
      subtitle: t.rewardsSub,
      icon: <Award className="w-6 h-6" />,
      bg: 'bg-pink-100 dark:bg-pink-900/40',
      iconColor: 'text-pink-600 dark:text-pink-300',
      onClick: () => onNavigate('challenges', 'rewards'),
    },
  ];

  const unfinishedBuiltIn = unfinishedProject?.builtInId
    ? BUILT_IN_BY_ID[unfinishedProject.builtInId]
    : undefined;

  return (
    <div className="max-w-4xl mx-auto px-4 pt-3 pb-6 space-y-5 animate-screen-in">
      {/* Native Mobile Game Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <PrismLogo className="w-10 h-10 shrink-0" />
          <div className="min-w-0">
            <div className="font-display font-bold text-xl leading-none truncate">
              {t.appName}
            </div>
            <div className="text-[11px] font-semibold truncate mt-0.5" style={{ color: 'var(--cj-muted)' }}>
              {t.tagline}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              soundEngine.playClick();
              onNavigate('challenges', 'rewards');
            }}
            className="h-11 px-3.5 rounded-2xl border flex items-center gap-1.5 font-display font-bold text-sm tabular-nums shadow-xs active:scale-95 transition-transform"
            style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
            aria-label={t.totalStars}
          >
            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
            <span>{starsTotal}</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playClick();
              onNavigate('settings');
            }}
            className="w-11 h-11 rounded-2xl border flex items-center justify-center shadow-xs active:scale-95 transition-transform"
            style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
            aria-label={t.settings}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Welcome Greeting Banner with Small Rotating 3D Character */}
      <section
        className="rounded-3xl p-4 sm:p-5 border shadow-sm flex items-center justify-between gap-4"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="font-display font-bold text-xl sm:text-2xl leading-tight text-balance">
            {t.welcomeHeroTitle}
          </h1>
          <p className="text-xs sm:text-sm font-semibold" style={{ color: 'var(--cj-muted)' }}>
            {t.welcomeHeroSub}
          </p>
        </div>
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border shrink-0 shadow-sm bg-slate-900" style={{ borderColor: 'var(--cj-border)' }}>
          {miniCharUrl && (
            <img
              src={miniCharUrl}
              alt={language === 'ur' ? welcomeArtwork.titleUr : welcomeArtwork.title}
              className="w-full h-full object-cover object-top"
              referrerPolicy="no-referrer"
            />
          )}
        </div>
      </section>

      {/* Continue Playing Card (if unfinished project exists) */}
      {unfinishedProject && (
        <section
          className="rounded-3xl p-4 border shadow-sm flex items-center gap-4"
          style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
        >
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-white border border-slate-200 shrink-0">
            {unfinishedProject.thumbnailDataUrl ? (
              <img
                src={unfinishedProject.thumbnailDataUrl}
                alt={unfinishedProject.name}
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            ) : unfinishedBuiltIn ? (
              <PictureThumbnail picture={unfinishedBuiltIn} filledRegions={unfinishedProject.filledRegions} />
            ) : null}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--cj-accent)' }}>
                {t.continuePlaying}
              </div>
              <div className="font-display font-bold text-base sm:text-lg truncate">
                {unfinishedBuiltIn && language === 'ur' ? unfinishedBuiltIn.titleUr : unfinishedProject.name}
              </div>
              <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--cj-muted)' }}>
                {unfinishedProject.completionPercent}% {t.completePercent}
              </div>
            </div>

            <div className="h-2 w-full rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${unfinishedProject.completionPercent}%`,
                  backgroundColor: 'var(--cj-accent)',
                }}
              />
            </div>
          </div>

          <button
            onClick={() => {
              soundEngine.playClick();
              onResumeProject(unfinishedProject);
            }}
            className="shrink-0 h-11 px-4 rounded-2xl text-white font-display font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform whitespace-nowrap"
            style={{ backgroundColor: 'var(--cj-accent)' }}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{t.continuePlaying}</span>
          </button>
        </section>
      )}

      {/* Daily Artwork Featured Card */}
      <section
        className="rounded-3xl p-4 sm:p-5 border shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-4"
        style={{ backgroundColor: 'var(--cj-surface-alt)', borderColor: 'var(--cj-border)' }}
      >
        <div className="w-full sm:w-32 h-40 sm:h-32 rounded-2xl overflow-hidden bg-white border border-slate-200 shrink-0 shadow-xs">
          <PictureThumbnail
            picture={dailyPicture}
            filledRegions={dailyExisting?.filledRegions}
            previewColored={!dailyExisting}
          />
        </div>

        <div className="min-w-0 flex-1 flex flex-col justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.dailyColoring}</span>
            </div>
            <h2 className="font-display font-bold text-xl truncate mt-0.5">
              {language === 'ur' ? dailyPicture.titleUr : dailyPicture.title}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--cj-muted)' }}>
              {t.dailySub}
            </p>
          </div>

          <div>
            <button
              onClick={() => {
                soundEngine.playClick();
                if (dailyExisting) {
                  onResumeProject(dailyExisting);
                } else {
                  onStartBuiltIn(dailyPicture);
                }
              }}
              className="w-full sm:w-auto h-11 px-5 rounded-2xl text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform"
              style={{ backgroundColor: 'var(--cj-accent)' }}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{dailyExisting ? t.continuePlaying : t.startColoring}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main 2-Column Game Menu */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4">
        {gameMenuTiles.map((tile) => (
          <button
            key={tile.id}
            onClick={() => {
              soundEngine.playClick();
              tile.onClick();
            }}
            className="rounded-3xl p-4 border text-start shadow-xs transition-transform active:scale-[0.97] hover:-translate-y-0.5 flex flex-col justify-between gap-3 min-h-[116px]"
            style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
          >
            <div className={`w-12 h-12 rounded-2xl ${tile.bg} ${tile.iconColor} flex items-center justify-center shrink-0`}>
              {tile.icon}
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-base leading-snug truncate">
                {tile.title}
              </div>
              <div className="text-xs font-semibold truncate mt-0.5" style={{ color: 'var(--cj-muted)' }}>
                {tile.subtitle}
              </div>
            </div>
          </button>
        ))}
      </section>

      {/* Recently Played Horizontal Carousel */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg sm:text-xl">{t.recentlyPlayed}</h2>
          {recentProjects.length > 0 && (
            <button
              onClick={() => {
                soundEngine.playClick();
                onNavigate('creations');
              }}
              className="text-xs font-bold px-2 py-1"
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
          <div className="no-scrollbar flex items-stretch gap-3 overflow-x-auto pb-1">
            {recentProjects.map((proj) => {
              const bi = proj.builtInId ? BUILT_IN_BY_ID[proj.builtInId] : undefined;
              const isDone = proj.completionPercent >= 100;
              return (
                <button
                  key={proj.id}
                  onClick={() => {
                    soundEngine.playClick();
                    onResumeProject(proj);
                  }}
                  className="w-36 shrink-0 rounded-2xl p-2.5 border text-start transition-transform active:scale-95 flex flex-col"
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
                  <div className="font-display font-bold text-xs truncate">
                    {bi && language === 'ur' ? bi.titleUr : proj.name}
                  </div>
                  <div className="text-[11px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--cj-muted)' }}>
                    {proj.completionPercent}% · {isDone ? t.statusCompleted : t.statusInProgress}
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
