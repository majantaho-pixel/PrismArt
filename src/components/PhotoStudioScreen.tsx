import React, { useEffect, useRef, useState } from 'react';
import { Camera as CapCamera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { AlertTriangle, Camera, ImagePlus } from 'lucide-react';
import { Language, TRANSLATIONS } from '@/src/i18n/translations';
import { DetailLevel, ProjectRecord } from '@/src/types/coloring';
import { soundEngine } from '@/src/utils/audio';
import { renderPhotoProjectToDataUrl } from '@/src/utils/exportShare';
import {
  getDefaultSettingsForDifficulty,
  loadAndResizeImageFile,
  PipelineStageName,
  processPhotoInWorker,
} from '@/src/utils/photoPipeline';

interface PhotoStudioScreenProps {
  language: Language;
  onCreatePhotoProject: (project: ProjectRecord) => void;
}

export const PhotoStudioScreen: React.FC<PhotoStudioScreenProps> = ({
  language,
  onCreatePhotoProject,
}) => {
  const t = TRANSLATIONS[language];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const activeCancelRef = useRef<(() => void) | null>(null);

  const [detailLevel, setDetailLevel] = useState<DetailLevel>('normal');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [stageLabel, setStageLabel] = useState<string>('');
  const [livePreviewUrl, setLivePreviewUrl] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      activeCancelRef.current?.();
    };
  }, []);

  const startAutomaticConversion = async (targetSource: File | string, name: string) => {
    activeCancelRef.current?.();
    setErrorMessage(null);
    setIsProcessing(true);
    setProgressPercent(8);
    setStageLabel(t.stageOriginal);

    const settings = getDefaultSettingsForDifficulty(
      detailLevel === 'simple' ? 'easy' : detailLevel === 'normal' ? 'medium' : 'advanced',
      detailLevel,
    );

    try {
      const prepared = await loadAndResizeImageFile(targetSource, detailLevel);
      setLivePreviewUrl(prepared.originalDataUrl);
      setProgressPercent(14);

      const { promise, cancel } = processPhotoInWorker(
        prepared,
        settings,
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

      const photoData = {
        width: finalResult.width,
        height: finalResult.height,
        regionMapBuffer: finalResult.regionMapBuffer.slice(0),
        outlineMaskBuffer: finalResult.outlineMaskBuffer.slice(0),
        palette: finalResult.palette,
        regions: finalResult.regions,
        originalDataUrl: finalResult.originalDataUrl,
        highResOriginalUrl: finalResult.highResOriginalUrl || finalResult.originalDataUrl,
        animatedDataUrl: finalResult.animatedDataUrl,
        settings,
      };

      const thumb = renderPhotoProjectToDataUrl(photoData, {}, 0.5);
      const project: ProjectRecord = {
        id: `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name,
        sourceType: 'photo',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        filledRegions: {},
        mode: 'number',
        selectedColorNumber: finalResult.palette[0]?.number || 1,
        zoom: 1,
        panX: 0,
        panY: 0,
        completionPercent: 0,
        totalRegions: finalResult.regions.length,
        starsEarned: 0,
        thumbnailDataUrl: thumb,
        photoData,
      };

      setIsProcessing(false);
      // Launch straight into the playable Coloring Canvas automatically!
      onCreatePhotoProject(project);
    } catch (err) {
      setIsProcessing(false);
      setErrorMessage(err instanceof Error ? err.message : 'Unable to convert this photo.');
    }
  };

  const handleFileChosen = (file: File | undefined) => {
    if (!file) return;
    soundEngine.playClick();
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'My Photo';
    startAutomaticConversion(file, baseName);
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
          startAutomaticConversion(
            photo.dataUrl,
            `Photo ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
          );
          return;
        }
      } catch {
        // Fallback below
      }
    }
    cameraInputRef.current?.click();
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5">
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

      <section
        className="rounded-3xl p-6 sm:p-8 border shadow-sm text-center space-y-5"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold">{t.importPhotoTitle}</h1>
          <p className="text-sm" style={{ color: 'var(--cj-muted)' }}>
            {t.importPhotoSub}
          </p>
        </div>

        {/* Simple 3-way detail toggle */}
        <div className="inline-flex items-center p-1 rounded-xl" style={{ backgroundColor: 'var(--cj-surface-alt)' }}>
          {(['simple', 'normal', 'detailed'] as const).map((lvl) => (
            <button
              key={lvl}
              disabled={isProcessing}
              onClick={() => {
                soundEngine.playClick();
                setDetailLevel(lvl);
              }}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                detailLevel === lvl ? 'bg-white text-slate-900 shadow-sm' : 'opacity-70'
              }`}
            >
              {lvl === 'simple' ? t.simple : lvl === 'normal' ? t.normal : t.detailed}
            </button>
          ))}
        </div>

        {!isProcessing ? (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              onClick={() => {
                soundEngine.playClick();
                fileInputRef.current?.click();
              }}
              className="inline-flex items-center gap-2.5 px-6 py-4 rounded-2xl text-white font-display font-bold text-base shadow-sm transition-transform active:scale-95"
              style={{ backgroundColor: 'var(--cj-accent)' }}
            >
              <ImagePlus className="w-5 h-5" />
              <span>{t.chooseFromGallery}</span>
            </button>

            <button
              onClick={handleCameraCapture}
              className="inline-flex items-center gap-2.5 px-6 py-4 rounded-2xl font-display font-bold text-base border transition-transform active:scale-95"
              style={{
                backgroundColor: 'var(--cj-surface-alt)',
                borderColor: 'var(--cj-border)',
                color: 'var(--cj-text)',
              }}
            >
              <Camera className="w-5 h-5" />
              <span>{t.takePhoto}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            {livePreviewUrl && (
              <div className="w-full max-w-sm mx-auto rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                <img
                  src={livePreviewUrl}
                  alt={stageLabel}
                  className="w-full max-h-72 object-contain"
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

        <p className="text-xs" style={{ color: 'var(--cj-muted)' }}>
          {t.supportedFormats}
        </p>
      </section>

      {errorMessage && (
        <div className="rounded-2xl p-4 bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
