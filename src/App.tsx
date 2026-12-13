import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { Camera, FolderHeart, Grid, Home, Settings as SettingsIcon } from 'lucide-react';
import {
  ChallengesRewardsScreen,
  getTodayDateKey,
} from '@/src/components/ChallengesRewardsScreen';
import { ColoringCanvas } from '@/src/components/ColoringCanvas';
import { CreationsScreen } from '@/src/components/CreationsScreen';
import { GalleryScreen } from '@/src/components/GalleryScreen';
import { HomeScreen } from '@/src/components/HomeScreen';
import { PhotoScreenTab, PhotoStudioScreen } from '@/src/components/PhotoStudioScreen';
import { SettingsScreen } from '@/src/components/SettingsScreen';
import { SplashScreenView } from '@/src/components/SplashScreenView';
import { WelcomeScreenView } from '@/src/components/WelcomeScreenView';
import { ALL_BUILT_IN_PICTURES } from '@/src/data/pictures';
import { renderCgiSceneDataUrl } from '@/src/data/threeSceneRenderer';
import { pickSessionWelcomeArtwork } from '@/src/data/welcomeArtworks';
import {
  clearAllProjects,
  DEFAULT_SETTINGS,
  deleteImportedPhoto,
  deleteProject,
  getAllImportedPhotos,
  getAllProjects,
  getSettings,
  saveImportedPhoto,
  saveProject,
  saveSettings,
} from '@/src/db/storage';
import { TRANSLATIONS } from '@/src/i18n/translations';
import {
  AppScreen,
  AppSettings,
  BuiltInPicture,
  ImportedPhotoRecord,
  ProjectRecord,
} from '@/src/types/coloring';
import { soundEngine } from '@/src/utils/audio';
import { renderPhotoProjectToDataUrl } from '@/src/utils/exportShare';
import { musicEngine } from '@/src/utils/musicEngine';
import {
  getDefaultSettingsForDifficulty,
  loadAndResizeImageFile,
  processPhotoInWorker,
} from '@/src/utils/photoPipeline';

type StartupStage = 'splash' | 'welcome' | 'ready';

export default function App() {
  const sessionWelcome = useMemo(() => pickSessionWelcomeArtwork(), []);

  const [startupStage, setStartupStage] = useState<StartupStage>('splash');
  const [screen, setScreen] = useState<AppScreen>('home');
  const [previousScreen, setPreviousScreen] = useState<AppScreen>('home');
  const [photoSubTab, setPhotoSubTab] = useState<PhotoScreenTab>('studio');
  const [challengeSubTab, setChallengeSubTab] = useState<'daily' | 'rewards'>('daily');

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [importedPhotos, setImportedPhotos] = useState<ImportedPhotoRecord[]>([]);
  const [activeProject, setActiveProject] = useState<ProjectRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [preparingArtwork, setPreparingArtwork] = useState<{ title: string; percent: number } | null>(
    null,
  );

  // Initial load from IndexedDB + handoff from native Capacitor SplashScreen
  useEffect(() => {
    let mounted = true;
    SplashScreen.hide().catch(() => {});

    Promise.all([getSettings(), getAllProjects(), getAllImportedPhotos()]).then(
      ([loadedSettings, loadedProjects, loadedPhotos]) => {
        if (!mounted) return;
        setSettings(loadedSettings);
        setProjects(loadedProjects);
        setImportedPhotos(loadedPhotos);
        soundEngine.configure({
          soundEnabled: loadedSettings.soundEnabled,
          effectsVolume: loadedSettings.effectsVolume,
          vibrationEnabled: loadedSettings.vibrationEnabled,
        });
        musicEngine.initSession({
          enabled: loadedSettings.musicEnabled,
          volume: loadedSettings.musicVolume,
          autoRotation: loadedSettings.autoMusicRotation,
        });
        setLoaded(true);
      },
    );

    return () => {
      mounted = false;
      musicEngine.handleBackgroundChange(true);
    };
  }, []);

  // Apply RTL/LTR, Theme, Theme Mode, Display Density, and Animation classes to <html>
  useEffect(() => {
    const html = document.documentElement;
    html.dir = settings.language === 'ur' ? 'rtl' : 'ltr';
    html.lang = settings.language;

    const applyAppearance = (prefersDark: boolean) => {
      html.classList.remove(
        'theme-sunny-meadow',
        'theme-lavender-dream',
        'theme-midnight-studio',
        'dark',
        'density-compact',
        'no-animations',
      );

      const useDark =
        settings.themeMode === 'dark' ||
        (settings.themeMode === 'system' && prefersDark) ||
        (settings.themeMode === 'light' && settings.theme === 'midnight-studio');

      if (useDark) {
        html.classList.add('theme-midnight-studio', 'dark');
      } else if (settings.theme === 'sunny-meadow') {
        html.classList.add('theme-sunny-meadow');
      } else if (settings.theme === 'lavender-dream') {
        html.classList.add('theme-lavender-dream');
      }

      if (settings.displayDensity === 'compact') {
        html.classList.add('density-compact');
      }
      if (!settings.animationsEnabled) {
        html.classList.add('no-animations');
      }
    };

    const mql =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    applyAppearance(Boolean(mql?.matches));

    if (!mql || settings.themeMode !== 'system') return;
    const onChange = (e: MediaQueryListEvent) => applyAppearance(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [
    settings.language,
    settings.theme,
    settings.themeMode,
    settings.displayDensity,
    settings.animationsEnabled,
  ]);

  // Keep SoundEngine & MusicEngine synced
  useEffect(() => {
    soundEngine.configure({
      soundEnabled: settings.soundEnabled,
      effectsVolume: settings.effectsVolume,
      vibrationEnabled: settings.vibrationEnabled,
    });
    musicEngine.updatePreferences({
      enabled: settings.musicEnabled,
      volume: settings.musicVolume,
      autoRotation: settings.autoMusicRotation,
    });
  }, [
    settings.soundEnabled,
    settings.effectsVolume,
    settings.musicEnabled,
    settings.musicVolume,
    settings.autoMusicRotation,
    settings.vibrationEnabled,
  ]);

  // Pause music cleanly when app moves to background, resume on return
  useEffect(() => {
    const onVisibility = () => {
      musicEngine.handleBackgroundChange(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);

    let removeAppState: (() => void) | undefined;
    CapApp.addListener('appStateChange', ({ isActive }) => {
      musicEngine.handleBackgroundChange(!isActive);
    })
      .then((handle) => {
        removeAppState = () => handle.remove();
      })
      .catch(() => {});

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      removeAppState?.();
    };
  }, []);

  // Capacitor Android Hardware Back Button handling
  useEffect(() => {
    let removeListener: (() => void) | undefined;
    CapApp.addListener('backButton', ({ canGoBack }) => {
      if (startupStage === 'welcome') {
        setStartupStage('ready');
      } else if (screen === 'play') {
        setScreen(previousScreen === 'play' ? 'home' : previousScreen);
      } else if (screen === 'challenges') {
        setScreen('home');
      } else if (screen !== 'home') {
        setScreen('home');
      } else if (canGoBack) {
        window.history.back();
      } else {
        CapApp.exitApp().catch(() => {});
      }
    })
      .then((handle) => {
        removeListener = () => handle.remove();
      })
      .catch(() => {});

    return () => {
      removeListener?.();
    };
  }, [startupStage, screen, previousScreen]);

  const handleUpdateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const handleRefreshProjects = useCallback(async () => {
    const [loadedSettings, loadedProjects, loadedPhotos] = await Promise.all([
      getSettings(),
      getAllProjects(),
      getAllImportedPhotos(),
    ]);
    setSettings(loadedSettings);
    setProjects(loadedProjects);
    setImportedPhotos(loadedPhotos);
  }, []);

  const handleNavigate = useCallback(
    (dest: Exclude<AppScreen, 'play'>, subTab?: string) => {
      if (dest === 'photos') {
        if (
          subTab === 'studio' ||
          subTab === 'originals' ||
          subTab === 'generated' ||
          subTab === 'projects'
        ) {
          setPhotoSubTab(subTab);
        } else {
          setPhotoSubTab('studio');
        }
      }
      if (dest === 'challenges') {
        setChallengeSubTab(subTab === 'rewards' ? 'rewards' : 'daily');
      }
      setScreen(dest);
    },
    [],
  );

  const handleToggleFavorite = useCallback((pictureId: string) => {
    setSettings((prev) => {
      const exists = prev.favoriteIds.includes(pictureId);
      const favoriteIds = exists
        ? prev.favoriteIds.filter((id) => id !== pictureId)
        : [pictureId, ...prev.favoriteIds];
      const next = { ...prev, favoriteIds };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleRegionColored = useCallback(() => {
    const todayKey = getTodayDateKey();
    setSettings((prev) => {
      const currentDaily = prev.dailyRegionsDate === todayKey ? prev.dailyRegionsCount : 0;
      const next: AppSettings = {
        ...prev,
        regionsColoredTotal: prev.regionsColoredTotal + 1,
        dailyRegionsDate: todayKey,
        dailyRegionsCount: currentDaily + 1,
      };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleClaimDailyChallenge = useCallback((challengeId: string, starReward: number) => {
    const todayKey = getTodayDateKey();
    setSettings((prev) => {
      const claimedForToday = prev.claimedDailyChallenges[todayKey] || [];
      if (claimedForToday.includes(challengeId)) return prev;
      const next: AppSettings = {
        ...prev,
        starsTotal: prev.starsTotal + starReward,
        claimedDailyChallenges: {
          ...prev.claimedDailyChallenges,
          [todayKey]: [...claimedForToday, challengeId],
        },
      };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleSaveImportedPhoto = useCallback((record: ImportedPhotoRecord) => {
    setImportedPhotos((prev) => {
      const exists = prev.some((p) => p.id === record.id);
      const next = exists
        ? prev.map((p) => (p.id === record.id ? record : p))
        : [record, ...prev];
      next.sort((a, b) => b.createdAt - a.createdAt);
      return next;
    });
    saveImportedPhoto(record);
  }, []);

  const handleDeleteImportedPhoto = useCallback((id: string) => {
    setImportedPhotos((prev) => prev.filter((p) => p.id !== id));
    deleteImportedPhoto(id);
  }, []);

  const handleSaveProject = useCallback(
    async (updated: ProjectRecord, earnedNewStars = 0) => {
      setActiveProject((curr) => (curr?.id === updated.id ? updated : curr));
      setProjects((prev) => {
        const exists = prev.some((p) => p.id === updated.id);
        const nextList = exists
          ? prev.map((p) => (p.id === updated.id ? updated : p))
          : [updated, ...prev];
        nextList.sort((a, b) => b.updatedAt - a.updatedAt);
        return nextList;
      });

      const res = await saveProject(updated);
      if (!res.ok) {
        setStorageError(res.error || 'Failed to save locally.');
      } else {
        setStorageError(null);
      }

      if (earnedNewStars > 0) {
        setSettings((prev) => {
          const next = { ...prev, starsTotal: prev.starsTotal + earnedNewStars };
          saveSettings(next);
          return next;
        });
      }
    },
    [],
  );

  const handleStartBuiltIn = useCallback(
    async (picture: BuiltInPicture, existing?: ProjectRecord) => {
      if (existing) {
        musicEngine.rotateToNextTrack();
        setActiveProject(existing);
        setPreviousScreen(screen);
        setScreen('play');
        return;
      }

      const displayTitle = settings.language === 'ur' ? picture.titleUr : picture.title;
      setPreparingArtwork({ title: displayTitle, percent: 8 });
      try {
        let sourceUrl = picture.imageUrl || '';
        if (picture.kind === 'cgi3d' && picture.sceneId) {
          sourceUrl = await renderCgiSceneDataUrl(picture.sceneId, 3840, 2880);
        }
        if (!sourceUrl) {
          throw new Error('Artwork source unavailable.');
        }

        const detailLevel =
          picture.difficulty === 'easy'
            ? 'simple'
            : picture.difficulty === 'medium'
            ? 'normal'
            : 'detailed';
        const convSettings = getDefaultSettingsForDifficulty(picture.difficulty, detailLevel);

        setPreparingArtwork({ title: displayTitle, percent: 18 });
        const prepared = await loadAndResizeImageFile(sourceUrl, detailLevel);
        setPreparingArtwork({ title: displayTitle, percent: 26 });

        const { promise } = processPhotoInWorker(prepared, convSettings, (info) => {
          setPreparingArtwork({ title: displayTitle, percent: Math.max(26, info.percent) });
        });

        const finalResult = await promise;
        const photoData = {
          width: finalResult.width,
          height: finalResult.height,
          regionMapBuffer: finalResult.regionMapBuffer.slice(0),
          outlineMaskBuffer: finalResult.outlineMaskBuffer.slice(0),
          palette: finalResult.palette,
          regions: finalResult.regions,
          originalDataUrl: finalResult.originalDataUrl,
          highResOriginalUrl: sourceUrl,
          animatedDataUrl: finalResult.animatedDataUrl,
          settings: convSettings,
        };

        const thumb = renderPhotoProjectToDataUrl(photoData, {}, 0.45);
        const fresh: ProjectRecord = {
          id: `builtin_${picture.id}_${Date.now()}`,
          name: picture.title,
          sourceType: 'builtin',
          builtInId: picture.id,
          category: picture.category,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          filledRegions: {},
          mode: settings.defaultMode,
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

        setPreparingArtwork(null);
        musicEngine.rotateToNextTrack();
        setActiveProject(fresh);
        setPreviousScreen(screen);
        setScreen('play');
        handleSaveProject(fresh, 0);
      } catch (err) {
        setPreparingArtwork(null);
        setStorageError(err instanceof Error ? err.message : 'Unable to prepare artwork.');
      }
    },
    [screen, settings.language, settings.defaultMode, handleSaveProject],
  );

  const handleResumeProject = useCallback(
    (proj: ProjectRecord) => {
      musicEngine.rotateToNextTrack();
      setActiveProject(proj);
      setPreviousScreen(screen);
      setScreen('play');
    },
    [screen],
  );

  const handleNextArtworkFromCanvas = useCallback(() => {
    const completedBuiltInIds = new Set(
      projects.filter((p) => p.completionPercent >= 100 && p.builtInId).map((p) => p.builtInId!),
    );
    const currentIdx = activeProject?.builtInId
      ? ALL_BUILT_IN_PICTURES.findIndex((p) => p.id === activeProject.builtInId)
      : -1;

    const ordered =
      currentIdx >= 0
        ? [
            ...ALL_BUILT_IN_PICTURES.slice(currentIdx + 1),
            ...ALL_BUILT_IN_PICTURES.slice(0, currentIdx + 1),
          ]
        : ALL_BUILT_IN_PICTURES;

    const candidate =
      ordered.find((p) => p.id !== activeProject?.builtInId && !completedBuiltInIds.has(p.id)) ||
      ordered.find((p) => p.id !== activeProject?.builtInId) ||
      ALL_BUILT_IN_PICTURES[0];

    const existing = projects.find((p) => p.builtInId === candidate.id && p.completionPercent < 100);
    handleStartBuiltIn(candidate, existing);
  }, [projects, activeProject, handleStartBuiltIn]);

  const handleRenameProject = useCallback(
    async (id: string, newName: string) => {
      const target = projects.find((p) => p.id === id);
      if (!target) return;
      const updated = { ...target, name: newName, updatedAt: Date.now() };
      await handleSaveProject(updated, 0);
    },
    [projects, handleSaveProject],
  );

  const handleDuplicateProject = useCallback(
    async (proj: ProjectRecord) => {
      const copy: ProjectRecord = {
        ...proj,
        id: `${proj.sourceType}_copy_${Date.now()}`,
        name: `${proj.name} (Copy)`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        photoData: proj.photoData
          ? {
              ...proj.photoData,
              regionMapBuffer: proj.photoData.regionMapBuffer.slice(0),
              outlineMaskBuffer: proj.photoData.outlineMaskBuffer.slice(0),
            }
          : undefined,
      };
      await handleSaveProject(copy, 0);
    },
    [handleSaveProject],
  );

  const handleDeleteProject = useCallback(async (id: string) => {
    await deleteProject(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setActiveProject((curr) => (curr?.id === id ? null : curr));
  }, []);

  const handleResetAllProgress = useCallback(async () => {
    await clearAllProjects();
    setProjects([]);
    setImportedPhotos([]);
    setActiveProject(null);
    const nextSettings: AppSettings = {
      ...settings,
      starsTotal: 0,
      favoriteIds: [],
      regionsColoredTotal: 0,
      dailyRegionsCount: 0,
      dailyRegionsDate: '',
      claimedDailyChallenges: {},
      unlockedBadges: [],
    };
    handleUpdateSettings(nextSettings);
  }, [settings, handleUpdateSettings]);

  const t = TRANSLATIONS[settings.language];

  const navItems: Array<{
    id: Exclude<AppScreen, 'play' | 'challenges'>;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'home', label: t.home, icon: <Home className="w-5 h-5" /> },
    { id: 'gallery', label: t.gallery, icon: <Grid className="w-5 h-5" /> },
    { id: 'photos', label: t.myPhotos, icon: <Camera className="w-5 h-5" /> },
    { id: 'creations', label: t.myCreations, icon: <FolderHeart className="w-5 h-5" /> },
    { id: 'settings', label: t.settings, icon: <SettingsIcon className="w-5 h-5" /> },
  ];

  // Full-Screen Coloring Canvas (no bottom tab bar)
  if (startupStage === 'ready' && loaded && screen === 'play' && activeProject) {
    return (
      <ColoringCanvas
        key={activeProject.id}
        project={activeProject}
        language={settings.language}
        musicEnabled={settings.musicEnabled}
        musicVolume={settings.musicVolume}
        showNumbersDefault={settings.showNumbersDefault}
        defaultMode={settings.defaultMode}
        autoSave={settings.autoSave}
        hintPreference={settings.hintPreference}
        onUpdateMusicPrefs={(musicEnabled, musicVolume) =>
          handleUpdateSettings({ ...settings, musicEnabled, musicVolume })
        }
        onRegionColored={handleRegionColored}
        onSaveProject={handleSaveProject}
        onNextArtwork={handleNextArtworkFromCanvas}
        onReturnHome={() => setScreen('home')}
        onBack={() => setScreen(previousScreen === 'play' ? 'home' : previousScreen)}
      />
    );
  }

  return (
    <div
      className="min-h-dvh flex flex-col safe-pt"
      style={{ backgroundColor: 'var(--cj-bg)', color: 'var(--cj-text)' }}
    >
      {/* Opening Splash & Rotating Welcome Overlay */}
      {startupStage === 'splash' && (
        <SplashScreenView onComplete={() => setStartupStage('welcome')} />
      )}
      {startupStage === 'welcome' && (
        <WelcomeScreenView
          artwork={sessionWelcome.artwork}
          message={sessionWelcome.message}
          language={settings.language}
          appReady={loaded}
          onContinue={() => setStartupStage('ready')}
        />
      )}

      {storageError && (
        <div className="bg-amber-100 text-amber-900 text-xs font-bold px-4 py-2 text-center">
          {storageError}
        </div>
      )}

      {/* Main Native Game Viewport */}
      {loaded && (
        <main className="flex-1 pb-24">
          {screen === 'home' && (
            <HomeScreen
              language={settings.language}
              starsTotal={settings.starsTotal}
              projects={projects}
              importedPhotoCount={importedPhotos.length}
              welcomeArtwork={sessionWelcome.artwork}
              onStartBuiltIn={(pic, existing) => handleStartBuiltIn(pic, existing)}
              onResumeProject={handleResumeProject}
              onNavigate={handleNavigate}
            />
          )}

          {screen === 'gallery' && (
            <GalleryScreen
              language={settings.language}
              projects={projects}
              favoriteIds={settings.favoriteIds}
              onToggleFavorite={handleToggleFavorite}
              onSelectPicture={(pic, existing) => handleStartBuiltIn(pic, existing)}
              onBack={() => setScreen('home')}
            />
          )}

          {screen === 'photos' && (
            <PhotoStudioScreen
              language={settings.language}
              initialTab={photoSubTab}
              projects={projects}
              importedPhotos={importedPhotos}
              onSaveImportedPhoto={handleSaveImportedPhoto}
              onDeleteImportedPhoto={handleDeleteImportedPhoto}
              onCreatePhotoProject={(proj) => {
                musicEngine.rotateToNextTrack();
                handleSaveProject(proj, 0);
                setActiveProject(proj);
                setPreviousScreen('photos');
                setScreen('play');
              }}
              onResumeProject={handleResumeProject}
            />
          )}

          {screen === 'creations' && (
            <CreationsScreen
              language={settings.language}
              projects={projects}
              onResumeProject={handleResumeProject}
              onRenameProject={handleRenameProject}
              onDuplicateProject={handleDuplicateProject}
              onDeleteProject={handleDeleteProject}
            />
          )}

          {screen === 'challenges' && (
            <ChallengesRewardsScreen
              language={settings.language}
              initialTab={challengeSubTab}
              settings={settings}
              projects={projects}
              onClaimDailyChallenge={handleClaimDailyChallenge}
              onBack={() => setScreen('home')}
            />
          )}

          {screen === 'settings' && (
            <SettingsScreen
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onRefreshProjects={handleRefreshProjects}
              onResetAllProgress={handleResetAllProgress}
            />
          )}
        </main>
      )}

      {/* Permanent Android-Style 5-Tab Bottom Navigation Bar */}
      {loaded && startupStage === 'ready' && (
        <nav
          className="fixed bottom-0 inset-x-0 z-30 border-t flex items-center justify-around h-16 px-1.5 safe-pb backdrop-blur-md shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
          style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
        >
          {navItems.map((item) => {
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  soundEngine.playClick();
                  setScreen(item.id);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-[58px] min-h-[46px] px-2 rounded-2xl transition-all active:scale-95 ${
                  active ? 'font-bold' : 'opacity-65 hover:opacity-95'
                }`}
                style={
                  active
                    ? {
                        color: 'var(--cj-accent)',
                        backgroundColor: 'var(--cj-surface-alt)',
                      }
                    : undefined
                }
              >
                {item.icon}
                <span className="text-[11px] truncate max-w-[68px]">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Preparing HD 3D Artwork Modal */}
      {preparingArtwork && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs">
          <div
            className="w-full max-w-sm rounded-3xl p-6 border shadow-xl space-y-4 text-center"
            style={{
              backgroundColor: 'var(--cj-surface)',
              borderColor: 'var(--cj-border)',
              color: 'var(--cj-text)',
            }}
          >
            <div className="font-display font-bold text-lg truncate">{preparingArtwork.title}</div>
            <div className="text-xs font-semibold" style={{ color: 'var(--cj-muted)' }}>
              {t.preparingArtwork}
            </div>
            <div className="space-y-1.5">
              <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${preparingArtwork.percent}%`,
                    backgroundColor: 'var(--cj-accent)',
                  }}
                />
              </div>
              <div className="text-xs font-bold tabular-nums" style={{ color: 'var(--cj-muted)' }}>
                {preparingArtwork.percent}%
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
