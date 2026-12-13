import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera as CapCamera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import {
  AlertTriangle,
  Camera,
  Check,
  Clock,
  ImagePlus,
  Play,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { Language, TRANSLATIONS } from '@/src/i18n/translations';
import { DetailLevel, ImportedPhotoRecord, ProjectRecord } from '@/src/types/coloring';
import { soundEngine } from '@/src/utils/audio';
import { renderPhotoProjectToDataUrl } from '@/src/utils/exportShare';
import {
  getDefaultSettingsForDifficulty,
  loadAndResizeImageFile,
  PhotoProcessResult,
  PipelineStageName,
  processPhotoInWorker,
} from '@/src/utils/photoPipeline';

export type PhotoScreenTab = 'studio' | 'originals' | 'generated' | 'projects';

interface PhotoStudioScreenProps {
  language: Language;
  initialTab?: PhotoScreenTab;
  projects: ProjectRecord[];
  importedPhotos: ImportedPhotoRecord[];
  onSaveImportedPhoto: (record: ImportedPhotoRecord) => void;
  onDeleteImportedPhoto: (id: string) => void;
  onCreatePhotoProject: (project: ProjectRecord) => void;
  onResumeProject: (project: ProjectRecord) => void;
}

export const PhotoStudioScreen: React.FC<PhotoStudioScreenProps> = ({
  language,
  initialTab = 'studio',
  projects,
  importedPhotos,
  onSaveImportedPhoto,
  onDeleteImportedPhoto,
  onCreatePhotoProject,
  onResumeProject,
}) => {
  const t = TRANSLATIONS[language];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const activeCancelRef = useRef<(() => void) | null>(null);

  const [activeTab, setActiveTab] = useState<PhotoScreenTab>(initialTab);
  const [detailLevel, setDetailLevel] = useState<DetailLevel>('normal');
  const [colorCount, setColorCount] = useState<number>(16);

  // Selected source before/after preview
  const [pendingSource, setPendingSource] = useState<{
    id: string;
    name: string;
    originalUrl: string;
    file?: File;
  } | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [stageLabel, setStageLabel] = useState<string>('');
  const [livePreviewUrl, setLivePreviewUrl] = useState<string>('');
  const [generatedPreview, setGeneratedPreview] = useState<{
    result: PhotoProcessResult;
    blankPageUrl: string;
    name: string;
    sourcePhotoId: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    return () => {
      activeCancelRef.current?.();
    };
  }, []);

  const photoProjects = useMemo(
    () => projects.filter((p) => p.sourceType === 'photo'),
    [projects],
  );

  const generatedPhotos = useMemo(
    () => importedPhotos.filter((p) => Boolean(p.sketchPreviewUrl || p.generatedDataUrl)),
    [importedPhotos],
  );

  const runConversion = async (
    targetSource: File | string,
    name: string,
    sourcePhotoId: string,
    lvl: DetailLevel = detailLevel,
    colors: number = colorCount,
  ) => {
    activeCancelRef.current?.();
    setErrorMessage(null);
    setGeneratedPreview(null);
    setIsProcessing(true);
    setProgressPercent(8);
    setStageLabel(t.stageOriginal);

    const baseSettings = getDefaultSettingsForDifficulty(
      lvl === 'simple' ? 'easy' : lvl === 'normal' ? 'medium' : 'advanced',
      lvl,
    );
    const convSettings = { ...baseSettings, colorCount: colors };

    try {
      const prepared = await loadAndResizeImageFile(targetSource, lvl);
      setLivePreviewUrl(prepared.originalDataUrl);
      setProgressPercent(16);

      // Persist original photo into IndexedDB My Photos store
      const savedOrigRecord: ImportedPhotoRecord = {
        id: sourcePhotoId,
        name,
        createdAt: Date.now(),
        originalDataUrl: prepared.originalDataUrl,
      };
      onSaveImportedPhoto(savedOrigRecord);

      const { promise, cancel } = processPhotoInWorker(
        prepared,
        convSettings,
        (info: { stage: PipelineStageName; percent: number; previewUrl?: string }) => {
          setProgressPercent(info.percent);
          if (info.stage === 'enhancing' || info.stage === 'smoothing') {
            setStageLabel(t.stageEnhanced);
          } else if (info.stage === 'quantizing' || info.stage === 'segmenting') {
            setStageLabel(t.stageSegmented);
          } else {
            setStageLabel(t.stageSketch);
          }
          if (info.previewUrl) {
            setLivePreviewUrl(info.previewUrl);
          }
        },
      );
      activeCancelRef.current = cancel;

      const finalResult = await promise;
      setProgressPercent(100);

      const previewPhotoData = {
        width: finalResult.width,
        height: finalResult.height,
        regionMapBuffer: finalResult.regionMapBuffer.slice(0),
        outlineMaskBuffer: finalResult.outlineMaskBuffer.slice(0),
        palette: finalResult.palette,
        regions: finalResult.regions,
        originalDataUrl: finalResult.originalDataUrl,
        highResOriginalUrl: finalResult.highResOriginalUrl || finalResult.originalDataUrl,
        animatedDataUrl: finalResult.animatedDataUrl,
        settings: convSettings,
      };

      const blankPageUrl = renderPhotoProjectToDataUrl(previewPhotoData, {}, 0.75);

      onSaveImportedPhoto({
        ...savedOrigRecord,
        generatedDataUrl: finalResult.animatedDataUrl || finalResult.originalDataUrl,
        sketchPreviewUrl: blankPageUrl,
      });

      setGeneratedPreview({
        result: finalResult,
        blankPageUrl,
        name,
        sourcePhotoId,
      });
      setIsProcessing(false);
    } catch (err) {
      setIsProcessing(false);
      setErrorMessage(err instanceof Error ? err.message : 'Unable to convert this photo.');
    }
  };

  const handleSaveAndPlay = () => {
    if (!generatedPreview) return;
    soundEngine.playClick();
    const { result, blankPageUrl, name, sourcePhotoId } = generatedPreview;

    const photoData = {
      width: result.width,
      height: result.height,
      regionMapBuffer: result.regionMapBuffer.slice(0),
      outlineMaskBuffer: result.outlineMaskBuffer.slice(0),
      palette: result.palette,
      regions: result.regions,
      originalDataUrl: result.originalDataUrl,
      highResOriginalUrl: result.highResOriginalUrl || result.originalDataUrl,
      animatedDataUrl: result.animatedDataUrl,
      settings: {
        ...getDefaultSettingsForDifficulty(
          detailLevel === 'simple' ? 'easy' : detailLevel === 'normal' ? 'medium' : 'advanced',
          detailLevel,
        ),
        colorCount,
      },
    };

    const projectId = `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const project: ProjectRecord = {
      id: projectId,
      name,
      sourceType: 'photo',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      filledRegions: {},
      mode: 'number',
      selectedColorNumber: result.palette[0]?.number || 1,
      zoom: 1,
      panX: 0,
      panY: 0,
      completionPercent: 0,
      totalRegions: result.regions.length,
      starsEarned: 0,
      thumbnailDataUrl: blankPageUrl,
      photoData,
    };

    const orig = importedPhotos.find((p) => p.id === sourcePhotoId);
    if (orig) {
      onSaveImportedPhoto({ ...orig, projectId });
    }

    setGeneratedPreview(null);
    setPendingSource(null);
    onCreatePhotoProject(project);
  };

  const handleFileChosen = async (file: File | undefined) => {
    if (!file) return;
    soundEngine.playClick();
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'My Photo';
    const photoId = `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      const prepared = await loadAndResizeImageFile(file, detailLevel);
      setPendingSource({
        id: photoId,
        name: baseName,
        originalUrl: prepared.originalDataUrl,
        file,
      });
      setGeneratedPreview(null);
      setErrorMessage(null);
      setActiveTab('studio');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unsupported image file.');
    }
  };

  const handleCameraCapture = async () => {
    soundEngine.playClick();
    if (Capacitor.isNativePlatform()) {
      try {
        const photo = await CapCamera.getPhoto({
          quality: 90,
          allowEditing: false,
          resultType: CameraResultType.DataUrl,
          source: CameraSource.Camera,
        });
        if (photo.dataUrl) {
          const photoId = `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          const name = `Photo ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
          setPendingSource({ id: photoId, name, originalUrl: photo.dataUrl });
          setGeneratedPreview(null);
          setActiveTab('studio');
          return;
        }
      } catch {
        // Fallback below
      }
    }
    cameraInputRef.current?.click();
  };

  const tabs: Array<{ id: PhotoScreenTab; label: string }> = [
    { id: 'studio', label: t.photoTabStudio },
    { id: 'originals', label: t.photoTabOriginals },
    { id: 'generated', label: t.photoTabGenerated },
    { id: 'projects', label: t.photoTabProjects },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 pt-3 pb-6 space-y-4 animate-screen-in">
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          handleFileChosen(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handleFileChosen(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Top Title */}
      <div>
        <h1 className="font-display font-bold text-xl sm:text-2xl">{t.importPhotoTitle}</h1>
        <p className="text-xs sm:text-sm font-semibold mt-0.5" style={{ color: 'var(--cj-muted)' }}>
          {t.importPhotoSub}
        </p>
      </div>

      {/* Separate Tabs: Photo to Art / Original Photos / Generated Artwork / Coloring Projects */}
      <div
        className="no-scrollbar flex items-center p-1 rounded-2xl overflow-x-auto gap-1"
        style={{ backgroundColor: 'var(--cj-surface-alt)' }}
      >
        {tabs.map((tb) => (
          <button
            key={tb.id}
            onClick={() => {
              soundEngine.playClick();
              setActiveTab(tb.id);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
              activeTab === tb.id ? 'bg-white text-slate-900 shadow-sm' : 'opacity-75'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {activeTab === 'studio' && (
        <div className="space-y-4">
          {/* Illustrated Upload Card */}
          <section
            className="rounded-3xl p-5 sm:p-6 border shadow-xs text-center space-y-4"
            style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
          >
            {!pendingSource && !isProcessing && !generatedPreview && (
              <>
                <div className="w-16 h-16 rounded-3xl mx-auto bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300 flex items-center justify-center">
                  <ImagePlus className="w-8 h-8" />
                </div>

                <div className="space-y-1">
                  <div className="font-display font-bold text-lg">{t.importPhotoTitle}</div>
                  <p className="text-xs leading-relaxed max-w-md mx-auto" style={{ color: 'var(--cj-muted)' }}>
                    {t.importLocalNote}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    onClick={handleCameraCapture}
                    className="h-12 px-5 rounded-2xl font-display font-bold text-sm border inline-flex items-center gap-2 active:scale-95 transition-transform"
                    style={{
                      backgroundColor: 'var(--cj-surface-alt)',
                      borderColor: 'var(--cj-border)',
                      color: 'var(--cj-text)',
                    }}
                  >
                    <Camera className="w-4 h-4" />
                    <span>{t.takePhoto}</span>
                  </button>

                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      fileInputRef.current?.click();
                    }}
                    className="h-12 px-5 rounded-2xl text-white font-display font-bold text-sm inline-flex items-center gap-2 shadow-sm active:scale-95 transition-transform"
                    style={{ backgroundColor: 'var(--cj-accent)' }}
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>{t.chooseFromGallery}</span>
                  </button>

                  {importedPhotos.length > 0 && (
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setActiveTab('originals');
                      }}
                      className="h-12 px-4 rounded-2xl font-display font-bold text-sm border inline-flex items-center gap-2 active:scale-95 transition-transform"
                      style={{
                        backgroundColor: 'var(--cj-surface)',
                        borderColor: 'var(--cj-border)',
                        color: 'var(--cj-text)',
                      }}
                    >
                      <Clock className="w-4 h-4" />
                      <span>{t.recentPhotosBtn}</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px]" style={{ color: 'var(--cj-muted)' }}>
                  {t.supportedFormats}
                </p>
              </>
            )}

            {/* Imported Photo Preview + Processing Options + Live Generated Result */}
            {pendingSource && !isProcessing && (
              <div className="space-y-4 text-start">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Original Photo Preview */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold" style={{ color: 'var(--cj-muted)' }}>
                      {t.stageOriginal}
                    </div>
                    <div className="aspect-square rounded-2xl overflow-hidden border bg-white flex items-center justify-center" style={{ borderColor: 'var(--cj-border)' }}>
                      <img
                        src={pendingSource.originalUrl}
                        alt={pendingSource.name}
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </div>

                  {/* Generated Preview OR Options */}
                  {generatedPreview ? (
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        {t.previewGeneratedTitle} ({generatedPreview.result.regions.length} {t.regionsLabel} ·{' '}
                        {generatedPreview.result.palette.length} {t.colorsLabel})
                      </div>
                      <div className="aspect-square rounded-2xl overflow-hidden border bg-white flex items-center justify-center" style={{ borderColor: 'var(--cj-border)' }}>
                        <img
                          src={generatedPreview.blankPageUrl}
                          alt={generatedPreview.name}
                          className="w-full h-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4 flex flex-col justify-center">
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold">{t.detailLevel}</div>
                        <div className="grid grid-cols-3 p-1 rounded-xl" style={{ backgroundColor: 'var(--cj-surface-alt)' }}>
                          {(['simple', 'normal', 'detailed'] as const).map((lvl) => (
                            <button
                              key={lvl}
                              onClick={() => {
                                soundEngine.playClick();
                                setDetailLevel(lvl);
                              }}
                              className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                                detailLevel === lvl ? 'bg-white text-slate-900 shadow-sm' : 'opacity-70'
                              }`}
                            >
                              {lvl === 'simple' ? t.simple : lvl === 'normal' ? t.normal : t.detailed}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-xs font-bold">
                          {t.colorCountLabel}: <span className="tabular-nums">{colorCount}</span>
                        </div>
                        <div className="grid grid-cols-4 p-1 rounded-xl" style={{ backgroundColor: 'var(--cj-surface-alt)' }}>
                          {[8, 12, 16, 20].map((cnt) => (
                            <button
                              key={cnt}
                              onClick={() => {
                                soundEngine.playClick();
                                setColorCount(cnt);
                              }}
                              className={`py-2 rounded-lg text-xs font-bold tabular-nums transition-colors ${
                                colorCount === cnt ? 'bg-white text-slate-900 shadow-sm' : 'opacity-70'
                              }`}
                            >
                              {cnt}
                            </button>
                          ))}
                        </div>
                      </div>

                      <p className="text-xs leading-relaxed" style={{ color: 'var(--cj-muted)' }}>
                        {t.importLocalNote}
                      </p>
                    </div>
                  )}
                </div>

                {/* Controls when previewing vs before generating */}
                {generatedPreview ? (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setGeneratedPreview(null);
                      }}
                      className="h-11 px-4 rounded-2xl text-xs font-bold inline-flex items-center gap-1.5"
                      style={{ backgroundColor: 'var(--cj-surface-alt)' }}
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>{t.conversionSettings}</span>
                    </button>

                    <button
                      onClick={handleSaveAndPlay}
                      className="flex-1 sm:flex-initial h-12 px-6 rounded-2xl text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform"
                      style={{ backgroundColor: 'var(--cj-accent)' }}
                    >
                      <Check className="w-4 h-4" />
                      <span>{t.saveAndStartColoring}</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setPendingSource(null);
                        setGeneratedPreview(null);
                      }}
                      className="h-11 px-4 rounded-2xl text-xs font-bold"
                      style={{ backgroundColor: 'var(--cj-surface-alt)' }}
                    >
                      {t.cancel}
                    </button>

                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        runConversion(
                          pendingSource.file || pendingSource.originalUrl,
                          pendingSource.name,
                          pendingSource.id,
                          detailLevel,
                          colorCount,
                        );
                      }}
                      className="flex-1 sm:flex-initial h-12 px-6 rounded-2xl text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform"
                      style={{ backgroundColor: 'var(--cj-accent)' }}
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>{t.generatePreview}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Honest Local Processing Progress */}
            {isProcessing && (
              <div className="space-y-4 py-2">
                {livePreviewUrl && (
                  <div className="w-full max-w-xs mx-auto rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                    <img
                      src={livePreviewUrl}
                      alt={stageLabel}
                      className="w-full max-h-64 object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}

                <div className="max-w-sm mx-auto space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{stageLabel}</span>
                    <span className="tabular-nums">{progressPercent}%</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full rounded-full transition-all duration-150"
                      style={{ width: `${progressPercent}%`, backgroundColor: 'var(--cj-accent)' }}
                    />
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'originals' && (
        <section>
          {importedPhotos.length === 0 ? (
            <div
              className="rounded-3xl p-8 border text-center text-sm"
              style={{
                backgroundColor: 'var(--cj-surface)',
                borderColor: 'var(--cj-border)',
                color: 'var(--cj-muted)',
              }}
            >
              {t.noOriginalPhotos}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {importedPhotos.map((ph) => (
                <div
                  key={ph.id}
                  className="rounded-3xl p-3 border flex flex-col gap-2.5"
                  style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
                >
                  <div className="aspect-square rounded-2xl overflow-hidden bg-white border border-slate-200">
                    <img
                      src={ph.originalDataUrl}
                      alt={ph.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="font-display font-bold text-sm truncate">{ph.name}</div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setPendingSource({
                          id: ph.id,
                          name: ph.name,
                          originalUrl: ph.originalDataUrl,
                        });
                        setGeneratedPreview(null);
                        setActiveTab('studio');
                      }}
                      className="flex-1 h-10 px-2.5 rounded-xl text-xs font-bold text-white"
                      style={{ backgroundColor: 'var(--cj-accent)' }}
                    >
                      {t.reconvertPhoto}
                    </button>
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        onDeleteImportedPhoto(ph.id);
                      }}
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-rose-500"
                      style={{ backgroundColor: 'var(--cj-surface-alt)' }}
                      aria-label={t.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'generated' && (
        <section>
          {generatedPhotos.length === 0 ? (
            <div
              className="rounded-3xl p-8 border text-center text-sm"
              style={{
                backgroundColor: 'var(--cj-surface)',
                borderColor: 'var(--cj-border)',
                color: 'var(--cj-muted)',
              }}
            >
              {t.noGeneratedArt}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {generatedPhotos.map((ph) => {
                const linkedProj = ph.projectId
                  ? photoProjects.find((p) => p.id === ph.projectId)
                  : undefined;
                return (
                  <div
                    key={ph.id}
                    className="rounded-3xl p-3 border flex flex-col gap-2.5"
                    style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
                  >
                    <div className="aspect-square rounded-2xl overflow-hidden bg-white border border-slate-200">
                      <img
                        src={ph.sketchPreviewUrl || ph.generatedDataUrl || ph.originalDataUrl}
                        alt={ph.name}
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="font-display font-bold text-sm truncate">{ph.name}</div>
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        if (linkedProj) {
                          onResumeProject(linkedProj);
                        } else {
                          setPendingSource({
                            id: ph.id,
                            name: ph.name,
                            originalUrl: ph.originalDataUrl,
                          });
                          setActiveTab('studio');
                        }
                      }}
                      className="h-10 rounded-xl text-xs font-bold text-white"
                      style={{ backgroundColor: 'var(--cj-accent)' }}
                    >
                      {linkedProj ? t.resume : t.generatePreview}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'projects' && (
        <section>
          {photoProjects.length === 0 ? (
            <div
              className="rounded-3xl p-8 border text-center text-sm"
              style={{
                backgroundColor: 'var(--cj-surface)',
                borderColor: 'var(--cj-border)',
                color: 'var(--cj-muted)',
              }}
            >
              {t.noPhotoProjects}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {photoProjects.map((proj) => (
                <button
                  key={proj.id}
                  onClick={() => {
                    soundEngine.playClick();
                    onResumeProject(proj);
                  }}
                  className="rounded-3xl p-3 border text-start flex flex-col gap-2 transition-transform active:scale-95"
                  style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
                >
                  <div className="aspect-square rounded-2xl overflow-hidden bg-white border border-slate-200">
                    {proj.thumbnailDataUrl && (
                      <img
                        src={proj.thumbnailDataUrl}
                        alt={proj.name}
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    )}
                  </div>
                  <div className="font-display font-bold text-sm truncate">{proj.name}</div>
                  <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--cj-muted)' }}>
                    {proj.completionPercent}% ·{' '}
                    {proj.completionPercent >= 100 ? t.statusCompleted : t.statusInProgress}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {errorMessage && (
        <div className="rounded-2xl p-4 bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
