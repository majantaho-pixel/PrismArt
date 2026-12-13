import React, { useMemo, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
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

interface GalleryScreenProps {
  language: Language;
  projects: ProjectRecord[];
  onSelectPicture: (picture: BuiltInPicture, existingProject?: ProjectRecord) => void;
}

export const GalleryScreen: React.FC<GalleryScreenProps> = ({
  language,
  projects,
  onSelectPicture,
}) => {
  const t = TRANSLATIONS[language];
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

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
    return ALL_BUILT_IN_PICTURES.filter((pic) => {
      if (selectedCategory !== 'all' && pic.category !== selectedCategory) return false;
      if (difficultyFilter !== 'all' && pic.difficulty !== difficultyFilter) return false;
      if (q) {
        const matchEn = pic.title.toLowerCase().includes(q);
        const matchUr = pic.titleUr.includes(q);
        if (!matchEn && !matchUr) return false;
      }
      return true;
    });
  }, [selectedCategory, difficultyFilter, searchQuery]);

  const difficultyLabels: Record<DifficultyLevel, string> = {
    easy: t.easy,
    medium: t.medium,
    advanced: t.advanced,
  };

  const classicCategoryIds = useMemo(
    () => new Set(CLASSIC_CATEGORIES.map((c) => c.id)),
    [],
  );

  const renderPictureGrid = (pics: BuiltInPicture[]) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
      {pics.map((pic) => {
        const existing = projectByBuiltInId.get(pic.id);
        const isComplete = existing && existing.completionPercent >= 100;
        return (
          <button
            key={pic.id}
            onClick={() => {
              soundEngine.playClick();
              onSelectPicture(pic, existing);
            }}
            className="group rounded-3xl p-3 border text-start transition-transform hover:-translate-y-0.5 active:scale-98 flex flex-col"
            style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
          >
            <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-white border border-slate-200 mb-2.5">
              <PictureThumbnail
                picture={pic}
                filledRegions={existing?.filledRegions}
              />
              {isComplete && (
                <div className="absolute top-2 end-2 w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              )}
            </div>

            <div className="font-display font-bold text-sm truncate">
              {language === 'ur' ? pic.titleUr : pic.title}
            </div>

            <div className="text-xs mt-0.5 tabular-nums flex items-center gap-1.5" style={{ color: 'var(--cj-muted)' }}>
              <span>{difficultyLabels[pic.difficulty]}</span>
              <span aria-hidden="true">·</span>
              <span>
                {existing
                  ? `${existing.completionPercent}%`
                  : pic.kind === 'hd3d' || pic.kind === 'cgi3d'
                  ? t.hd3dLabel
                  : `${pic.regions.length} ${t.regionsLabel}`}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );

  const showGroupedSections = selectedCategory === 'all' && searchQuery.trim() === '';
  const classicPictures = useMemo(
    () => filteredPictures.filter((p) => classicCategoryIds.has(p.category)),
    [filteredPictures, classicCategoryIds],
  );
  const selectedCategoryMeta = CATEGORIES.find((c) => c.id === selectedCategory);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">{t.explorePictures}</h1>
          <p className="text-sm" style={{ color: 'var(--cj-muted)' }}>
            {filteredPictures.length} / {ALL_BUILT_IN_PICTURES.length}
          </p>
        </div>

        {/* Search + Difficulty Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 opacity-50" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full ps-9 pe-3 py-2 rounded-xl border text-sm outline-none"
              style={{
                backgroundColor: 'var(--cj-surface)',
                borderColor: 'var(--cj-border)',
                color: 'var(--cj-text)',
              }}
            />
          </div>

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
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  difficultyFilter === lvl ? 'bg-white text-slate-900 shadow-sm' : 'opacity-75'
                }`}
              >
                {lvl === 'all' ? t.allLevels : difficultyLabels[lvl]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="palette-scroll flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => {
            soundEngine.playClick();
            setSelectedCategory('all');
          }}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-colors whitespace-nowrap border ${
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
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors whitespace-nowrap border ${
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
                  className="w-5 h-5 rounded-md object-cover shrink-0"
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
        <div className="space-y-8">
          {/* 3 Separate New Collections (25 Pictures Each, Distinct Category Thumbnails) */}
          {EXPANDED_CATEGORIES.map((cat) => {
            const catPics = filteredPictures.filter((p) => p.category === cat.id);
            if (catPics.length === 0) return null;
            return (
              <section key={cat.id} className="space-y-3.5">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedCategory(cat.id);
                  }}
                  className="w-full rounded-3xl p-3.5 sm:p-4 border text-start flex items-center gap-4 transition-transform hover:-translate-y-0.5"
                  style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
                >
                  {cat.thumbnailUrl && (
                    <div className="w-16 h-12 sm:w-20 sm:h-15 rounded-2xl overflow-hidden border border-slate-200 shrink-0 bg-white">
                      <img
                        src={cat.thumbnailUrl}
                        alt={language === 'ur' ? cat.nameUr : cat.nameEn}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display font-bold text-lg sm:text-xl truncate">
                      {language === 'ur' ? cat.nameUr : cat.nameEn}
                    </h2>
                    <div className="text-xs font-semibold tabular-nums mt-0.5" style={{ color: 'var(--cj-muted)' }}>
                      {catPics.length} {t.hd3dLabel}
                    </div>
                  </div>
                </button>
                {renderPictureGrid(catPics)}
              </section>
            );
          })}

          {/* Preserved Classic 50 Collection (Separate Section) */}
          {classicPictures.length > 0 && (
            <section className="space-y-3.5 pt-2 border-t" style={{ borderColor: 'var(--cj-border)' }}>
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg sm:text-xl">
                  {t.classicCollection} ({classicPictures.length})
                </h2>
              </div>
              {renderPictureGrid(classicPictures)}
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {selectedCategoryMeta && selectedCategoryMeta.thumbnailUrl && (
            <div
              className="rounded-3xl p-3.5 sm:p-4 border flex items-center gap-4"
              style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
            >
              <div className="w-16 h-12 sm:w-20 sm:h-15 rounded-2xl overflow-hidden border border-slate-200 shrink-0 bg-white">
                <img
                  src={selectedCategoryMeta.thumbnailUrl}
                  alt={language === 'ur' ? selectedCategoryMeta.nameUr : selectedCategoryMeta.nameEn}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-display font-bold text-lg sm:text-xl truncate">
                  {language === 'ur' ? selectedCategoryMeta.nameUr : selectedCategoryMeta.nameEn}
                </h2>
                <div className="text-xs font-semibold tabular-nums mt-0.5" style={{ color: 'var(--cj-muted)' }}>
                  {filteredPictures.length} {t.hd3dLabel}
                </div>
              </div>
            </div>
          )}
          {renderPictureGrid(filteredPictures)}
        </div>
      )}
    </div>
  );
};
