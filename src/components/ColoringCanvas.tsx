import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Hash,
  Lightbulb,
  Maximize2,
  MoreVertical,
  Music,
  Paintbrush,
  Redo2,
  RotateCcw,
  Save,
  Share2,
  SkipForward,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BUILT_IN_BY_ID } from '@/src/data/pictures';
import { Language, TRANSLATIONS } from '@/src/i18n/translations';
import {
  BuiltInPicture,
  ColorPaletteEntry,
  HintPreference,
  ProjectRecord,
} from '@/src/types/coloring';
import { soundEngine } from '@/src/utils/audio';
import { downloadOrSharePng, exportProjectPngDataUrl } from '@/src/utils/exportShare';
import { musicEngine, MusicSnapshot } from '@/src/utils/musicEngine';
import { CompletionModal } from './CompletionModal';

interface ColoringCanvasProps {
  project: ProjectRecord;
  language: Language;
  musicEnabled: boolean;
  musicVolume: number;
  showNumbersDefault: boolean;
  defaultMode: 'number' | 'free';
  autoSave: boolean;
  hintPreference: HintPreference;
  onUpdateMusicPrefs: (musicEnabled: boolean, musicVolume: number) => void;
  onRegionColored?: () => void;
  onSaveProject: (updated: ProjectRecord, earnedNewStars: number) => void;
  onNextArtwork: () => void;
  onReturnHome: () => void;
  onBack: () => void;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function contrastTextColor(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.65 ? '#1E293B' : '#FFFFFF';
}

export const ColoringCanvas: React.FC<ColoringCanvasProps> = ({
  project,
  language,
  musicEnabled,
  musicVolume,
  showNumbersDefault,
  defaultMode,
  autoSave,
  hintPreference,
  onUpdateMusicPrefs,
  onRegionColored,
  onSaveProject,
  onNextArtwork,
  onReturnHome,
  onBack,
}) => {
  const t = TRANSLATIONS[language];
  const builtInPicture: BuiltInPicture | undefined =
    project.sourceType === 'builtin' && project.builtInId
      ? BUILT_IN_BY_ID[project.builtInId]
      : undefined;

  const isRasterProject = Boolean(project.photoData);

  const palette: ColorPaletteEntry[] = useMemo(() => {
    if (project.photoData) return project.photoData.palette;
    if (builtInPicture) return builtInPicture.palette;
    return [];
  }, [builtInPicture, project.photoData]);

  const totalRegions = useMemo(() => {
    if (project.photoData) return project.photoData.regions.length;
    if (builtInPicture) return builtInPicture.regions.length;
    return project.totalRegions ?? 0;
  }, [builtInPicture, project.photoData, project.totalRegions]);

  const [filledRegions, setFilledRegions] = useState<Record<string, string>>(project.filledRegions || {});
  const [history, setHistory] = useState<Array<Record<string, string>>>([project.filledRegions || {}]);
  const [historyIdx, setHistoryIdx] = useState(0);

  const [mode, setMode] = useState<'number' | 'free'>(project.mode || defaultMode || 'number');
  const [showNumbers, setShowNumbers] = useState<boolean>(showNumbersDefault);
  const [selectedColorNum, setSelectedColorNum] = useState<number>(
    project.selectedColorNumber || palette[0]?.number || 1,
  );
  const [zoom, setZoom] = useState<number>(project.zoom || 1);
  const [pan, setPan] = useState<{ x: number; y: number }>({
    x: project.panX || 0,
    y: project.panY || 0,
  });

  const [hintRegionId, setHintRegionId] = useState<string | null>(null);
  const [popRegionId, setPopRegionId] = useState<string | null>(null);
  const [wrongTapInfo, setWrongTapInfo] = useState<{ colorNum: number; colorHex: string } | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showOriginalStage, setShowOriginalStage] = useState(false);
  const [showMusicMenu, setShowMusicMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [musicSnap, setMusicSnap] = useState<MusicSnapshot>(() => musicEngine.getSnapshot());

  useEffect(() => {
    return musicEngine.subscribe(setMusicSnap);
  }, []);

  const [completionOpen, setCompletionOpen] = useState(false);
  const [completionImageUrl, setCompletionImageUrl] = useState('');
  const [earnedStarsOnFinish, setEarnedStarsOnFinish] = useState(0);

  const originalStageUrl =
    project.photoData?.highResOriginalUrl ||
    project.photoData?.originalDataUrl ||
    builtInPicture?.imageUrl ||
    '';

  const rasterCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
    pinchStartDist: number;
    pinchStartZoom: number;
  }>({
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    moved: false,
    pinchStartDist: 0,
    pinchStartZoom: 1,
  });

  // Track completion & remaining region count per color number
  const colorCompletionMap = useMemo(() => {
    const counts = new Map<number, { total: number; done: number }>();
    for (const p of palette) {
      counts.set(p.number, { total: 0, done: 0 });
    }
    if (project.photoData) {
      for (const r of project.photoData.regions) {
        const entry = counts.get(r.colorNumber) || { total: 0, done: 0 };
        entry.total++;
        if (filledRegions[String(r.id)]) entry.done++;
        counts.set(r.colorNumber, entry);
      }
    } else if (builtInPicture) {
      for (const r of builtInPicture.regions) {
        const entry = counts.get(r.colorNumber) || { total: 0, done: 0 };
        entry.total++;
        if (filledRegions[r.id]) entry.done++;
        counts.set(r.colorNumber, entry);
      }
    }
    return counts;
  }, [palette, builtInPicture, project.photoData, filledRegions]);

  // In Number mode, hide completed colors automatically; in Free mode, keep full palette available
  const displayedPalette = useMemo(() => {
    if (mode === 'free') return palette;
    return palette.filter((entry) => {
      const stats = colorCompletionMap.get(entry.number);
      return !stats || stats.done < stats.total;
    });
  }, [mode, palette, colorCompletionMap]);

  useEffect(() => {
    if (displayedPalette.length === 0) return;
    const stillRemaining = displayedPalette.some((p) => p.number === selectedColorNum);
    if (!stillRemaining) {
      setSelectedColorNum(displayedPalette[0].number);
    }
  }, [displayedPalette, selectedColorNum]);

  const filledCount = Object.keys(filledRegions).length;
  const completionPercent = totalRegions > 0 ? Math.min(100, Math.round((filledCount / totalRegions) * 100)) : 0;

  const rasterDecoded = useMemo(() => {
    if (!project.photoData) return null;
    return {
      width: project.photoData.width,
      height: project.photoData.height,
      regionMap: new Uint16Array(project.photoData.regionMapBuffer),
      outlineMask: new Uint8Array(project.photoData.outlineMaskBuffer),
      regions: project.photoData.regions,
      regionById: new Map(project.photoData.regions.map((r) => [r.id, r])),
    };
  }, [project.photoData]);

  useEffect(() => {
    if (!rasterDecoded || !rasterCanvasRef.current) return;
    const canvas = rasterCanvasRef.current;
    const { width, height, regionMap, outlineMask, regions, regionById } = rasterDecoded;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imgData = ctx.createImageData(width, height);
    const data = imgData.data;

    const filledRgbByRegId = new Map<number, [number, number, number]>();
    for (const r of regions) {
      const hex = filledRegions[String(r.id)];
      if (hex) filledRgbByRegId.set(r.id, hexToRgb(hex));
    }

    const activeTargetIds = new Set<number>();
    if (mode === 'number') {
      for (const r of regions) {
        if (r.colorNumber === selectedColorNum && !filledRegions[String(r.id)]) {
          activeTargetIds.add(r.id);
        }
      }
    }

    const hintedIdNum = hintRegionId ? Number(hintRegionId) : -1;

    for (let i = 0; i < width * height; i++) {
      const p = i * 4;
      if (outlineMask[i] > 0) {
        data[p] = 71;
        data[p + 1] = 85;
        data[p + 2] = 105;
        data[p + 3] = 255;
      } else {
        const regId = regionMap[i];
        const rgb = filledRgbByRegId.get(regId);
        if (rgb) {
          data[p] = rgb[0];
          data[p + 1] = rgb[1];
          data[p + 2] = rgb[2];
          data[p + 3] = 255;
        } else if (regId === hintedIdNum) {
          data[p] = 254;
          data[p + 1] = 240;
          data[p + 2] = 138;
          data[p + 3] = 255;
        } else if (activeTargetIds.has(regId)) {
          const x = i % width;
          const y = (i / width) | 0;
          const box = ((x >> 2) + (y >> 2)) & 1;
          const v = box ? 214 : 248;
          data[p] = v;
          data[p + 1] = v + 2;
          data[p + 2] = Math.min(255, v + 6);
          data[p + 3] = 255;
        } else {
          data[p] = 255;
          data[p + 1] = 255;
          data[p + 2] = 255;
          data[p + 3] = 255;
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);

    if (showNumbers && mode === 'number') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const r of regions) {
        if (filledRegions[String(r.id)]) continue;
        if (r.inscribedRadius * zoom < 5) continue;
        const fs = Math.max(8, Math.min(13, Math.floor(r.inscribedRadius * 1.0)));
        ctx.font = `700 ${fs}px Nunito, sans-serif`;
        const isActive = r.colorNumber === selectedColorNum;
        ctx.fillStyle = isActive ? '#0F172A' : 'rgba(51, 65, 85, 0.72)';
        ctx.fillText(String(r.colorNumber), r.labelX, r.labelY + 0.5);
      }
    }

    if (hintedIdNum > 0) {
      const hr = regionById.get(hintedIdNum);
      if (hr) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(hr.labelX, hr.labelY, Math.max(10, hr.inscribedRadius + 4), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }, [rasterDecoded, filledRegions, hintRegionId, selectedColorNum, zoom, mode, showNumbers]);

  const persistProgress = useCallback(
    async (
      nextFilled: Record<string, string>,
      nextColorNum: number,
      nextZoom: number,
      nextPan: { x: number; y: number },
      triggerCompletionCheck = false,
      forceSave = false,
    ) => {
      const doneCount = Object.keys(nextFilled).length;
      const pct = totalRegions > 0 ? Math.min(100, Math.round((doneCount / totalRegions) * 100)) : 0;
      const isNowComplete = totalRegions > 0 && doneCount >= totalRegions;
      const diffStars =
        builtInPicture?.difficulty === 'advanced' || (project.photoData?.palette.length ?? 0) >= 15
          ? 3
          : builtInPicture?.difficulty === 'medium' || (project.photoData?.palette.length ?? 0) >= 10
          ? 2
          : 1;
      const alreadyRewarded = Boolean(project.completedAt);
      const newStarsEarned = isNowComplete && !alreadyRewarded ? diffStars : 0;

      const updated: ProjectRecord = {
        ...project,
        filledRegions: nextFilled,
        mode,
        selectedColorNumber: nextColorNum,
        zoom: nextZoom,
        panX: nextPan.x,
        panY: nextPan.y,
        completionPercent: pct,
        totalRegions,
        updatedAt: Date.now(),
        starsEarned: Math.max(project.starsEarned || 0, isNowComplete ? diffStars : 0),
        completedAt: isNowComplete ? project.completedAt || Date.now() : project.completedAt,
      };

      const thumb = await exportProjectPngDataUrl(updated, false);
      if (thumb) updated.thumbnailDataUrl = thumb;

      if (autoSave || forceSave || isNowComplete) {
        onSaveProject(updated, newStarsEarned);
      }

      if (triggerCompletionCheck && isNowComplete) {
        soundEngine.playComplete();
        const hiRes = await exportProjectPngDataUrl(updated, true);
        setCompletionImageUrl(hiRes || thumb);
        setEarnedStarsOnFinish(diffStars);
        setCompletionOpen(true);
      }
    },
    [project, totalRegions, builtInPicture, mode, autoSave, onSaveProject],
  );

  const attemptFillRegion = useCallback(
    (regionId: string, targetColorNum: number) => {
      const selectedEntry = palette.find((p) => p.number === selectedColorNum) || displayedPalette[0];
      if (!selectedEntry) return;

      if (mode === 'number' && targetColorNum !== selectedEntry.number) {
        soundEngine.playWrongTap();
        const neededEntry = palette.find((p) => p.number === targetColorNum);
        setWrongTapInfo({
          colorNum: targetColorNum,
          colorHex: neededEntry?.color || '#64748B',
        });
        window.setTimeout(() => setWrongTapInfo(null), 1400);
        return;
      }

      if (filledRegions[regionId] === selectedEntry.color) return;

      const wasUnfilled = !filledRegions[regionId];
      const nextFilled = { ...filledRegions, [regionId]: selectedEntry.color };
      const trimmedHistory = history.slice(0, historyIdx + 1);
      const nextHistory = [...trimmedHistory, nextFilled].slice(-60);

      setFilledRegions(nextFilled);
      setHistory(nextHistory);
      setHistoryIdx(nextHistory.length - 1);
      setHintRegionId(null);
      setWrongTapInfo(null);
      setPopRegionId(regionId);
      window.setTimeout(() => setPopRegionId(null), 200);

      if (wasUnfilled) {
        onRegionColored?.();
      }
      soundEngine.playFill(selectedEntry.number);
      persistProgress(nextFilled, selectedEntry.number, zoom, pan, true, false);
    },
    [
      palette,
      displayedPalette,
      selectedColorNum,
      mode,
      filledRegions,
      history,
      historyIdx,
      zoom,
      pan,
      onRegionColored,
      persistProgress,
    ],
  );

  const handleUndo = () => {
    if (historyIdx <= 0) return;
    soundEngine.playClick();
    const nextIdx = historyIdx - 1;
    const nextFilled = history[nextIdx];
    setHistoryIdx(nextIdx);
    setFilledRegions(nextFilled);
    persistProgress(nextFilled, selectedColorNum, zoom, pan, false, false);
  };

  const handleRedo = () => {
    if (historyIdx >= history.length - 1) return;
    soundEngine.playClick();
    const nextIdx = historyIdx + 1;
    const nextFilled = history[nextIdx];
    setHistoryIdx(nextIdx);
    setFilledRegions(nextFilled);
    persistProgress(nextFilled, selectedColorNum, zoom, pan, false, false);
  };

  const handleManualSave = async () => {
    soundEngine.playClick();
    setShowMoreMenu(false);
    await persistProgress(filledRegions, selectedColorNum, zoom, pan, false, true);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  const handleShareCurrent = async () => {
    soundEngine.playClick();
    setShowMoreMenu(false);
    const updated: ProjectRecord = {
      ...project,
      filledRegions,
      mode,
      selectedColorNumber: selectedColorNum,
      completionPercent,
      updatedAt: Date.now(),
    };
    const hiRes = await exportProjectPngDataUrl(updated, true);
    if (hiRes) {
      await downloadOrSharePng(hiRes, project.name, true);
    }
  };

  const handleHint = () => {
    soundEngine.playHint();
    if (isRasterProject && rasterDecoded) {
      let candidate = rasterDecoded.regions.find(
        (r) => r.colorNumber === selectedColorNum && !filledRegions[String(r.id)],
      );
      if (!candidate) {
        candidate = rasterDecoded.regions.find((r) => !filledRegions[String(r.id)]);
      }
      if (candidate) {
        setSelectedColorNum(candidate.colorNumber);
        setHintRegionId(String(candidate.id));
        if (hintPreference === 'zoom') {
          const targetZoom = Math.max(zoom, candidate.inscribedRadius < 12 ? 2.2 : 1.3);
          setZoom(targetZoom);
          const cx = (rasterDecoded.width / 2 - candidate.labelX) * targetZoom;
          const cy = (rasterDecoded.height / 2 - candidate.labelY) * targetZoom;
          setPan({ x: cx, y: cy });
        }
      }
    } else if (builtInPicture) {
      let candidate = builtInPicture.regions.find(
        (r) => r.colorNumber === selectedColorNum && !filledRegions[r.id],
      );
      if (!candidate) {
        candidate = builtInPicture.regions.find((r) => !filledRegions[r.id]);
      }
      if (candidate) {
        setSelectedColorNum(candidate.colorNumber);
        setHintRegionId(candidate.id);
        if (hintPreference === 'zoom' && zoom > 1.2) {
          const cx = (300 - candidate.labelX) * zoom;
          const cy = (300 - candidate.labelY) * zoom;
          setPan({ x: cx, y: cy });
        }
      }
    }
  };

  const handleResetConfirmed = () => {
    soundEngine.playClick();
    const empty: Record<string, string> = {};
    setFilledRegions(empty);
    setHistory([empty]);
    setHistoryIdx(0);
    setHintRegionId(null);
    setShowResetConfirm(false);
    setCompletionOpen(false);
    setSelectedColorNum(palette[0]?.number || 1);
    persistProgress(empty, palette[0]?.number || 1, 1, { x: 0, y: 0 }, false, true);
  };

  const handleZoom = (delta: number) => {
    soundEngine.playClick();
    const nextZoom = Math.max(1, Math.min(5, Number((zoom + delta).toFixed(2))));
    const nextPan = nextZoom === 1 ? { x: 0, y: 0 } : pan;
    setZoom(nextZoom);
    setPan(nextPan);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      dragStateRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
        moved: false,
        pinchStartDist: 0,
        pinchStartZoom: zoom,
      };
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values()) as Array<{ x: number; y: number }>;
      dragStateRef.current.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      dragStateRef.current.pinchStartZoom = zoom;
      dragStateRef.current.moved = true;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values()) as Array<{ x: number; y: number }>;
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (dragStateRef.current.pinchStartDist > 10) {
        const scale = dist / dragStateRef.current.pinchStartDist;
        setZoom(Math.max(1, Math.min(5, dragStateRef.current.pinchStartZoom * scale)));
      }
      return;
    }

    if (pointersRef.current.size === 1) {
      const dx = e.clientX - dragStateRef.current.startX;
      const dy = e.clientY - dragStateRef.current.startY;
      if (Math.hypot(dx, dy) > 7) dragStateRef.current.moved = true;
      if (dragStateRef.current.moved && zoom > 1) {
        const limit = 240 * zoom;
        setPan({
          x: Math.max(-limit, Math.min(limit, dragStateRef.current.startPanX + dx)),
          y: Math.max(-limit, Math.min(limit, dragStateRef.current.startPanY + dy)),
        });
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const wasTap = !dragStateRef.current.moved && pointersRef.current.size <= 1;
    pointersRef.current.delete(e.pointerId);
    if (!wasTap) return;

    if (isRasterProject && rasterDecoded && rasterCanvasRef.current) {
      const rect = rasterCanvasRef.current.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      const relY = (e.clientY - rect.top) / rect.height;
      const ix = Math.floor(relX * rasterDecoded.width);
      const iy = Math.floor(relY * rasterDecoded.height);
      if (ix >= 0 && ix < rasterDecoded.width && iy >= 0 && iy < rasterDecoded.height) {
        let chosenReg = rasterDecoded.regionById.get(
          rasterDecoded.regionMap[iy * rasterDecoded.width + ix],
        );
        if (!chosenReg || rasterDecoded.outlineMask[iy * rasterDecoded.width + ix] > 0) {
          let fallbackReg = chosenReg;
          for (let rad = 1; rad <= 4; rad++) {
            for (let dy = -rad; dy <= rad; dy++) {
              const ny = iy + dy;
              if (ny < 0 || ny >= rasterDecoded.height) continue;
              for (let dx = -rad; dx <= rad; dx++) {
                const nx = ix + dx;
                if (nx < 0 || nx >= rasterDecoded.width) continue;
                const nIdx = ny * rasterDecoded.width + nx;
                if (rasterDecoded.outlineMask[nIdx] > 0) continue;
                const cand = rasterDecoded.regionById.get(rasterDecoded.regionMap[nIdx]);
                if (!cand) continue;
                if (!fallbackReg) fallbackReg = cand;
                if (cand.colorNumber === selectedColorNum && !filledRegions[String(cand.id)]) {
                  chosenReg = cand;
                  break;
                }
              }
              if (chosenReg && chosenReg.colorNumber === selectedColorNum) break;
            }
            if (chosenReg && chosenReg.colorNumber === selectedColorNum) break;
          }
          if (!chosenReg) chosenReg = fallbackReg;
        }

        if (chosenReg) {
          attemptFillRegion(String(chosenReg.id), chosenReg.colorNumber);
        }
      }
      return;
    }

    if (builtInPicture) {
      const el = document.elementFromPoint(e.clientX, e.clientY) as Element | null;
      const regionEl = el?.closest('[data-region-id]');
      if (regionEl) {
        const rId = regionEl.getAttribute('data-region-id');
        const cNum = Number(regionEl.getAttribute('data-color-number'));
        if (rId && cNum) {
          attemptFillRegion(rId, cNum);
        }
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    const nextZoom = Math.max(1, Math.min(5, Number((zoom + delta).toFixed(2))));
    setZoom(nextZoom);
    if (nextZoom === 1) setPan({ x: 0, y: 0 });
  };

  return (
    <div
      className="h-full w-full flex flex-col overflow-hidden select-none safe-pt safe-pb"
      style={{ backgroundColor: 'var(--cj-bg)', color: 'var(--cj-text)' }}
    >
      {/* Dedicated Mobile Coloring Game Top Toolbar: Back | Title & Progress | Music, Hint, More */}
      <header
        className="flex items-center justify-between gap-2 px-3 py-2 border-b shrink-0"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        <button
          onClick={() => {
            soundEngine.playClick();
            persistProgress(filledRegions, selectedColorNum, zoom, pan, false, true);
            onBack();
          }}
          className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 active:scale-95 transition-transform"
          style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          aria-label={t.back}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="min-w-0 flex-1 text-center px-1">
          <h1 className="font-display font-bold text-sm sm:text-base truncate leading-tight">
            {builtInPicture && language === 'ur' ? builtInPicture.titleUr : project.name}
          </h1>
          <div className="text-[11px] font-bold tabular-nums" style={{ color: 'var(--cj-muted)' }}>
            {completionPercent}% · {filledCount}/{totalRegions} ·{' '}
            {mode === 'number' ? t.numberMode : t.freeMode}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => {
              soundEngine.playClick();
              setShowMoreMenu(false);
              setShowMusicMenu((v) => !v);
            }}
            aria-label={t.music}
            title={t.music}
            className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors ${
              musicEnabled ? 'text-violet-600 bg-violet-100 hover:bg-violet-200' : ''
            }`}
            style={!musicEnabled ? { backgroundColor: 'var(--cj-surface-alt)' } : undefined}
          >
            <Music className={`w-4 h-4 ${musicEnabled ? '' : 'opacity-50'}`} />
          </button>

          <button
            onClick={handleHint}
            aria-label={t.hint}
            title={t.hint}
            className="w-11 h-11 rounded-2xl flex items-center justify-center text-amber-600 bg-amber-100 hover:bg-amber-200 active:scale-95 transition-transform"
          >
            <Lightbulb className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              soundEngine.playClick();
              setShowMusicMenu(false);
              setShowMoreMenu((v) => !v);
            }}
            aria-label={t.moreOptions}
            title={t.moreOptions}
            className="w-11 h-11 rounded-2xl flex items-center justify-center active:scale-95 transition-transform"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Music Controls Popover */}
      {showMusicMenu && (
        <div className="fixed inset-0 z-40" onClick={() => setShowMusicMenu(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-16 end-3 w-72 rounded-3xl p-4 border shadow-xl space-y-3.5"
            style={{
              backgroundColor: 'var(--cj-surface)',
              borderColor: 'var(--cj-border)',
              color: 'var(--cj-text)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: musicSnap.currentTrack.accent }}
                >
                  <Music className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-display font-bold text-sm leading-tight">{t.musicControls}</div>
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--cj-muted)' }}>
                    {t.trackCycle} {musicSnap.cyclePosition} / {musicSnap.totalTracks}
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  onUpdateMusicPrefs(!musicEnabled, musicVolume);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  musicEnabled
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                }`}
              >
                {musicEnabled ? t.musicOn : t.musicOff}
              </button>
            </div>

            <div
              className="rounded-2xl p-3 flex items-center justify-between gap-2"
              style={{ backgroundColor: 'var(--cj-surface-alt)' }}
            >
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--cj-muted)' }}>
                  {t.nowPlaying}
                </div>
                <div className="font-display font-bold text-sm truncate">
                  {language === 'ur' ? musicSnap.currentTrack.titleUr : musicSnap.currentTrack.title}
                </div>
                <div className="text-xs font-semibold truncate" style={{ color: 'var(--cj-muted)' }}>
                  {language === 'ur' ? musicSnap.currentTrack.categoryUr : musicSnap.currentTrack.category}
                </div>
              </div>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  musicEngine.rotateToNextTrack(true);
                }}
                aria-label={t.nextTrack}
                title={t.nextTrack}
                className="shrink-0 h-10 px-3 rounded-xl font-bold text-xs text-white flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform"
                style={{ backgroundColor: 'var(--cj-accent)' }}
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>{t.nextTrack}</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span style={{ color: 'var(--cj-muted)' }}>{t.musicVolume}</span>
                <span className="tabular-nums">{Math.round(musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(musicVolume * 100)}
                onChange={(e) => {
                  const nextVol = Number(e.target.value) / 100;
                  onUpdateMusicPrefs(nextVol > 0 ? true : musicEnabled, nextVol);
                }}
                className="w-full accent-violet-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}

      {/* More Options Menu */}
      {showMoreMenu && (
        <div className="fixed inset-0 z-40" onClick={() => setShowMoreMenu(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-16 end-3 w-64 rounded-3xl p-2 border shadow-xl space-y-1"
            style={{
              backgroundColor: 'var(--cj-surface)',
              borderColor: 'var(--cj-border)',
              color: 'var(--cj-text)',
            }}
          >
            <button
              onClick={() => {
                soundEngine.playClick();
                setMode((m) => (m === 'number' ? 'free' : 'number'));
                setShowMoreMenu(false);
              }}
              className="w-full h-11 px-3 rounded-2xl flex items-center justify-between text-xs font-bold hover:opacity-90"
              style={{ backgroundColor: 'var(--cj-surface-alt)' }}
            >
              <span className="inline-flex items-center gap-2">
                {mode === 'number' ? <Paintbrush className="w-4 h-4" /> : <Hash className="w-4 h-4" />}
                <span>{mode === 'number' ? t.freeMode : t.numberMode}</span>
              </span>
            </button>

            <button
              onClick={() => {
                soundEngine.playClick();
                setShowNumbers((v) => !v);
                setShowMoreMenu(false);
              }}
              className="w-full h-11 px-3 rounded-2xl flex items-center justify-between text-xs font-bold"
            >
              <span className="inline-flex items-center gap-2">
                <Hash className="w-4 h-4" />
                <span>{t.numbers}</span>
              </span>
              <span className="opacity-65">{showNumbers ? 'ON' : 'OFF'}</span>
            </button>

            {originalStageUrl && (
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setShowOriginalStage((v) => !v);
                  setShowMoreMenu(false);
                }}
                className="w-full h-11 px-3 rounded-2xl flex items-center gap-2 text-xs font-bold"
              >
                {showOriginalStage ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                <span>{t.original}</span>
              </button>
            )}

            <button
              onClick={handleManualSave}
              className="w-full h-11 px-3 rounded-2xl flex items-center gap-2 text-xs font-bold"
            >
              <Save className="w-4 h-4" />
              <span>{t.saveProgress}</span>
            </button>

            <button
              onClick={handleShareCurrent}
              className="w-full h-11 px-3 rounded-2xl flex items-center gap-2 text-xs font-bold"
            >
              <Share2 className="w-4 h-4" />
              <span>{t.shareArt}</span>
            </button>

            <button
              onClick={() => {
                soundEngine.playClick();
                setShowMoreMenu(false);
                setShowResetConfirm(true);
              }}
              className="w-full h-11 px-3 rounded-2xl flex items-center gap-2 text-xs font-bold text-rose-500"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.reset}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Playfield */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden touch-none cursor-crosshair"
      >
        {savedToast && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-2xl bg-emerald-600 text-white text-xs font-bold shadow-lg">
            {t.savedToast}
          </div>
        )}

        {wrongTapInfo && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-900/90 text-white text-sm font-bold shadow-lg">
            <span
              className="w-5 h-5 rounded-full border border-white inline-flex items-center justify-center text-xs"
              style={{
                backgroundColor: wrongTapInfo.colorHex,
                color: contrastTextColor(wrongTapInfo.colorHex),
              }}
            >
              {wrongTapInfo.colorNum}
            </span>
            <span>
              {t.tapCorrectColor} #{wrongTapInfo.colorNum}
            </span>
          </div>
        )}

        {/* Quick Undo / Redo Floating Controls (bottom-start) */}
        <div
          className="absolute bottom-3 start-3 z-20 flex items-center gap-1.5 p-1.5 rounded-2xl border shadow-md"
          style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            onClick={handleUndo}
            disabled={historyIdx <= 0}
            aria-label={t.undo}
            title={t.undo}
            className="w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-35"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={historyIdx >= history.length - 1}
            aria-label={t.redo}
            title={t.redo}
            className="w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-35"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {/* Compact Zoom Controls (bottom-end) */}
        <div
          className="absolute bottom-3 end-3 z-20 flex flex-col gap-1.5 p-1.5 rounded-2xl border shadow-md"
          style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => handleZoom(0.45)}
            aria-label={t.zoomIn}
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleZoom(-0.45)}
            aria-label={t.zoomOut}
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          {zoom > 1 && (
            <button
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              aria-label="Reset View"
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: 'var(--cj-surface-alt)' }}
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Clickable Stage 1 Original 3D Reference Thumbnail */}
        {originalStageUrl && !showOriginalStage && (
          <button
            onClick={() => {
              soundEngine.playClick();
              setShowOriginalStage(true);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label={t.original}
            title={t.original}
            className="absolute top-3 start-3 z-20 w-16 h-12 sm:w-20 sm:h-15 rounded-xl overflow-hidden border-2 border-white shadow-md bg-white transition-transform hover:scale-105 active:scale-95"
          >
            <img
              src={originalStageUrl}
              alt={t.original}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </button>
        )}

        <div
          className="transition-transform duration-75 ease-out flex items-center justify-center p-2"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
          }}
        >
          {showOriginalStage && originalStageUrl ? (
            <div
              onClick={() => setShowOriginalStage(false)}
              className="relative rounded-2xl overflow-hidden shadow-lg border-2 border-white bg-white cursor-pointer"
            >
              <img
                src={originalStageUrl}
                alt={t.original}
                className="block max-w-[90vw] max-h-[64vh] w-auto h-auto object-contain"
                referrerPolicy="no-referrer"
              />
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-xl bg-slate-900/80 text-white text-xs font-bold whitespace-nowrap shadow">
                {t.original} · {t.startColoring}
              </div>
            </div>
          ) : isRasterProject && rasterDecoded ? (
            <div className="rounded-2xl overflow-hidden shadow-lg border-2 border-white bg-white">
              <canvas
                ref={rasterCanvasRef}
                className="block max-w-[90vw] max-h-[64vh] w-auto h-auto object-contain"
              />
            </div>
          ) : builtInPicture ? (
            <div className="w-[min(88vw,62vh)] h-[min(88vw,62vh)] sm:w-[min(76vw,66vh)] sm:h-[min(76vw,66vh)] max-w-[580px] max-h-[580px] rounded-2xl overflow-hidden shadow-lg border-2 border-white bg-white">
              <svg viewBox={builtInPicture.viewBox} className="w-full h-full">
                <defs>
                  <pattern id="activeBoxes" width="12" height="12" patternUnits="userSpaceOnUse">
                    <rect width="12" height="12" fill="#FFFFFF" />
                    <rect width="6" height="6" fill="#CBD5E1" />
                    <rect x="6" y="6" width="6" height="6" fill="#CBD5E1" />
                  </pattern>
                </defs>
                <rect width="600" height="600" fill="#FFFFFF" />
                {builtInPicture.regions.map((region) => {
                  const currentFill = filledRegions[region.id];
                  const isActiveTarget = mode === 'number' && !currentFill && region.colorNumber === selectedColorNum;
                  const isHinted = hintRegionId === region.id;
                  const isPop = popRegionId === region.id;

                  return (
                    <g
                      key={region.id}
                      data-region-id={region.id}
                      data-color-number={region.colorNumber}
                      className={`cursor-pointer ${isPop ? 'animate-region-pop' : ''}`}
                    >
                      <path
                        d={region.path}
                        fill={
                          currentFill
                            ? currentFill
                            : isHinted
                            ? '#FEF08A'
                            : isActiveTarget
                            ? 'url(#activeBoxes)'
                            : '#FFFFFF'
                        }
                        stroke={isHinted ? '#F59E0B' : '#475569'}
                        strokeWidth={isHinted ? 2.2 : 0.9}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                      />
                    </g>
                  );
                })}

                {(builtInPicture.detailPaths || []).map((d, idx) => (
                  <path
                    key={`detail-${idx}`}
                    d={d}
                    fill="none"
                    stroke="#334155"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="pointer-events-none"
                  />
                ))}

                {showNumbers &&
                  mode === 'number' &&
                  builtInPicture.regions.map((region) => {
                    if (filledRegions[region.id]) return null;
                    const isActive = region.colorNumber === selectedColorNum;
                    const fs = region.labelSize ?? 11;
                    return (
                      <text
                        key={`lbl-${region.id}`}
                        x={region.labelX}
                        y={region.labelY + fs * 0.35}
                        textAnchor="middle"
                        fontSize={fs}
                        fontWeight="800"
                        fontFamily="Nunito, sans-serif"
                        fill={isActive ? '#0F172A' : '#64748B'}
                        className="pointer-events-none"
                      >
                        {region.colorNumber}
                      </text>
                    );
                  })}
              </svg>
            </div>
          ) : null}
        </div>
      </div>

      {/* Bottom Palette: Number, Color, Selected Ring, and Remaining Region Count */}
      <footer
        className="shrink-0 border-t px-3 py-2.5 min-h-[78px] flex items-center"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        {displayedPalette.length === 0 ? (
          <div className="w-full text-center font-display font-bold text-sm text-emerald-600">
            {t.completeTitle}
          </div>
        ) : (
          <div className="palette-scroll flex items-center gap-3 overflow-x-auto w-full py-1 px-1">
            {displayedPalette.map((entry) => {
              const isSelected = entry.number === selectedColorNum;
              const txtColor = contrastTextColor(entry.color);
              const stats = colorCompletionMap.get(entry.number);
              const remaining = stats ? Math.max(0, stats.total - stats.done) : 0;

              return (
                <button
                  key={entry.number}
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedColorNum(entry.number);
                  }}
                  className={`relative shrink-0 transition-transform ${
                    isSelected ? 'scale-110' : 'opacity-90 hover:opacity-100'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center font-display font-bold text-lg shadow-sm border-2 transition-all ${
                      isSelected
                        ? 'ring-3 ring-slate-900 dark:ring-white border-white'
                        : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: entry.color, color: txtColor }}
                  >
                    {entry.number}
                  </div>
                  {mode === 'number' && remaining > 0 && (
                    <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-slate-900 text-white text-[10px] font-bold tabular-nums flex items-center justify-center border border-white">
                      {remaining}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </footer>

      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div
            className="w-full max-w-sm rounded-3xl p-6 shadow-xl border"
            style={{
              backgroundColor: 'var(--cj-surface)',
              borderColor: 'var(--cj-border)',
              color: 'var(--cj-text)',
            }}
          >
            <h3 className="font-display font-bold text-lg">{t.reset}</h3>
            <p className="text-sm mt-2" style={{ color: 'var(--cj-muted)' }}>
              {t.confirmReset}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-bold"
                style={{ backgroundColor: 'var(--cj-surface-alt)' }}
              >
                {t.cancel}
              </button>
              <button
                onClick={handleResetConfirmed}
                className="px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-rose-500 hover:bg-rose-600"
              >
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      <CompletionModal
        isOpen={completionOpen}
        language={language}
        artworkName={builtInPicture && language === 'ur' ? builtInPicture.titleUr : project.name}
        previewImageUrl={completionImageUrl}
        starsEarned={earnedStarsOnFinish}
        completionPercent={completionPercent}
        onReplay={handleResetConfirmed}
        onSavePng={() => {
          if (completionImageUrl) {
            downloadOrSharePng(completionImageUrl, project.name, false);
          }
        }}
        onShare={() => {
          if (completionImageUrl) {
            downloadOrSharePng(completionImageUrl, project.name, true);
          }
        }}
        onNextArtwork={() => {
          setCompletionOpen(false);
          onNextArtwork();
        }}
        onReturnHome={() => {
          setCompletionOpen(false);
          onReturnHome();
        }}
        onClose={() => setCompletionOpen(false)}
      />
    </div>
  );
};
