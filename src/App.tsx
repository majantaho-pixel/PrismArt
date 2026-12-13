import React, { useCallback, useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { Camera, FolderHeart, Grid, Home, Settings as SettingsIcon, Star } from 'lucide-react';
import { ColoringCanvas } from '@/src/components/ColoringCanvas';
import { CreationsScreen } from '@/src/components/CreationsScreen';
import { GalleryScreen } from '@/src/components/GalleryScreen';
import { HomeScreen } from '@/src/components/HomeScreen';
import { PhotoStudioScreen } from '@/src/components/PhotoStudioScreen';
import { SettingsScreen } from '@/src/components/SettingsScreen';
import {
  clearAllProjects,
  DEFAULT_SETTINGS,
  deleteProject,
  getAllProjects,
  getSettings,
  saveProject,
  saveSettings,
} from '@/src/db/storage';
import { TRANSLATIONS } from '@/src/i18n/translations';
import { AppScreen, AppSettings, BuiltInPicture, ProjectRecord } from '@/src/types/coloring';
import { renderCgiSceneDataUrl } from '@/src/data/threeSceneRenderer';
import { soundEngine } from '@/src/utils/audio';
import { musicEngine } from '@/src/utils/musicEngine';
import { exportProjectPngDataUrl, renderPhotoProjectToDataUrl } from '@/src/utils/exportShare';
import {
  getDefaultSettingsForDifficulty,
  loadAndResizeImageFile,
  processPhotoInWorker,
} from '@/src/utils/photoPipeline';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [previousScreen, setPreviousScreen] = useState<AppScreen>('home');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [activeProject, setActiveProject] = useState<ProjectRecord | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [preparingArtwork, setPreparingArtwork] = useState<{ title: string; percent: number } | null>(null);

  // Initial load from IndexedDB + SplashScreen hide
  useEffect(() => {
    let mounted = true;
    Promise.all([getSettings(), getAllProjects()]).then(([loadedSettings, loadedProjects]) => {
      if (!mounted) return;
      setSettings(loadedSettings);
      setProjects(loadedProjects);
      soundEngine.configure({
        soundEnabled: loadedSettings.soundEnabled,
        vibrationEnabled: loadedSettings.vibrationEnabled,
      });
      musicEngine.initSession({
        enabled: loadedSettings.musicEnabled,
        volume: loadedSettings.musicVolume,
      });
      setLoaded(true);
      SplashScreen.hide().catch(() => {});
    });
    return () => {
      mounted = false;
      musicEngine.handleBackgroundChange(true);
    };
  }, []);

  // Apply RTL/LTR and Theme classes to <html>
  useEffect(() => {
    const html = document.documentElement;
    html.dir = settings.language === 'ur' ? 'rtl' : 'ltr';
    html.lang = settings.language;

    html.classList.remove(
      'theme-sunny-meadow',
      'theme-lavender-dream',
      'theme-midnight-studio',
      'dark',
    );
    if (settings.theme === 'sunny-meadow') html.classList.add('theme-sunny-meadow');
    if (settings.theme === 'lavender-dream') html.classList.add('theme-lavender-dream');
    if (settings.theme === 'midnight-studio') {
      html.classList.add('theme-midnight-studio', 'dark');
    }
  }, [settings.language, settings.theme]);

  // Keep SoundEngine & MusicEngine synced
  useEffect(() => {
    soundEngine.configure({
      soundEnabled: settings.soundEnabled,
      vibrationEnabled: settings.vibrationEnabled,
    });
    musicEngine.updatePreferences({
      enabled: settings.musicEnabled,
      volume: settings.musicVolume,
    });
  }, [settings.soundEnabled, settings.musicEnabled, settings.musicVolume, settings.vibrationEnabled]);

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
      if (screen === 'play') {
        setScreen(previousScreen === 'play' ? 'home' : previousScreen);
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
  }, [screen, previousScreen]);

  const handleUpdateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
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
          // Render crisp 4K Stage 1 Original 3D Artwork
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
    [screen, settings.language, handleSaveProject],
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
    setActiveProject(null);
    const nextSettings = { ...settings, starsTotal: 0 };
    handleUpdateSettings(nextSettings);
  }, [settings, handleUpdateSettings]);

  const t = TRANSLATIONS[settings.language];

  if (!loaded) {
    return (
      <div
        className="h-full w-full flex items-center justify-center"
        style={{ backgroundColor: 'var(--cj-bg)', color: 'var(--cj-text)' }}
      >
        <div className="font-display text-2xl font-bold">{t.appName}</div>
      </div>
    );
  }

  if (screen === 'play' && activeProject) {
    return (
      <ColoringCanvas
        key={activeProject.id}
        project={activeProject}
        language={settings.language}
        soundEnabled={settings.soundEnabled}
        musicEnabled={settings.musicEnabled}
        musicVolume={settings.musicVolume}
        showNumbersDefault={settings.showNumbersDefault}
        onToggleSound={() =>
          handleUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })
        }
        onUpdateMusicPrefs={(musicEnabled, musicVolume) =>
          handleUpdateSettings({ ...settings, musicEnabled, musicVolume })
        }
        onSaveProject={handleSaveProject}
        onBack={() => setScreen(previousScreen === 'play' ? 'home' : previousScreen)}
      />
    );
  }

  const navItems: Array<{ id: Exclude<AppScreen, 'play'>; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: t.home, icon: <Home className="w-5 h-5" /> },
    { id: 'gallery', label: t.gallery, icon: <Grid className="w-5 h-5" /> },
    { id: 'photos', label: t.myPhotos, icon: <Camera className="w-5 h-5" /> },
    { id: 'creations', label: t.myCreations, icon: <FolderHeart className="w-5 h-5" /> },
    { id: 'settings', label: t.settings, icon: <SettingsIcon className="w-5 h-5" /> },
  ];

  return (
    <div
      className="min-h-full flex flex-col safe-pt safe-pb"
      style={{ backgroundColor: 'var(--cj-bg)', color: 'var(--cj-text)' }}
    >
      {/* Top 3-Zone Navigation Bar (Desktop & Tablet) */}
      <header
        className="sticky top-0 z-30 border-b px-4 sm:px-6 h-14 flex items-center justify-between gap-8"
        style={{ backgroundColor: 'var(--cj-surface)', borderColor: 'var(--cj-border)' }}
      >
        <button
          onClick={() => {
            soundEngine.playClick();
            setScreen('home');
          }}
          className="font-display font-bold text-xl tracking-tight whitespace-nowrap shrink-0"
        >
          {t.appName}
        </button>

        <nav className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  soundEngine.playClick();
                  setScreen(item.id);
                }}
                className={`text-sm font-bold whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
                  active ? 'border-current' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
                style={active ? { color: 'var(--cj-accent)' } : undefined}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0 text-sm font-bold tabular-nums">
          <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
          <span>{settings.starsTotal}</span>
        </div>
      </header>

      {storageError && (
        <div className="bg-amber-100 text-amber-900 text-xs font-bold px-4 py-2 text-center">
          {storageError}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-6">
        {screen === 'home' && (
          <HomeScreen
            language={settings.language}
            starsTotal={settings.starsTotal}
            projects={projects}
            onStartBuiltIn={(pic) => handleStartBuiltIn(pic)}
            onResumeProject={handleResumeProject}
            onNavigate={(dest) => setScreen(dest)}
          />
        )}

        {screen === 'gallery' && (
          <GalleryScreen
            language={settings.language}
            projects={projects}
            onSelectPicture={(pic, existing) => handleStartBuiltIn(pic, existing)}
          />
        )}

        {screen === 'photos' && (
          <PhotoStudioScreen
            language={settings.language}
            onCreatePhotoProject={(proj) => {
              musicEngine.rotateToNextTrack();
              handleSaveProject(proj, 0);
              setActiveProject(proj);
              setPreviousScreen('photos');
              setScreen('play');
            }}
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

        {screen === 'settings' && (
          <SettingsScreen
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onResetAllProgress={handleResetAllProgress}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t flex items-center justify-around h-16 px-2 safe-pb"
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
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] min-h-[44px] rounded-xl transition-colors ${
                active ? 'font-bold' : 'opacity-65'
              }`}
              style={active ? { color: 'var(--cj-accent)' } : undefined}
            >
              {item.icon}
              <span className="text-[11px] truncate max-w-[68px]">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Preparing HD 3D Artwork Modal */}
      {preparingArtwork && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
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
                  style={{ width: `${preparingArtwork.percent}%`, backgroundColor: 'var(--cj-accent)' }}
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
