export type CategoryId =
  | 'animals'
  | 'birds'
  | 'castles'
  | 'princesses'
  | 'supercars'
  | 'dinosaurs'
  | 'underwater'
  | 'space'
  | 'characters'
  | 'nature'
  | 'royal_fantasy'
  | 'storybook_adventures'
  | 'cartoon_3d_world';

export type DifficultyLevel = 'easy' | 'medium' | 'advanced';

export interface ColorPaletteEntry {
  number: number;
  color: string;
  name: string;
}

export interface VectorRegion {
  id: string;
  colorNumber: number;
  path: string;
  labelX: number;
  labelY: number;
  labelSize?: number;
}

export interface BuiltInPicture {
  id: string;
  title: string;
  titleUr: string;
  category: CategoryId;
  difficulty: DifficultyLevel;
  /** 'hd3d' = studio Pixar/Disney-style 3D render JPG; 'cgi3d' = WebGL PBR 3D animated scene */
  kind: 'hd3d' | 'cgi3d';
  imageUrl?: string;
  sceneId?: string;
  viewBox: string;
  palette: ColorPaletteEntry[];
  regions: VectorRegion[];
  detailPaths?: string[];
}

export interface RasterRegion {
  id: number;
  colorNumber: number;
  labelX: number;
  labelY: number;
  inscribedRadius: number;
  area: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export type DetailLevel = 'simple' | 'normal' | 'detailed';

export interface PhotoConversionSettings {
  difficulty: DifficultyLevel;
  colorCount: number;
  detailLevel: DetailLevel;
  outlineThickness: number;
  minRegionSize: number;
  noiseReduction: number;
  contrast: number;
  showNumbers: boolean;
}

export interface PhotoProjectData {
  width: number;
  height: number;
  regionMapBuffer: ArrayBuffer;
  outlineMaskBuffer: ArrayBuffer;
  palette: ColorPaletteEntry[];
  regions: RasterRegion[];
  originalDataUrl: string;
  highResOriginalUrl?: string;
  animatedDataUrl?: string;
  settings: PhotoConversionSettings;
}

export interface ProjectRecord {
  id: string;
  name: string;
  sourceType: 'builtin' | 'photo';
  builtInId?: string;
  category?: CategoryId;
  createdAt: number;
  updatedAt: number;
  filledRegions: Record<string, string>;
  mode: 'number' | 'free';
  selectedColorNumber: number;
  zoom: number;
  panX: number;
  panY: number;
  completionPercent: number;
  totalRegions: number;
  starsEarned: number;
  completedAt?: number;
  thumbnailDataUrl: string;
  photoData?: PhotoProjectData;
}

export interface ImportedPhotoRecord {
  id: string;
  name: string;
  createdAt: number;
  originalDataUrl: string;
  generatedDataUrl?: string;
  sketchPreviewUrl?: string;
  projectId?: string;
}

export type AppTheme = 'pastel-sky' | 'sunny-meadow' | 'lavender-dream' | 'midnight-studio';
export type ThemeMode = 'light' | 'dark' | 'system';
export type DisplayDensity = 'comfortable' | 'compact';
export type HintPreference = 'zoom' | 'highlight';

export interface AppSettings {
  language: 'en' | 'ur';
  soundEnabled: boolean;
  effectsVolume: number;
  musicEnabled: boolean;
  musicVolume: number;
  autoMusicRotation: boolean;
  vibrationEnabled: boolean;
  theme: AppTheme;
  themeMode: ThemeMode;
  displayDensity: DisplayDensity;
  defaultMode: 'number' | 'free';
  showNumbersDefault: boolean;
  autoSave: boolean;
  animationsEnabled: boolean;
  hintPreference: HintPreference;
  starsTotal: number;
  favoriteIds: string[];
  regionsColoredTotal: number;
  dailyRegionsCount: number;
  dailyRegionsDate: string;
  claimedDailyChallenges: Record<string, string[]>;
  unlockedBadges: string[];
}

export type AppScreen =
  | 'home'
  | 'gallery'
  | 'photos'
  | 'creations'
  | 'challenges'
  | 'settings'
  | 'play';
