import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Heart, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import {
  ALL_BUILT_IN_PICTURES,
  CATEGORIES,
  CLASSIC_CATEGORIES,
  EXPANDED_CATEGORIES,
} from '@/src/data/pictures';
import { Language, TRANSLATIONS } from '@/src/i18n/translations';
import { BuiltInPicture, CategoryId, DifficultyLevel, ProjectRecord } from '@/src/types/coloring';
import { soundEngine } from '@/src/utils/audio';
import { PictureThumbnail } from './PictureThumbnail';

type GalleryStatusFilter = 'all' | 'newest' | 'recent' | 'progress' | 'completed' | 'favourites';

interface GalleryScreenProps {
  language: Language;
  projects: ProjectRecord[];
  favoriteIds: string[];
  onToggleFavorite: (pictureId: string) => void;
  onSelectPicture: (picture: BuiltInPicture, existingProject?: ProjectRecord) => void;
  onBack?: () => void;
}

export const GalleryScreen: React.FC<GalleryScreenProps> = ({
  language,
  projects,
  favoriteIds,
  onToggleFavorite,
  onSelectPicture,
  onBack,
}) => {
  const t = TRANSLATIONS[language];
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<GalleryStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showFilterSheet, setShowFilterSheet] = useState(false);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const projectByBuiltInId = useMemo(() => {
    const map = new Map<string, ProjectRecord>();
    for (const p of projects) {
      if (p.builtInId && !map.has(p.builtInId)) {
        map.set(p.builtInId, p);
      }
    }
    return map;
  }, [projects]);

  const filteredPictures = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = ALL_BUILT_IN_PICTURES.filter((pic) => {
      if (selectedCategory !== 'all' && pic.category !== selectedCategory) return false;
      if (difficultyFilter !== 'all' && pic.difficulty !== difficultyFilter) return false;
      if (q) {
        const matchEn = pic.title.toLowerCase().includes(q);
        const matchUr = pic.titleUr.includes(q);
        if (!matchEn && !matchUr) return false;
      }

      const existing = projectByBuiltInId.get(pic.id);
      if (statusFilter === 'recent') return Boolean(existing);
      if (statusFilter === 'progress') return Boolean(existing && existing.completionPercent < 100);
      if (statusFilter === 'completed') return Boolean(existing && existing.completionPercent >= 100);
      if (statusFilter === 'favourites') return favoriteSet.has(pic.id);
      return true;
    });

    if (statusFilter === 'newest') {
      list = [...list].reverse();
    } else if (statusFilter === 'recent') {
      list = [...list].sort((a, b) => {
        const ta = projectByBuiltInId.get(a.id)?.updatedAt ?? 0;
        const tb = projectByBuiltInId.get(b.id)?.updatedAt ?? 0;
        return tb - ta;
      });
    }

    return list;
  }, [selectedCategory, difficultyFilter, statusFilter, searchQuery, projectByBuiltInId, favoriteSet]);

  const difficultyLabels: Record<DifficultyLevel, string> = {
    easy: t.easy,
    medium: t.medium,
    advanced: t.advanced,
  };

  const classicCategoryIds = useMemo(
    () => new Set(CLASSIC_CATEGORIES.map((c) => c.id)),
    [],
  );

  const statusChips: Array<{ id: GalleryStatusFilter; label: string }> = [
    { id: 'all', label: t.filterAll },
    { id: 'newest', label: t.filterNewest },
    { id: 'recent', label: t.filterRecent },
    { id: 'progress', label: t.filterInProgress },
    { id: 'completed', label: t.filterCompleted },
    { id: 'favourites', label: t.filterFavourites },
  ];

  const renderPictureGrid = (pics: BuiltInPicture[]) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
      {pics.map((pic) => {
        const existing = projectByBuiltInId.get(pic.id);
        const isComplete = existing && existing.completionPercent >= 100;
        const isFav = favoriteSet.has(pic.id);

        return (
          <div
            key={pic.id}
            className="rounded-3xl p-2.5 sm:p-3 border flex flex-col shadow-xs transition-transform hover:-translate-y-0.5"
            style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
          >
            <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-white border border-slate-200 mb-2">
              <button
                onClick={() => {
                  soundEngine.playClick();
                  onSelectPicture(pic, existing);
                }}
                className="w-full h-full block active:scale-[0.98] transition-transform"
                aria-label={language === 'ur' ? pic.titleUr : pic.title}
              >
                <PictureThumbnail picture={pic} filledRegions={existing?.filledRegions} />
              </button>

              {isComplete && (
                <div className="pointer-events-none absolute top-2 start-2 w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              )}

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  soundEngine.playClick();
                  onToggleFavorite(pic.id);
                }}
                aria-label={t.filterFavourites}
                className="absolute top-1.5 end-1.5 w-9 h-9 rounded-full bg-white/90 dark:bg-slate-900/85 shadow-sm flex items-center justify-center active:scale-90 transition-transform"
              >
                <Heart
                  className={`w-4 h-4 ${
                    isFav ? 'fill-rose-500 text-rose-500' : 'text-slate-500'
                  }`}
                />
              </button>
            </div>

            <button
              onClick={() => {
                soundEngine.playClick();
                onSelectPicture(pic, existing);
              }}
              className="text-start min-w-0"
            >
              <div className="font-display font-bold text-sm truncate">
                {language === 'ur' ? pic.titleUr : pic.title}
              </div>

              <div
                className="text-xs mt-0.5 tabular-nums flex items-center justify-between gap-1.5"
                style={{ color: 'var(--cj-muted)' }}
              >
                <span className="truncate">
                  {difficultyLabels[pic.difficulty]} ·{' '}
                  {existing
                    ? existing.completionPercent >= 100
                      ? t.statusCompleted
                      : `${existing.completionPercent}%`
                    : t.hd3dLabel}
                </span>
                {existing && existing.starsEarned > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold shrink-0">
                    <Star className="w-3 h-3 fill-amber-400" />
                    {existing.starsEarned}
                  </span>
                )}
              </div>
            </button>
          </div>
        );
      })}
    </div>
  );

  const showGroupedSections =
    selectedCategory === 'all' &&
    searchQuery.trim() === '' &&
    statusFilter === 'all' &&
    difficultyFilter === 'all';

  const classicPictures = useMemo(
    () => filteredPictures.filter((p) => classicCategoryIds.has(p.category)),
    [filteredPictures, classicCategoryIds],
  );
  const selectedCategoryMeta = CATEGORIES.find((c) => c.id === selectedCategory);

  return (
    <div className="max-w-5xl mx-auto px-4 pt-3 pb-6 space-y-4 animate-screen-in">
      {/* Native Game Top Area */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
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
          )}
          <div className="min-w-0">
            <h1 className="font-display font-bold text-xl sm:text-2xl truncate">{t.gallery}</h1>
            <p className="text-xs font-semibold tabular-nums" style={{ color: 'var(--cj-muted)' }}>
              {filteredPictures.length} / {ALL_BUILT_IN_PICTURES.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              soundEngine.playClick();
              setShowSearch((v) => !v);
            }}
            className="w-11 h-11 rounded-2xl border flex items-center justify-center active:scale-95 transition-transform"
            style={
              showSearch
                ? { backgroundColor: 'var(--cj-accent)', borderColor: 'transparent', color: '#FFFFFF' }
                : { backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }
            }
            aria-label={t.searchPlaceholder}
          >
            <Search className="w-5 h-5" />
          </button>

          <button
            onClick={() => {
              soundEngine.playClick();
              setShowFilterSheet((v) => !v);
            }}
            className="w-11 h-11 rounded-2xl border flex items-center justify-center active:scale-95 transition-transform"
            style={
              showFilterSheet || difficultyFilter !== 'all'
                ? { backgroundColor: 'var(--cj-accent)', borderColor: 'transparent', color: '#FFFFFF' }
                : { backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }
            }
            aria-label={t.difficulty}
          >
            <SlidersHorizontal className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Expandable Search Input */}
      {showSearch && (
        <div className="relative">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3.5 opacity-50" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full h-11 ps-10 pe-10 rounded-2xl border text-sm outline-none"
            style={{
              backgroundColor: 'var(--cj-surface)',
              borderColor: 'var(--cj-border)',
              color: 'var(--cj-text)',
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute top-1/2 -translate-y-1/2 end-2 w-8 h-8 rounded-full flex items-center justify-center opacity-70"
              aria-label={t.cancel}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Expandable Difficulty Filter Bar */}
      {showFilterSheet && (
        <div
          className="rounded-2xl p-3 border flex flex-wrap items-center justify-between gap-2"
          style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
        >
          <span className="text-xs font-bold px-1" style={{ color: 'var(--cj-muted)' }}>
            {t.difficulty}
          </span>
          <div
            className="flex items-center p-1 rounded-xl"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
            {(['all', 'easy', 'medium', 'advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => {
                  soundEngine.playClick();
                  setDifficultyFilter(lvl);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  difficultyFilter === lvl ? 'bg-white text-slate-900 shadow-sm' : 'opacity-75'
                }`}
              >
                {lvl === 'all' ? t.allLevels : difficultyLabels[lvl]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Status Filter Row (All / Newest / Recently Played / In Progress / Completed / Favourites) */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {statusChips.map((chip) => {
          const active = statusFilter === chip.id;
          return (
            <button
              key={chip.id}
              onClick={() => {
                soundEngine.playClick();
                setStatusFilter(chip.id);
              }}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition-colors border ${
                active ? 'text-white border-transparent' : ''
              }`}
              style={
                active
                  ? { backgroundColor: 'var(--cj-accent)' }
                  : {
                      backgroundColor: 'var(--cj-surface)',
                      borderColor: 'var(--cj-border)',
                      color: 'var(--cj-text)',
                    }
              }
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Horizontal Category Tiles */}
      <div className="no-scrollbar flex items-center gap-2.5 overflow-x-auto pb-1">
        <button
          onClick={() => {
            soundEngine.playClick();
            setSelectedCategory('all');
          }}
          className={`h-11 px-4 rounded-2xl text-xs font-bold shrink-0 transition-colors whitespace-nowrap border ${
            selectedCategory === 'all' ? 'text-white border-transparent' : ''
          }`}
          style={
            selectedCategory === 'all'
              ? { backgroundColor: 'var(--cj-accent)' }
              : {
                  backgroundColor: 'var(--cj-surface)',
                  borderColor: 'var(--cj-border)',
                  color: 'var(--cj-text)',
                }
          }
        >
          {t.allCategories} ({ALL_BUILT_IN_PICTURES.length})
        </button>

        {CATEGORIES.map((cat) => {
          const count = ALL_BUILT_IN_PICTURES.filter((p) => p.category === cat.id).length;
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => {
                soundEngine.playClick();
                setSelectedCategory(cat.id);
              }}
              className={`h-11 inline-flex items-center gap-2 px-3 rounded-2xl text-xs font-bold shrink-0 transition-colors whitespace-nowrap border ${
                active ? 'text-white border-transparent' : ''
              }`}
              style={
                active
                  ? { backgroundColor: cat.accent }
                  : {
                      backgroundColor: 'var(--cj-surface)',
                      borderColor: 'var(--cj-border)',
                      color: 'var(--cj-text)',
                    }
              }
            >
              {cat.thumbnailUrl && (
                <img
                  src={cat.thumbnailUrl}
                  alt=""
                  className="w-7 h-7 rounded-xl object-cover shrink-0"
                  referrerPolicy="no-referrer"
                />
              )}
              <span>
                {language === 'ur' ? cat.nameUr : cat.nameEn} ({count})
              </span>
            </button>
          );
        })}
      </div>

      {showGroupedSections ? (
        <div className="space-y-7">
          {EXPANDED_CATEGORIES.map((cat) => {
            const catPics = filteredPictures.filter((p) => p.category === cat.id);
            if (catPics.length === 0) return null;
            return (
              <section key={cat.id} className="space-y-3">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedCategory(cat.id);
                  }}
                  className="w-full rounded-3xl p-3 border text-start flex items-center gap-3.5 transition-transform active:scale-[0.99]"
                  style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
                >
                  {cat.thumbnailUrl && (
                    <div className="w-16 h-12 rounded-2xl overflow-hidden border border-slate-200 shrink-0 bg-white">
                      <img
                        src={cat.thumbnailUrl}
                        alt={language === 'ur' ? cat.nameUr : cat.nameEn}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display font-bold text-base sm:text-lg truncate">
                      {language === 'ur' ? cat.nameUr : cat.nameEn}
                    </h2>
                    <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--cj-muted)' }}>
                      {catPics.length} {t.hd3dLabel}
                    </div>
                  </div>
                </button>
                {renderPictureGrid(catPics)}
              </section>
            );
          })}

          {classicPictures.length > 0 && (
            <section className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--cj-border)' }}>
              <h2 className="font-display font-bold text-base sm:text-lg">
                {t.classicCollection} ({classicPictures.length})
              </h2>
              {renderPictureGrid(classicPictures)}
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {selectedCategoryMeta && selectedCategoryMeta.thumbnailUrl && (
            <div
              className="rounded-3xl p-3 border flex items-center gap-3.5"
              style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
            >
              <div className="w-16 h-12 rounded-2xl overflow-hidden border border-slate-200 shrink-0 bg-white">
                <img
                  src={selectedCategoryMeta.thumbnailUrl}
                  alt={language === 'ur' ? selectedCategoryMeta.nameUr : selectedCategoryMeta.nameEn}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display font-bold text-base sm:text-lg truncate">
                  {language === 'ur' ? selectedCategoryMeta.nameUr : selectedCategoryMeta.nameEn}
                </h2>
                <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--cj-muted)' }}>
                  {filteredPictures.length} {t.hd3dLabel}
                </div>
              </div>
            </div>
          )}

          {filteredPictures.length === 0 ? (
            <div
              className="rounded-3xl p-8 border text-center text-sm"
              style={{
                backgroundColor: 'var(--cj-surface)',
                borderColor: 'var(--cj-border)',
                color: 'var(--cj-muted)',
              }}
            >
              {t.noRecent}
            </div>
          ) : (
            renderPictureGrid(filteredPictures)
          )}
        </div>
      )}
    </div>
  );
};
