import React, { useEffect, useRef, useState } from 'react';
import {
  Database,
  Download,
  FileText,
  Gamepad2,
  Globe,
  Hash,
  Info,
  Layers,
  Lightbulb,
  Music,
  Palette,
  RefreshCw,
  Save,
  ShieldCheck,
  SkipForward,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { ALL_BUILT_IN_PICTURES } from '@/src/data/pictures';
import {
  clearThumbnailCache,
  exportBackupJson,
  getStorageInfo,
  importBackupJson,
} from '@/src/db/storage';
import { TRANSLATIONS } from '@/src/i18n/translations';
import { AppSettings, AppTheme, ThemeMode } from '@/src/types/coloring';
import { soundEngine } from '@/src/utils/audio';
import { musicEngine, MusicSnapshot } from '@/src/utils/musicEngine';
import { PrismLogo } from './PrismLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsScreenProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onRefreshProjects: () => void;
  onResetAllProgress: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdateSettings,
  onRefreshProjects,
  onResetAllProgress,
}) => {
  const t = TRANSLATIONS[settings.language];
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [storageStats, setStorageStats] = useState({
    projectCount: 0,
    photoCount: 0,
    usedMB: '0.00',
    quotaMB: 'Local',
  });
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [infoModal, setInfoModal] = useState<'privacy' | 'licenses' | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [musicSnap, setMusicSnap] = useState<MusicSnapshot>(() => musicEngine.getSnapshot());

  useEffect(() => {
    getStorageInfo().then(setStorageStats);
    return musicEngine.subscribe(setMusicSnap);
  }, []);

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice(null), 2600);
  };

  const themes: Array<{ id: AppTheme; label: string; swatch: string }> = [
    { id: 'pastel-sky', label: t.themePastelSky, swatch: '#FF6B6B' },
    { id: 'sunny-meadow', label: t.themeSunnyMeadow, swatch: '#22C55E' },
    { id: 'lavender-dream', label: t.themeLavenderDream, swatch: '#8B5CF6' },
    { id: 'midnight-studio', label: t.themeMidnightStudio, swatch: '#1B2436' },
  ];

  const handleExportBackup = async () => {
    soundEngine.playClick();
    const json = await exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `prismart_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importBackupJson(text);
      if (res.ok) {
        onRefreshProjects();
        getStorageInfo().then(setStorageStats);
        showNotice(`${t.backupRestored} (${res.importedCount})`);
      } else {
        showNotice(res.error || 'Import failed');
      }
    } catch {
      showNotice('Import failed');
    }
  };

  const handleClearCache = async () => {
    soundEngine.playClick();
    await clearThumbnailCache();
    getStorageInfo().then(setStorageStats);
    showNotice(t.cacheCleared);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 pt-3 pb-6 space-y-5 animate-screen-in">
      <input
        ref={backupInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          handleImportBackup(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display text-xl sm:text-2xl font-bold">{t.settings}</h1>
        <PWAInstallButton language={settings.language} />
      </div>

      {statusNotice && (
        <div className="rounded-2xl px-4 py-2.5 bg-emerald-600 text-white text-xs font-bold shadow-sm">
          {statusNotice}
        </div>
      )}

      {/* SECTION A: AUDIO SETTINGS */}
      <section
        className="rounded-3xl p-4 sm:p-5 border shadow-xs space-y-4"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--cj-muted)' }}>
          <Music className="w-4 h-4" />
          <span>{t.audioSection}</span>
        </div>

        {/* Background Music On/Off */}
        <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[44px]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center">
              <Music className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">{t.backgroundMusic}</span>
          </div>
          <input
            type="checkbox"
            checked={settings.musicEnabled}
            onChange={(e) => onUpdateSettings({ ...settings, musicEnabled: e.target.checked })}
            className="w-5 h-5 accent-rose-500 rounded"
          />
        </label>

        {/* Music Track Card & Volume */}
        <div className="rounded-2xl p-3.5 space-y-3" style={{ backgroundColor: 'var(--cj-surface-alt)' }}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--cj-muted)' }}>
                {t.nowPlaying} · {musicSnap.cyclePosition}/{musicSnap.totalTracks}
              </div>
              <div className="font-display font-bold text-sm truncate">
                {settings.language === 'ur' ? musicSnap.currentTrack.titleUr : musicSnap.currentTrack.title}
              </div>
              <div className="text-xs font-semibold truncate" style={{ color: 'var(--cj-muted)' }}>
                {settings.language === 'ur' ? musicSnap.currentTrack.categoryUr : musicSnap.currentTrack.category}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                musicEngine.rotateToNextTrack(true);
              }}
              className="shrink-0 h-10 px-3 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform"
              style={{ backgroundColor: 'var(--cj-accent)' }}
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>{t.nextTrack}</span>
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-bold">
              <span style={{ color: 'var(--cj-muted)' }}>{t.musicVolume}</span>
              <span className="tabular-nums">{Math.round(settings.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.musicVolume * 100)}
              onChange={(e) => {
                const nextVol = Number(e.target.value) / 100;
                onUpdateSettings({
                  ...settings,
                  musicEnabled: nextVol > 0 ? true : settings.musicEnabled,
                  musicVolume: nextVol,
                });
              }}
              className="w-full accent-violet-500 cursor-pointer"
            />
          </div>
        </div>

        {/* Automatic Music Rotation */}
        <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[44px]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
              <RefreshCw className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">{t.autoMusicRotation}</span>
          </div>
          <input
            type="checkbox"
            checked={settings.autoMusicRotation}
            onChange={(e) => onUpdateSettings({ ...settings, autoMusicRotation: e.target.checked })}
            className="w-5 h-5 accent-rose-500 rounded"
          />
        </label>

        <hr style={{ borderColor: 'var(--cj-border)' }} />

        {/* Sound Effects + Volume */}
        <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[44px]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
              <Volume2 className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">{t.soundEffects}</span>
          </div>
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) => {
              const next = { ...settings, soundEnabled: e.target.checked };
              onUpdateSettings(next);
              if (e.target.checked) {
                soundEngine.configure({
                  soundEnabled: next.soundEnabled,
                  effectsVolume: next.effectsVolume,
                  vibrationEnabled: next.vibrationEnabled,
                });
                soundEngine.playClick();
              }
            }}
            className="w-5 h-5 accent-rose-500 rounded"
          />
        </label>

        <div className="space-y-1 px-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span style={{ color: 'var(--cj-muted)' }}>{t.effectsVolume}</span>
            <span className="tabular-nums">{Math.round(settings.effectsVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.effectsVolume * 100)}
            onChange={(e) => {
              const nextVol = Number(e.target.value) / 100;
              onUpdateSettings({ ...settings, effectsVolume: nextVol });
            }}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </div>
      </section>

      {/* SECTION B: DISPLAY SETTINGS */}
      <section
        className="rounded-3xl p-4 sm:p-5 border shadow-xs space-y-4"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--cj-muted)' }}>
          <Palette className="w-4 h-4" />
          <span>{t.displaySection}</span>
        </div>

        {/* Light / Dark / System Mode */}
        <div className="flex items-center justify-between gap-3">
          <span className="font-bold text-sm">{t.themeModeLabel}</span>
          <div className="flex items-center p-1 rounded-xl" style={{ backgroundColor: 'var(--cj-surface-alt)' }}>
            {(
              [
                ['light', t.modeLight],
                ['dark', t.modeDark],
                ['system', t.modeSystem],
              ] as Array<[ThemeMode, string]>
            ).map(([m, label]) => (
              <button
                key={m}
                onClick={() => {
                  soundEngine.playClick();
                  onUpdateSettings({
                    ...settings,
                    themeMode: m,
                    theme:
                      m === 'dark'
                        ? 'midnight-studio'
                        : settings.theme === 'midnight-studio'
                        ? 'pastel-sky'
                        : settings.theme,
                  });
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  settings.themeMode === m ? 'bg-white text-slate-900 shadow-sm' : 'opacity-75'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Color Theme */}
        <div className="space-y-2">
          <div className="font-bold text-sm">{t.theme}</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {themes.map((th) => {
              const active = settings.theme === th.id;
              return (
                <button
                  key={th.id}
                  onClick={() => {
                    soundEngine.playClick();
                    onUpdateSettings({
                      ...settings,
                      theme: th.id,
                      themeMode: th.id === 'midnight-studio' ? 'dark' : 'light',
                    });
                  }}
                  className={`p-3 rounded-2xl border text-start transition-transform active:scale-95 flex items-center gap-2.5 ${
                    active ? 'ring-2 ring-slate-900 dark:ring-white' : ''
                  }`}
                  style={{
                    backgroundColor: 'var(--cj-surface-alt)',
                    borderColor: 'var(--cj-border)',
                  }}
                >
                  <span
                    className="w-6 h-6 rounded-full shrink-0 border border-white shadow-sm"
                    style={{ backgroundColor: th.swatch }}
                  />
                  <span className="text-xs font-bold truncate">{th.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Display Density */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">{t.densityLabel}</span>
          </div>
          <div className="flex items-center p-1 rounded-xl" style={{ backgroundColor: 'var(--cj-surface-alt)' }}>
            {(
              [
                ['comfortable', t.densityComfortable],
                ['compact', t.densityCompact],
              ] as const
            ).map(([d, label]) => (
              <button
                key={d}
                onClick={() => {
                  soundEngine.playClick();
                  onUpdateSettings({ ...settings, displayDensity: d });
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  settings.displayDensity === d ? 'bg-white text-slate-900 shadow-sm' : 'opacity-75'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Interface Language */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">{t.language}</span>
          </div>
          <div className="flex items-center p-1 rounded-xl" style={{ backgroundColor: 'var(--cj-surface-alt)' }}>
            <button
              onClick={() => {
                soundEngine.playClick();
                onUpdateSettings({ ...settings, language: 'en' });
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                settings.language === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'opacity-75'
              }`}
            >
              English
            </button>
            <button
              onClick={() => {
                soundEngine.playClick();
                onUpdateSettings({ ...settings, language: 'ur' });
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                settings.language === 'ur' ? 'bg-white text-slate-900 shadow-sm' : 'opacity-75'
              }`}
            >
              اردو
            </button>
          </div>
        </div>
      </section>

      {/* SECTION C: GAMEPLAY SETTINGS */}
      <section
        className="rounded-3xl p-4 sm:p-5 border shadow-xs space-y-4"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--cj-muted)' }}>
          <Gamepad2 className="w-4 h-4" />
          <span>{t.gameplaySection}</span>
        </div>

        {/* Default Coloring Mode */}
        <div className="flex items-center justify-between gap-3">
          <span className="font-bold text-sm">{t.defaultModeLabel}</span>
          <div className="flex items-center p-1 rounded-xl" style={{ backgroundColor: 'var(--cj-surface-alt)' }}>
            {(
              [
                ['number', t.numberMode],
                ['free', t.freeMode],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                onClick={() => {
                  soundEngine.playClick();
                  onUpdateSettings({ ...settings, defaultMode: m });
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  settings.defaultMode === m ? 'bg-white text-slate-900 shadow-sm' : 'opacity-75'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Show Number Labels */}
        <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[44px]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center">
              <Hash className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">{t.defaultNumbers}</span>
          </div>
          <input
            type="checkbox"
            checked={settings.showNumbersDefault}
            onChange={(e) => onUpdateSettings({ ...settings, showNumbersDefault: e.target.checked })}
            className="w-5 h-5 accent-rose-500 rounded"
          />
        </label>

        {/* Auto Save */}
        <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[44px]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <Save className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">{t.autoSaveLabel}</span>
          </div>
          <input
            type="checkbox"
            checked={settings.autoSave}
            onChange={(e) => onUpdateSettings({ ...settings, autoSave: e.target.checked })}
            className="w-5 h-5 accent-rose-500 rounded"
          />
        </label>

        {/* Vibration */}
        <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[44px]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">{t.vibration}</span>
          </div>
          <input
            type="checkbox"
            checked={settings.vibrationEnabled}
            onChange={(e) => onUpdateSettings({ ...settings, vibrationEnabled: e.target.checked })}
            className="w-5 h-5 accent-rose-500 rounded"
          />
        </label>

        {/* Animation Effects */}
        <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[44px]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">{t.animationsLabel}</span>
          </div>
          <input
            type="checkbox"
            checked={settings.animationsEnabled}
            onChange={(e) => onUpdateSettings({ ...settings, animationsEnabled: e.target.checked })}
            className="w-5 h-5 accent-rose-500 rounded"
          />
        </label>

        {/* Hint Preference */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
              <Lightbulb className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">{t.hintPrefLabel}</span>
          </div>
          <div className="flex items-center p-1 rounded-xl" style={{ backgroundColor: 'var(--cj-surface-alt)' }}>
            {(
              [
                ['zoom', t.hintZoom],
                ['highlight', t.hintHighlight],
              ] as const
            ).map(([hp, label]) => (
              <button
                key={hp}
                onClick={() => {
                  soundEngine.playClick();
                  onUpdateSettings({ ...settings, hintPreference: hp });
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  settings.hintPreference === hp ? 'bg-white text-slate-900 shadow-sm' : 'opacity-75'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION D: STORAGE & DATA */}
      <section
        className="rounded-3xl p-4 sm:p-5 border shadow-xs space-y-4"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--cj-muted)' }}>
          <Database className="w-4 h-4" />
          <span>{t.storageSection}</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-sm">
          <div className="rounded-2xl p-3" style={{ backgroundColor: 'var(--cj-surface-alt)' }}>
            <div className="text-[11px] font-semibold" style={{ color: 'var(--cj-muted)' }}>
              {t.projectsSaved}
            </div>
            <div className="font-display font-bold text-lg tabular-nums mt-0.5">
              {storageStats.projectCount}
            </div>
          </div>

          <div className="rounded-2xl p-3" style={{ backgroundColor: 'var(--cj-surface-alt)' }}>
            <div className="text-[11px] font-semibold" style={{ color: 'var(--cj-muted)' }}>
              {t.photosSaved}
            </div>
            <div className="font-display font-bold text-lg tabular-nums mt-0.5">
              {storageStats.photoCount}
            </div>
          </div>

          <div className="rounded-2xl p-3" style={{ backgroundColor: 'var(--cj-surface-alt)' }}>
            <div className="text-[11px] font-semibold" style={{ color: 'var(--cj-muted)' }}>
              {t.storageUsed}
            </div>
            <div className="font-display font-bold text-lg tabular-nums mt-0.5">
              {storageStats.usedMB} MB
            </div>
          </div>
        </div>

        <div className="text-xs font-semibold flex items-center justify-between px-1" style={{ color: 'var(--cj-muted)' }}>
          <span>{t.bundledArtInfo}</span>
          <span className="tabular-nums font-bold">{ALL_BUILT_IN_PICTURES.length} · 100% Offline</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={handleExportBackup}
            className="h-11 px-3 rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-1.5"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
            <Download className="w-4 h-4" />
            <span>{t.exportBackup}</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playClick();
              backupInputRef.current?.click();
            }}
            className="h-11 px-3 rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-1.5"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
            <Upload className="w-4 h-4" />
            <span>{t.importBackup}</span>
          </button>

          <button
            onClick={handleClearCache}
            className="h-11 px-3 rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-1.5"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t.clearCache}</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playClick();
              setConfirmResetAll(true);
            }}
            className="h-11 px-3 rounded-2xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 inline-flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t.resetAllProgress}</span>
          </button>
        </div>
      </section>

      {/* SECTION E: APPLICATION INFORMATION */}
      <section
        className="rounded-3xl p-4 sm:p-5 border shadow-xs space-y-4"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--cj-muted)' }}>
          <Info className="w-4 h-4" />
          <span>{t.appInfoSection}</span>
        </div>

        <div className="flex items-center gap-3.5">
          <PrismLogo className="w-12 h-12 shrink-0" />
          <div className="min-w-0">
            <div className="font-display font-bold text-lg leading-tight">{t.appName}</div>
            <div className="text-xs font-semibold" style={{ color: 'var(--cj-muted)' }}>
              {t.tagline} · {t.versionLabel} 2.0.0
            </div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--cj-muted)' }}>
              {t.developerLabel}: {t.developerValue}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={() => {
              soundEngine.playClick();
              setInfoModal('privacy');
            }}
            className="h-11 px-3 rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-1.5"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>{t.privacyPolicy}</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playClick();
              setInfoModal('licenses');
            }}
            className="h-11 px-3 rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-1.5"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
            <FileText className="w-4 h-4 text-sky-500" />
            <span>{t.openSourceLicenses}</span>
          </button>
        </div>
      </section>

      {/* Reset All Confirmation Modal */}
      {confirmResetAll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div
            className="w-full max-w-sm rounded-3xl p-6 shadow-xl border"
            style={{
              backgroundColor: 'var(--cj-surface)',
              borderColor: 'var(--cj-border)',
              color: 'var(--cj-text)',
            }}
          >
            <h3 className="font-display font-bold text-lg">{t.resetAllProgress}</h3>
            <p className="text-sm mt-2" style={{ color: 'var(--cj-muted)' }}>
              {t.confirmResetAll}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setConfirmResetAll(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-bold"
                style={{ backgroundColor: 'var(--cj-surface-alt)' }}
              >
                {t.cancel}
              </button>
              <button
                onClick={() => {
                  onResetAllProgress();
                  setStorageStats({ projectCount: 0, photoCount: 0, usedMB: '0.00', quotaMB: 'Local' });
                  setConfirmResetAll(false);
                }}
                className="px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-rose-500 hover:bg-rose-600"
              >
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Policy / Licenses Info Modal */}
      {infoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50" onClick={() => setInfoModal(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl p-6 shadow-xl border space-y-3"
            style={{
              backgroundColor: 'var(--cj-surface)',
              borderColor: 'var(--cj-border)',
              color: 'var(--cj-text)',
            }}
          >
            <h3 className="font-display font-bold text-lg">
              {infoModal === 'privacy' ? t.privacyTitle : t.openSourceLicenses}
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--cj-muted)' }}>
              {infoModal === 'privacy'
                ? t.privacyDesc
                : 'Built with React, TypeScript, Vite, Tailwind CSS, Three.js, Lucide Icons, Fontsource (Fredoka, Nunito, Noto Nastaliq Urdu), and Capacitor Android plugins.'}
            </p>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setInfoModal(null)}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-white"
                style={{ backgroundColor: 'var(--cj-accent)' }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
