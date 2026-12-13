import React, { useMemo, useState } from 'react';
import { Copy, Download, Edit3, Play, Share2, Star, Trash2 } from 'lucide-react';
import { BUILT_IN_BY_ID } from '@/src/data/pictures';
import { Language, TRANSLATIONS } from '@/src/i18n/translations';
import { ProjectRecord } from '@/src/types/coloring';
import { soundEngine } from '@/src/utils/audio';
import { downloadOrSharePng, exportProjectPngDataUrl } from '@/src/utils/exportShare';
import { PictureThumbnail } from './PictureThumbnail';

interface CreationsScreenProps {
  language: Language;
  projects: ProjectRecord[];
  onResumeProject: (project: ProjectRecord) => void;
  onRenameProject: (id: string, newName: string) => void;
  onDuplicateProject: (project: ProjectRecord) => void;
  onDeleteProject: (id: string) => void;
}

export const CreationsScreen: React.FC<CreationsScreenProps> = ({
  language,
  projects,
  onResumeProject,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
}) => {
  const t = TRANSLATIONS[language];
  const [filter, setFilter] = useState<'all' | 'progress' | 'completed' | 'photos'>('all');
  const [renameTarget, setRenameTarget] = useState<ProjectRecord | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (filter === 'progress') return p.completionPercent < 100;
      if (filter === 'completed') return p.completionPercent >= 100;
      if (filter === 'photos') return p.sourceType === 'photo';
      return true;
    });
  }, [projects, filter]);

  const handleExport = async (project: ProjectRecord, shareMode: boolean) => {
    soundEngine.playClick();
    const pngUrl = await exportProjectPngDataUrl(project, true);
    if (pngUrl) {
      await downloadOrSharePng(pngUrl, project.name, shareMode);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 pt-3 pb-6 space-y-4 animate-screen-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="font-display text-xl sm:text-2xl font-bold">{t.myCreations}</h1>

        <div
          className="no-scrollbar flex items-center p-1 rounded-2xl overflow-x-auto"
          style={{ backgroundColor: 'var(--cj-surface-alt)' }}
        >
          {(
            [
              ['all', t.filterAll],
              ['progress', t.filterInProgress],
              ['completed', t.filterCompleted],
              ['photos', t.filterPhotos],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => {
                soundEngine.playClick();
                setFilter(key);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                filter === key ? 'bg-white text-slate-900 shadow-sm' : 'opacity-75'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className="rounded-3xl p-10 border text-center text-sm"
          style={{
            backgroundColor: 'var(--cj-surface)',
            borderColor: 'var(--cj-border)',
            color: 'var(--cj-muted)',
          }}
        >
          {t.noCreations}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((proj) => {
            const bi = proj.builtInId ? BUILT_IN_BY_ID[proj.builtInId] : undefined;
            const dateStr = new Date(proj.updatedAt).toLocaleDateString();
            const isComplete = proj.completionPercent >= 100;
            return (
              <div
                key={proj.id}
                className="rounded-3xl p-4 border flex flex-col gap-3 shadow-xs"
                style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
              >
                <div className="flex items-center gap-3.5">
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      onResumeProject(proj);
                    }}
                    className="w-24 h-24 rounded-2xl overflow-hidden bg-white border border-slate-200 shrink-0 active:scale-95 transition-transform"
                  >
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
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="font-display font-bold text-base truncate">
                      {bi && language === 'ur' ? bi.titleUr : proj.name}
                    </div>
                    <div className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--cj-muted)' }}>
                      <span>{dateStr}</span>
                      <span className="mx-1.5">·</span>
                      <span>
                        {proj.completionPercent}% · {isComplete ? t.statusCompleted : t.statusInProgress}
                      </span>
                    </div>

                    {proj.starsEarned > 0 && (
                      <div className="flex items-center gap-1 mt-1.5">
                        {[1, 2, 3].map((idx) => (
                          <Star
                            key={idx}
                            className={`w-4 h-4 ${
                              idx <= proj.starsEarned
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                    )}

                    <div className="mt-2 h-2 w-full rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${proj.completionPercent}%`,
                          backgroundColor: isComplete ? '#10B981' : 'var(--cj-accent)',
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1.5 pt-1">
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      onResumeProject(proj);
                    }}
                    className="flex-1 h-11 inline-flex items-center justify-center gap-1.5 px-3 rounded-2xl text-xs font-bold text-white active:scale-95 transition-transform"
                    style={{ backgroundColor: 'var(--cj-accent)' }}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span className="truncate">{isComplete ? t.openProject : t.resume}</span>
                  </button>

                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      setRenameTarget(proj);
                      setRenameDraft(proj.name);
                    }}
                    aria-label={t.rename}
                    title={t.rename}
                    className="w-11 h-11 rounded-2xl flex items-center justify-center active:scale-95 transition-transform"
                    style={{ backgroundColor: 'var(--cj-surface-alt)' }}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      onDuplicateProject(proj);
                    }}
                    aria-label={t.duplicate}
                    title={t.duplicate}
                    className="w-11 h-11 rounded-2xl flex items-center justify-center active:scale-95 transition-transform"
                    style={{ backgroundColor: 'var(--cj-surface-alt)' }}
                  >
                    <Copy className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleExport(proj, false)}
                    aria-label={t.exportPng}
                    title={t.exportPng}
                    className="w-11 h-11 rounded-2xl flex items-center justify-center active:scale-95 transition-transform"
                    style={{ backgroundColor: 'var(--cj-surface-alt)' }}
                  >
                    <Download className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleExport(proj, true)}
                    aria-label={t.shareArt}
                    title={t.shareArt}
                    className="w-11 h-11 rounded-2xl flex items-center justify-center active:scale-95 transition-transform"
                    style={{ backgroundColor: 'var(--cj-surface-alt)' }}
                  >
                    <Share2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      setDeleteTargetId(proj.id);
                    }}
                    aria-label={t.delete}
                    title={t.delete}
                    className="w-11 h-11 rounded-2xl flex items-center justify-center text-rose-500 active:scale-95 transition-transform"
                    style={{ backgroundColor: 'var(--cj-surface-alt)' }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Rename Modal */}
      {renameTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div
            className="w-full max-w-sm rounded-3xl p-6 shadow-xl border"
            style={{
              backgroundColor: 'var(--cj-surface)',
              borderColor: 'var(--cj-border)',
              color: 'var(--cj-text)',
            }}
          >
            <h3 className="font-display font-bold text-lg">{t.rename}</h3>
            <input
              type="text"
              value={renameDraft}
              onChange={(e) => setRenameDraft(e.target.value)}
              className="mt-3 w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
              style={{
                backgroundColor: 'var(--cj-surface-alt)',
                borderColor: 'var(--cj-border)',
                color: 'var(--cj-text)',
              }}
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                onClick={() => setRenameTarget(null)}
                className="px-4 py-2.5 rounded-xl text-sm font-bold"
                style={{ backgroundColor: 'var(--cj-surface-alt)' }}
              >
                {t.cancel}
              </button>
              <button
                onClick={() => {
                  const trimmed = renameDraft.trim();
                  if (trimmed) onRenameProject(renameTarget.id, trimmed);
                  setRenameTarget(null);
                }}
                className="px-4 py-2.5 rounded-xl text-sm font-bold text-white"
                style={{ backgroundColor: 'var(--cj-accent)' }}
              >
                {t.confirm.split(',')[0]}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTargetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div
            className="w-full max-w-sm rounded-3xl p-6 shadow-xl border"
            style={{
              backgroundColor: 'var(--cj-surface)',
              borderColor: 'var(--cj-border)',
              color: 'var(--cj-text)',
            }}
          >
            <h3 className="font-display font-bold text-lg">{t.delete}</h3>
            <p className="text-sm mt-2" style={{ color: 'var(--cj-muted)' }}>
              {t.confirmDelete}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setDeleteTargetId(null)}
                className="px-4 py-2.5 rounded-xl text-sm font-bold"
                style={{ backgroundColor: 'var(--cj-surface-alt)' }}
              >
                {t.cancel}
              </button>
              <button
                onClick={() => {
                  onDeleteProject(deleteTargetId);
                  setDeleteTargetId(null);
                }}
                className="px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-rose-500 hover:bg-rose-600"
              >
                {t.delete}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
