import { BuiltInPicture, CategoryId } from '@/src/types/coloring';
import { EXPANDED_75_BUILT_IN_PICTURES } from '../expandedScenesCatalog';
import { ALL_50_BUILT_IN_PICTURES } from '../scenes3dCatalog';

export interface CategoryMeta {
  id: CategoryId;
  nameEn: string;
  nameUr: string;
  accent: string;
  thumbnailUrl?: string;
  isExpandedCollection?: boolean;
}

export const EXPANDED_CATEGORIES: CategoryMeta[] = [
  {
    id: 'royal_fantasy',
    nameEn: 'Royal Fantasy & Princess Art',
    nameUr: 'شاہی فینٹسی اور شہزادیاں',
    accent: '#BE123C',
    thumbnailUrl: '/src/assets/images/royal_crimson_princess_1797167410308.jpg',
    isExpandedCollection: true,
  },
  {
    id: 'storybook_adventures',
    nameEn: 'Storybook Adventures',
    nameUr: 'کہانیوں کی دنیا',
    accent: '#D97706',
    thumbnailUrl: '/src/assets/images/storybook_girl_horse_1797167410582.jpg',
    isExpandedCollection: true,
  },
  {
    id: 'cartoon_3d_world',
    nameEn: 'Premium 3D Cartoon World',
    nameUr: 'پریمیم تھری ڈی کارٹون دنیا',
    accent: '#2563EB',
    thumbnailUrl: '/src/assets/images/cartoon3d_magic_family_1797167411138.jpg',
    isExpandedCollection: true,
  },
];

export const CLASSIC_CATEGORIES: CategoryMeta[] = [
  { id: 'animals', nameEn: 'Cute Animals', nameUr: 'پیارے جانور', accent: '#10B981', thumbnailUrl: '/src/assets/images/art_animal_lion_1797159545346.jpg' },
  { id: 'birds', nameEn: 'Beautiful Birds', nameUr: 'خوبصورت پرندے', accent: '#0EA5E9', thumbnailUrl: '/src/assets/images/pixar_bird_macaw_1797160287878.jpg' },
  { id: 'castles', nameEn: 'Fantasy Castles', nameUr: 'جادوئی قلعے', accent: '#8B5CF6', thumbnailUrl: '/src/assets/images/art_place_palace_1797159544668.jpg' },
  { id: 'princesses', nameEn: 'Princesses', nameUr: 'شہزادیاں', accent: '#EC4899' },
  { id: 'supercars', nameEn: 'Supercars', nameUr: 'اسپورٹس کاریں', accent: '#EF4444', thumbnailUrl: '/src/assets/images/art_supercar_red_1797159545059.jpg' },
  { id: 'dinosaurs', nameEn: 'Dinosaurs', nameUr: 'ڈائنوسار', accent: '#16A34A', thumbnailUrl: '/src/assets/images/pixar_dino_valley_1797160286464.jpg' },
  { id: 'underwater', nameEn: 'Underwater Worlds', nameUr: 'سمندری دنیا', accent: '#06B6D4' },
  { id: 'space', nameEn: 'Space Adventures', nameUr: 'خلائی مہم', accent: '#6366F1', thumbnailUrl: '/src/assets/images/pixar_space_adventure_1797160288349.jpg' },
  { id: 'characters', nameEn: 'Cute Characters', nameUr: 'کردار اور بچے', accent: '#F59E0B', thumbnailUrl: '/src/assets/images/pixar_character_explorer_1797160287134.jpg' },
  { id: 'nature', nameEn: 'Nature Scenes', nameUr: 'قدرتی مناظر', accent: '#22C55E', thumbnailUrl: '/src/assets/images/pixar_nature_waterfall_1797166764316.jpg' },
];

export const CATEGORIES: CategoryMeta[] = [
  ...EXPANDED_CATEGORIES,
  ...CLASSIC_CATEGORIES,
];

export const ALL_BUILT_IN_PICTURES: BuiltInPicture[] = [
  ...ALL_50_BUILT_IN_PICTURES,
  ...EXPANDED_75_BUILT_IN_PICTURES,
];

export const BUILT_IN_BY_ID: Record<string, BuiltInPicture> = Object.fromEntries(
  ALL_BUILT_IN_PICTURES.map((p) => [p.id, p]),
);

export function getDailyPicture(dateStr?: string): BuiltInPicture {
  const key = dateStr || new Date().toISOString().slice(0, 10);
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return ALL_BUILT_IN_PICTURES[hash % ALL_BUILT_IN_PICTURES.length];
}
