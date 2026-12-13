import React, { useEffect, useState } from 'react';
import { Database, Globe, Hash, Music, Palette, ShieldCheck, SkipForward, Smartphone, Trash2, Volume2 } from 'lucide-react';
import { getStorageInfo } from '@/src/db/storage';
import { TRANSLATIONS } from '@/src/i18n/translations';
import { AppSettings, AppTheme } from '@/src/types/coloring';
import { soundEngine } from '@/src/utils/audio';
import { musicEngine, MusicSnapshot } from '@/src/utils/musicEngine';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsScreenProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onResetAllProgress: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdateSettings,
  onResetAllProgress,
}) => {
  const t = TRANSLATIONS[settings.language];
  const [storageStats, setStorageStats] = useState({ projectCount: 0, usedMB: '0.00', quotaMB: 'Local' });
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [musicSnap, setMusicSnap] = useState<MusicSnapshot>(() => musicEngine.getSnapshot());

  useEffect(() => {
    getStorageInfo().then(setStorageStats);
    return musicEngine.subscribe(setMusicSnap);
  }, []);

  const themes: Array<{ id: AppTheme; label: string; swatch: string }> = [
    { id: 'pastel-sky', label: t.themePastelSky, swatch: '#FF6B6B' },
    { id: 'sunny-meadow', label: t.themeSunnyMeadow, swatch: '#22C55E' },
    { id: 'lavender-dream', label: t.themeLavenderDream, swatch: '#8B5CF6' },
    { id: 'midnight-studio', label: t.themeMidnightStudio, swatch: '#1B2436' },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl sm:text-3xl font-bold">{t.settings}</h1>
        <PWAInstallButton language={settings.language} />
      </div>

      {/* Language & Audio */}
      <section
        className="rounded-3xl p-5 border shadow-sm space-y-4"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        {/* Language */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">{t.language}</span>
          </div>
          <div
            className="flex items-center p-1 rounded-xl"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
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

        <hr style={{ borderColor: 'var(--cj-border)' }} />

        {/* Sound Effects */}
        <label className="flex items-center justify-between gap-4 cursor-pointer">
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
                  vibrationEnabled: next.vibrationEnabled,
                });
                soundEngine.playClick();
              }
            }}
            className="w-5 h-5 accent-rose-500 rounded"
          />
        </label>

        {/* Background Music */}
        <div className="space-y-3">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center">
                <Music className="w-5 h-5" />
              </div>
              <span className="font-bold text-sm">{t.backgroundMusic}</span>
            </div>
            <input
              type="checkbox"
              checked={settings.musicEnabled}
              onChange={(e) => {
                const next = { ...settings, musicEnabled: e.target.checked };
                onUpdateSettings(next);
              }}
              className="w-5 h-5 accent-rose-500 rounded"
            />
          </label>

          <div
            className="rounded-2xl p-3.5 space-y-3"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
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
                  musicEngine.rotateToNextTrack();
                }}
                className="shrink-0 px-3 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform"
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
        </div>

        {/* Vibration */}
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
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

        {/* Default Numbers */}
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center">
              <Hash className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">{t.defaultNumbers}</span>
          </div>
          <input
            type="checkbox"
            checked={settings.showNumbersDefault}
            onChange={(e) =>
              onUpdateSettings({ ...settings, showNumbersDefault: e.target.checked })
            }
            className="w-5 h-5 accent-rose-500 rounded"
          />
        </label>
      </section>

      {/* Theme Selector */}
      <section
        className="rounded-3xl p-5 border shadow-sm space-y-3"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        <div className="flex items-center gap-2.5">
          <Palette className="w-5 h-5" style={{ color: 'var(--cj-accent)' }} />
          <h2 className="font-display font-bold text-lg">{t.theme}</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {themes.map((th) => {
            const active = settings.theme === th.id;
            return (
              <button
                key={th.id}
                onClick={() => {
                  soundEngine.playClick();
                  onUpdateSettings({ ...settings, theme: th.id });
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
      </section>

      {/* Storage & Reset */}
      <section
        className="rounded-3xl p-5 border shadow-sm space-y-4"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        <div className="flex items-center gap-2.5">
          <Database className="w-5 h-5 text-sky-500" />
          <h2 className="font-display font-bold text-lg">{t.storageInfo}</h2>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div
            className="rounded-2xl p-3.5"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
            <div className="text-xs font-semibold" style={{ color: 'var(--cj-muted)' }}>
              {t.projectsSaved}
            </div>
            <div className="font-display font-bold text-xl tabular-nums mt-0.5">
              {storageStats.projectCount}
            </div>
          </div>

          <div
            className="rounded-2xl p-3.5"
            style={{ backgroundColor: 'var(--cj-surface-alt)' }}
          >
            <div className="text-xs font-semibold" style={{ color: 'var(--cj-muted)' }}>
              {t.storageUsed}
            </div>
            <div className="font-display font-bold text-xl tabular-nums mt-0.5">
              {storageStats.usedMB} MB
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            soundEngine.playClick();
            setConfirmResetAll(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
          <span>{t.resetAllProgress}</span>
        </button>
      </section>

      {/* Privacy Info */}
      <section
        className="rounded-3xl p-5 border shadow-sm flex items-start gap-3.5"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-display font-bold text-base">{t.privacyTitle}</h2>
          <p className="text-xs sm:text-sm mt-1 leading-relaxed" style={{ color: 'var(--cj-muted)' }}>
            {t.privacyDesc}
          </p>
        </div>
      </section>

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
                className="px-4 py-2 rounded-xl text-sm font-bold"
                style={{ backgroundColor: 'var(--cj-surface-alt)' }}
              >
                {t.cancel}
              </button>
              <button
                onClick={() => {
                  onResetAllProgress();
                  setStorageStats({ projectCount: 0, usedMB: '0.00', quotaMB: 'Local' });
                  setConfirmResetAll(false);
                }}
                className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-rose-500 hover:bg-rose-600"
              >
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
