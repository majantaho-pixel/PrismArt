import React, { useMemo, useState } from 'react';
import { ArrowLeft, Award, Camera, CheckCircle2, Crown, Heart, Lock, Palette, Star, Trophy } from 'lucide-react';
import { BUILT_IN_BY_ID } from '@/src/data/pictures';
import { Language, TRANSLATIONS } from '@/src/i18n/translations';
import { AppSettings, ProjectRecord } from '@/src/types/coloring';
import { soundEngine } from '@/src/utils/audio';

interface ChallengesRewardsScreenProps {
  language: Language;
  initialTab?: 'daily' | 'rewards';
  settings: AppSettings;
  projects: ProjectRecord[];
  onClaimDailyChallenge: (challengeId: string, starReward: number) => void;
  onBack: () => void;
}

export function getTodayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const ChallengesRewardsScreen: React.FC<ChallengesRewardsScreenProps> = ({
  language,
  initialTab = 'daily',
  settings,
  projects,
  onClaimDailyChallenge,
  onBack,
}) => {
  const t = TRANSLATIONS[language];
  const [tab, setTab] = useState<'daily' | 'rewards'>(initialTab);
  const todayKey = getTodayDateKey();

  const completedProjects = useMemo(
    () => projects.filter((p) => p.completionPercent >= 100),
    [projects],
  );

  const completedTodayCount = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const ts = startOfDay.getTime();
    return completedProjects.filter((p) => (p.completedAt || p.updatedAt) >= ts).length;
  }, [completedProjects]);

  const dailyRegionsDone =
    settings.dailyRegionsDate === todayKey ? settings.dailyRegionsCount : 0;

  const hasCompletedAnimal = useMemo(
    () =>
      completedProjects.some((p) => {
        const cat = p.category || (p.builtInId ? BUILT_IN_BY_ID[p.builtInId]?.category : undefined);
        return cat === 'animals' || cat === 'birds' || cat === 'storybook_adventures';
      }),
    [completedProjects],
  );

  const hasCompletedPrincess = useMemo(
    () =>
      completedProjects.some((p) => {
        const cat = p.category || (p.builtInId ? BUILT_IN_BY_ID[p.builtInId]?.category : undefined);
        return cat === 'princesses' || cat === 'royal_fantasy';
      }),
    [completedProjects],
  );

  const claimedToday = settings.claimedDailyChallenges[todayKey] || [];

  const challenges = [
    {
      id: 'daily_regions_20',
      titleEn: 'Color 20 Regions Today',
      titleUr: 'آج 20 حصوں میں رنگ بھریں',
      progress: Math.min(20, dailyRegionsDone),
      target: 20,
      reward: 3,
      icon: <Palette className="w-5 h-5" />,
      color: 'bg-sky-100 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300',
    },
    {
      id: 'daily_complete_1',
      titleEn: 'Complete 1 Artwork Today',
      titleUr: 'آج 1 تصویر مکمل کریں',
      progress: Math.min(1, completedTodayCount),
      target: 1,
      reward: 5,
      icon: <Trophy className="w-5 h-5" />,
      color: 'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300',
    },
    {
      id: 'milestone_animal',
      titleEn: 'Finish an Animal Artwork',
      titleUr: 'جانور کی ایک تصویر مکمل کریں',
      progress: hasCompletedAnimal ? 1 : 0,
      target: 1,
      reward: 4,
      icon: <Heart className="w-5 h-5" />,
      color: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300',
    },
    {
      id: 'milestone_princess',
      titleEn: 'Complete a Princess Artwork',
      titleUr: 'شہزادی کی ایک تصویر مکمل کریں',
      progress: hasCompletedPrincess ? 1 : 0,
      target: 1,
      reward: 4,
      icon: <Crown className="w-5 h-5" />,
      color: 'bg-pink-100 text-pink-600 dark:bg-pink-900/40 dark:text-pink-300',
    },
  ];

  const photoProjectsCount = useMemo(
    () => projects.filter((p) => p.sourceType === 'photo').length,
    [projects],
  );

  const badges = [
    {
      id: 'first_masterpiece',
      titleEn: 'First Masterpiece',
      titleUr: 'پہلا شاہکار',
      descEn: 'Complete 1 coloring artwork',
      descUr: '1 تصویر مکمل کریں',
      unlocked: completedProjects.length >= 1,
      icon: <Star className="w-6 h-6" />,
      accent: '#F59E0B',
    },
    {
      id: 'studio_artist',
      titleEn: 'Studio Artist',
      titleUr: 'اسٹوڈیو آرٹسٹ',
      descEn: 'Complete 5 coloring artworks',
      descUr: '5 تصاویر مکمل کریں',
      unlocked: completedProjects.length >= 5,
      icon: <Palette className="w-6 h-6" />,
      accent: '#8B5CF6',
    },
    {
      id: 'grand_painter',
      titleEn: 'Grand Painter',
      titleUr: 'ماہر مصور',
      descEn: 'Complete 15 coloring artworks',
      descUr: '15 تصاویر مکمل کریں',
      unlocked: completedProjects.length >= 15,
      icon: <Trophy className="w-6 h-6" />,
      accent: '#10B981',
    },
    {
      id: 'photo_creator',
      titleEn: 'Photo Magician',
      titleUr: 'فوٹو جادوگر',
      descEn: 'Create a Photo-to-3D coloring page',
      descUr: 'اپنی تصویر سے آرٹ بنائیں',
      unlocked: photoProjectsCount >= 1,
      icon: <Camera className="w-6 h-6" />,
      accent: '#0EA5E9',
    },
    {
      id: 'royal_collector',
      titleEn: 'Royal Collector',
      titleUr: 'شاہی کلکٹر',
      descEn: 'Finish a Princess or Royal Fantasy artwork',
      descUr: 'شہزادی کی تصویر مکمل کریں',
      unlocked: hasCompletedPrincess,
      icon: <Crown className="w-6 h-6" />,
      accent: '#EC4899',
    },
    {
      id: 'star_champion',
      titleEn: 'Star Champion',
      titleUr: 'ستاروں کا چیمپئن',
      descEn: 'Collect 25 stars total',
      descUr: 'کل 25 ستارے جمع کریں',
      unlocked: settings.starsTotal >= 25,
      icon: <Award className="w-6 h-6" />,
      accent: '#F43F5E',
    },
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div className="max-w-4xl mx-auto px-4 pt-3 pb-6 space-y-5 animate-screen-in">
      {/* Mobile Game Subscreen Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              soundEngine.playClick();
              onBack();
            }}
            className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 active:scale-95 transition-transform"
            style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
            aria-label={t.back}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display font-bold text-xl sm:text-2xl">
            {tab === 'daily' ? t.dailyChallenges : t.rewardsTitle}
          </h1>
        </div>

        <div
          className="h-11 px-3.5 rounded-2xl border flex items-center gap-1.5 font-display font-bold text-sm tabular-nums"
          style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
        >
          <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
          <span>{settings.starsTotal}</span>
        </div>
      </div>

      {/* Tab Switcher */}
      <div
        className="grid grid-cols-2 p-1 rounded-2xl"
        style={{ backgroundColor: 'var(--cj-surface-alt)' }}
      >
        <button
          onClick={() => {
            soundEngine.playClick();
            setTab('daily');
          }}
          className={`h-11 rounded-xl font-display font-bold text-sm transition-colors ${
            tab === 'daily' ? 'bg-white text-slate-900 shadow-sm' : 'opacity-75'
          }`}
        >
          {t.dailyChallenges}
        </button>
        <button
          onClick={() => {
            soundEngine.playClick();
            setTab('rewards');
          }}
          className={`h-11 rounded-xl font-display font-bold text-sm transition-colors ${
            tab === 'rewards' ? 'bg-white text-slate-900 shadow-sm' : 'opacity-75'
          }`}
        >
          {t.rewardsTitle}
        </button>
      </div>

      {tab === 'daily' ? (
        <div className="space-y-3">
          {challenges.map((ch) => {
            const isMet = ch.progress >= ch.target;
            const isClaimed = claimedToday.includes(ch.id);
            const pct = Math.min(100, Math.round((ch.progress / ch.target) * 100));

            return (
              <div
                key={ch.id}
                className="rounded-3xl p-4 border shadow-xs flex items-center gap-3.5"
                style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
              >
                <div className={`w-12 h-12 rounded-2xl ${ch.color} flex items-center justify-center shrink-0`}>
                  {ch.icon}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="font-display font-bold text-sm sm:text-base truncate">
                    {language === 'ur' ? ch.titleUr : ch.titleEn}
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold tabular-nums" style={{ color: 'var(--cj-muted)' }}>
                    <span>
                      {ch.progress} / {ch.target}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                      +{ch.reward} <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isMet ? '#10B981' : 'var(--cj-accent)',
                      }}
                    />
                  </div>
                </div>

                {isClaimed ? (
                  <div className="shrink-0 px-3 py-2 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.claimed}</span>
                  </div>
                ) : (
                  <button
                    disabled={!isMet}
                    onClick={() => {
                      soundEngine.playComplete();
                      onClaimDailyChallenge(ch.id, ch.reward);
                    }}
                    className={`shrink-0 h-11 px-4 rounded-2xl text-xs font-bold transition-transform active:scale-95 ${
                      isMet
                        ? 'text-white shadow-sm'
                        : 'opacity-45 cursor-not-allowed bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                    style={isMet ? { backgroundColor: 'var(--cj-accent)' } : undefined}
                  >
                    {t.claimReward}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Star & Milestone Summary */}
          <div
            className="rounded-3xl p-4 border shadow-xs grid grid-cols-3 gap-3 text-center"
            style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
          >
            <div>
              <div className="font-display font-bold text-2xl tabular-nums text-amber-500">
                {settings.starsTotal}
              </div>
              <div className="text-xs font-semibold" style={{ color: 'var(--cj-muted)' }}>
                {t.totalStars}
              </div>
            </div>
            <div>
              <div className="font-display font-bold text-2xl tabular-nums text-emerald-500">
                {completedProjects.length}
              </div>
              <div className="text-xs font-semibold" style={{ color: 'var(--cj-muted)' }}>
                {t.statusCompleted}
              </div>
            </div>
            <div>
              <div className="font-display font-bold text-2xl tabular-nums" style={{ color: 'var(--cj-accent)' }}>
                {unlockedCount}/{badges.length}
              </div>
              <div className="text-xs font-semibold" style={{ color: 'var(--cj-muted)' }}>
                {t.rewardsTitle}
              </div>
            </div>
          </div>

          {/* Achievement Badges Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-3xl p-4 border flex flex-col items-center text-center gap-2.5 transition-opacity ${
                  badge.unlocked ? 'shadow-xs' : 'opacity-65'
                }`}
                style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
              >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-sm"
                  style={{
                    backgroundColor: badge.unlocked ? badge.accent : '#94A3B8',
                  }}
                >
                  {badge.unlocked ? badge.icon : <Lock className="w-5 h-5" />}
                </div>
                <div className="font-display font-bold text-sm leading-tight">
                  {language === 'ur' ? badge.titleUr : badge.titleEn}
                </div>
                <div className="text-xs leading-snug" style={{ color: 'var(--cj-muted)' }}>
                  {language === 'ur' ? badge.descUr : badge.descEn}
                </div>
                <div
                  className={`text-[11px] font-bold ${
                    badge.unlocked ? 'text-emerald-600 dark:text-emerald-400' : ''
                  }`}
                  style={!badge.unlocked ? { color: 'var(--cj-muted)' } : undefined}
                >
                  {badge.unlocked ? t.unlocked : t.locked}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
